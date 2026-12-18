/**
 * M06-V01 (lista del personal), M06-V08 («Agregar personal») y M06-V12 («Editar ficha»). El formulario usa `useBlocker`,
 * por eso estas pruebas montan un router de datos (`createMemoryRouter`). Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { RouterProvider, createMemoryRouter, useLocation, type RouteObject } from 'react-router-dom';
import React from 'react';
import { StaffListView } from '@/features/staff/StaffListView';
import { PersonalFormPage } from '@/features/staff/PersonalFormPage';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ANA = uuid(70);
const ROSA = uuid(74);
const LUIS = uuid(75);
const NACO = uuid(71);
const PIANTINI = uuid(76);
const PROFUNDA = uuid(60);
const EXPRESS = uuid(61);
let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => useUIStore.setState({ toasts: [] }));
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

function sesion(estado: 'certificada' | 'suspendida' = 'certificada') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado },
      versionPoliticaVigente: '1.2',
    } as never,
  });
}

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function montar(rutas: RouteObject[], inicial: string) {
  const router = createMemoryRouter(rutas, { initialEntries: [inicial] });
  render(<RouterProvider router={router} />);
  return router;
}

const persona = (idPersonal: string, nombres: string, apellidos: string, extra: Record<string, unknown> = {}) => ({
  idPersonal,
  nombres,
  apellidos,
  correo: `${nombres.toLowerCase()}@brillante.do`,
  fotoUrl: null,
  zona: { idZona: NACO, nombre: 'Naco' },
  estadoCuenta: 'activa',
  estadoVerificacion: 'aprobada',
  estadoDisponibilidad: 'disponible',
  asignable: true,
  fechaCreacion: '2026-12-09T12:00:00.000Z',
  ...extra,
});

const PERSONAL = [
  persona(ANA, 'Ana', 'Pérez'),
  persona(ROSA, 'Rosa', 'Díaz', { estadoVerificacion: 'pendiente', asignable: false, estadoCuenta: 'suspendida' }),
  persona(LUIS, 'Luisa', 'Mora', { estadoDisponibilidad: 'vacaciones', zona: { idZona: PIANTINI, nombre: 'Piantini' }, asignable: false }),
];

const [catalogo] = ejemplo<{ elementos: Record<string, unknown>[] }>('GET', '/catalogo/categorias').elementos;
const CATEGORIAS = {
  ...ejemplo<Record<string, unknown>>('GET', '/catalogo/categorias'),
  elementos: [
    { ...catalogo, idCategoria: PROFUNDA, nombre: 'Limpieza Profunda', descripcion: 'Cocina y baños' },
    { ...catalogo, idCategoria: EXPRESS, nombre: 'Limpieza Express', descripcion: 'Mantenimiento rápido' },
  ],
};
const ZONAS = [
  { idZona: NACO, zona: 'Naco', provincia: 'Distrito Nacional', personal: 2 },
  { idZona: PIANTINI, zona: 'Piantini', provincia: 'Distrito Nacional', personal: 1 },
];

/* ------------------------------ M06-V01 ------------------------------ */

describe('M06-V01 · Lista del personal', () => {
  const abrirLista = (extra: Record<string, Respuesta> = {}, inicial = '/empresa/personal') => {
    api = instalarApiFalsa({ 'GET /empresa/personal': PERSONAL, 'GET /empresa/zonas': ZONAS, ...extra });
    montar(
      [
        {
          path: '/empresa/personal',
          element: (
            <>
              <StaffListView />
              <MostrarUrl />
            </>
          ),
        },
        { path: '*', element: <MostrarUrl /> },
      ],
      inicial
    );
  };

  it('muestra los conteos, la zona con su provincia, la verificación y la cuenta suspendida', async () => {
    sesion();
    abrirLista();
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('3 personas registradas')).toBeInTheDocument();
    const minis = within(document.querySelector('.minis') as HTMLElement);
    expect(minis.getByText('Personal registrado').previousSibling).toHaveTextContent('3');
    expect(minis.getByText('Aprobadas').previousSibling).toHaveTextContent('2');
    expect(minis.getByText('En revisión').previousSibling).toHaveTextContent('1');
    // «Disponibles para asignar»: disponible y asignable (solo Ana).
    expect(minis.getByText('Disponibles para asignar').previousSibling).toHaveTextContent('1');

    const filaRosa = screen.getByText('Rosa Díaz').closest('tr') as HTMLElement;
    expect(filaRosa).toHaveTextContent('Naco · Distrito Nacional');
    expect(filaRosa).toHaveTextContent('Pendiente');
    expect(filaRosa).toHaveTextContent('Suspendida');
    expect(screen.getByText('Luisa Mora').closest('tr')).toHaveTextContent('De vacaciones');
    expect(screen.getByText('Solo el personal con verificación Aprobada aparece como sugerido para las reservas.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Agregar personal' })).toHaveAttribute('href', '/empresa/personal/nuevo');
    // La API trae la lista completa: no se pide por páginas.
    expect(api!.peticiones.find((p) => p.ruta === '/empresa/personal')!.consulta.pagina).toBeUndefined();
  });

  it('busca por nombre, correo o zona y filtra por verificación y disponibilidad; todo queda en la URL', async () => {
    sesion();
    abrirLista();
    await screen.findByText('Ana Pérez');

    fireEvent.click(screen.getByRole('button', { name: /Pendientes\s*1/ }));
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument();
    expect(screen.getByText('Rosa Díaz')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('estado=pendiente');
    fireEvent.click(screen.getByRole('button', { name: /Todos/ }));

    fireEvent.change(screen.getByLabelText('Disponibilidad'), { target: { value: 'vacaciones' } });
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument();
    expect(screen.getByText('Luisa Mora')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('disp=vacaciones');
    fireEvent.change(screen.getByLabelText('Disponibilidad'), { target: { value: '' } });

    // La zona entra en la búsqueda (sin acentos ni mayúsculas).
    fireEvent.change(screen.getByLabelText('Buscar personal'), { target: { value: 'PIANTINI' } });
    await waitFor(() => expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument());
    expect(screen.getByText('Luisa Mora')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Buscar personal'), { target: { value: 'nadie' } });
    expect(await screen.findByText('No encontramos a nadie')).toBeInTheDocument();
    expect(screen.getByText('Revisa el nombre o cambia el filtro.')).toBeInTheDocument();
  });

  it('abre los filtros que vienen en la URL y una fila lleva a la ficha', async () => {
    sesion();
    abrirLista({}, '/empresa/personal?estado=aprobada');
    await screen.findByText('Ana Pérez');
    expect(screen.queryByText('Rosa Díaz')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Aprobadas/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getAllByRole('link', { name: 'Ver ficha' })[0]);
    // La ruta de la ficha no está montada en esta prueba: basta ver adónde fue.
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(`/empresa/personal/${ANA}`));
  });

  it('con la empresa suspendida no ofrece «Agregar personal»; sin personal explica cómo empezar', async () => {
    sesion('suspendida');
    abrirLista({ 'GET /empresa/personal': [] });
    expect(await screen.findByText('Aún no hay personal registrado')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Agregar personal' })).not.toBeInTheDocument();
  });

  it('si la API falla muestra el error con «Reintentar»', async () => {
    sesion();
    // El manejador lanza: el fetch falso rechaza y el cliente lo informa como error de red. (Un `Promise.reject` suelto, que nadie espera, salía como «Unhandled Rejection».)
    abrirLista({
      'GET /empresa/personal': (() => {
        throw new Error('x');
      }) as never,
    });
    // Un error de red del fetch falso se informa igual que uno de la API.
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

/* ------------------------------ M06-V08 y M06-V12 ------------------------------ */

const DETALLE = {
  ...persona(ANA, 'Ana', 'Pérez'),
  categorias: [PROFUNDA],
  horarios: [
    { dia: 1, horaInicio: '04:00', horaFin: '20:00' },
    { dia: 3, horaInicio: '08:00', horaFin: '17:00' },
  ],
  verificaciones: [],
};

function apiFormulario(extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa(
    {
      'GET /empresa/zonas': ZONAS,
      'GET /catalogo/categorias': CATEGORIAS,
      'GET /empresa/servicios': [],
      [`GET /empresa/personal/${ANA}`]: DETALLE,
      'POST /empresa/personal': () => ({ ...DETALLE, idPersonal: ROSA, nombres: 'Marisol', estadoVerificacion: 'pendiente' }),
      [`PATCH /empresa/personal/${ANA}`]: (p: PeticionRegistrada) => ({ ...DETALLE, ...(p.cuerpo as object) }),
      [`PUT /empresa/personal/${ANA}/foto`]: DETALLE,
      ...extra,
    },
    { datos: { 'POST /empresa/personal': 'NuevoPersonal' } }
  );
}

const rutasFormulario: RouteObject[] = [
  { path: '/empresa/personal/nuevo', element: <PersonalFormPage /> },
  { path: '/empresa/personal/:id/editar', element: <PersonalFormPage /> },
  { path: '/empresa/personal', element: <MostrarUrl /> },
  { path: '/empresa/personal/:id', element: <MostrarUrl /> },
];

const guardar = () => screen.getByRole('button', { name: 'Guardar cambios' });
const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });

describe('M06-V08 · Agregar personal', () => {
  it('«Guardar cambios» espera a que algo cambie y un formulario incompleto marca los campos sin llamar a la API', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, '/empresa/personal/nuevo');
    expect(await screen.findByRole('heading', { name: 'Agregar personal' })).toBeInTheDocument();
    expect(screen.getByText('Queda pendiente de verificación hasta que Poppins revise sus documentos')).toBeInTheDocument();
    expect(guardar()).toBeDisabled();
    expect(screen.getByText('Al guardar se registra que aceptó la política de privacidad vigente.')).toBeInTheDocument();
    expect(screen.getByText('0 de 2')).toBeInTheDocument();
    expect(screen.getByText('1 bloque')).toBeInTheDocument();
    // La primera zona viene elegida y el horario parte con un bloque de lunes 08:00 a 17:00.
    expect(screen.getByLabelText(/Zona/)).toHaveValue(NACO);

    fireEvent.change(screen.getByLabelText(/Nombres/), { target: { value: 'Marisol' } });
    expect(guardar()).toBeEnabled();
    expect(screen.getByText('Cambios sin guardar')).toHaveClass('on');
    fireEvent.click(guardar());
    expect(avisos()).toContain('Revisa los campos marcados.');
    expect(screen.getByLabelText(/Apellidos/)).toHaveClass('err');
    expect(screen.getByLabelText(/Correo/)).toHaveClass('err');
    expect(screen.getByLabelText(/Contraseña inicial/)).toHaveClass('err');
    expect(screen.getByText('Elige al menos un servicio que atiende.')).not.toHaveAttribute('hidden');
    expect(screen.getByText('Sube la cédula y los antecedentes penales.')).not.toHaveAttribute('hidden');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);
  });

  it('el horario se arma con bloques: agrega, quita y exige fin posterior al inicio', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, '/empresa/personal/nuevo');
    await screen.findByRole('heading', { name: 'Agregar personal' });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar horario' }));
    expect(screen.getByText('2 bloques')).toBeInTheDocument();
    expect(screen.getByText('Horario 2')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    expect(screen.getByText('1 bloque')).toBeInTheDocument();
    expect(screen.getByText('Horario 1')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '07:00' } });
    fireEvent.click(guardar());
    expect(screen.getByText('En cada horario, la hora de fin debe ser posterior a la de inicio.')).not.toHaveAttribute('hidden');
    expect(screen.getByLabelText('Fin')).toHaveClass('err');
  });

  it('crea a la persona con sus documentos, la versión vigente de la política y abre su ficha', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, '/empresa/personal/nuevo');
    await screen.findByRole('heading', { name: 'Agregar personal' });
    fireEvent.change(screen.getByLabelText(/Nombres/), { target: { value: ' Marisol ' } });
    fireEvent.change(screen.getByLabelText(/Apellidos/), { target: { value: 'Rivas' } });
    fireEvent.change(screen.getByLabelText(/Zona/), { target: { value: PIANTINI } });
    fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: 'marisol@brillante.do' } });
    fireEvent.change(screen.getByLabelText(/Contraseña inicial/), { target: { value: 'Brillante2026' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Limpieza Express/ }));
    expect(screen.getByText('1 de 2')).toBeInTheDocument();
    const entradas = screen.getAllByTestId('file-input');
    fireEvent.change(entradas[0], { target: { files: [pdf('cedula.pdf')] } });
    fireEvent.change(entradas[1], { target: { files: [pdf('antecedentes.pdf')] } });
    fireEvent.click(guardar());

    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(`/empresa/personal/${ROSA}`));
    expect(avisos()).toContain('Agregamos a la persona. Queda pendiente de verificación.');
    const envio = api.peticiones.find((p) => p.metodo === 'POST' && p.ruta === '/empresa/personal')!;
    expect(JSON.parse(envio.formData!.get('datos') as string)).toEqual({
      nombres: 'Marisol',
      apellidos: 'Rivas',
      correo: 'marisol@brillante.do',
      contrasena: 'Brillante2026',
      versionPolitica: '1.2',
      idZona: PIANTINI,
      categorias: [EXPRESS],
      horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }],
    });
    expect((envio.formData!.get('cedula') as File).name).toBe('cedula.pdf');
    expect((envio.formData!.get('antecedentes_penales') as File).name).toBe('antecedentes.pdf');
  });

  it('un error de la API se muestra en la página y no pierde lo escrito', async () => {
    sesion();
    api = apiFormulario({
      'POST /empresa/personal': new (await import('./apiFalsa')).ErrorFalso(409, 'email_in_use', 'Ese correo ya está registrado'),
    });
    montar(rutasFormulario, '/empresa/personal/nuevo');
    await screen.findByRole('heading', { name: 'Agregar personal' });
    fireEvent.change(screen.getByLabelText(/Nombres/), { target: { value: 'Marisol' } });
    fireEvent.change(screen.getByLabelText(/Apellidos/), { target: { value: 'Rivas' } });
    fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: 'marisol@brillante.do' } });
    fireEvent.change(screen.getByLabelText(/Contraseña inicial/), { target: { value: 'Brillante2026' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Limpieza Profunda/ }));
    const entradas = screen.getAllByTestId('file-input');
    fireEvent.change(entradas[0], { target: { files: [pdf('cedula.pdf')] } });
    fireEvent.change(entradas[1], { target: { files: [pdf('antecedentes.pdf')] } });
    fireEvent.click(guardar());
    expect(await screen.findByRole('alert')).toHaveTextContent('Ese correo ya está registrado');
    expect(screen.getByLabelText(/Nombres/)).toHaveValue('Marisol');
    expect(screen.getByRole('heading', { name: 'Agregar personal' })).toBeInTheDocument();
  });

  it('con la empresa suspendida (solo lectura) regresa a la lista', async () => {
    sesion('suspendida');
    api = apiFormulario();
    montar(rutasFormulario, '/empresa/personal/nuevo');
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('/empresa/personal'));
  });
});

describe('M06-V12 · Editar ficha', () => {
  it('parte con los datos de la persona, el correo de solo lectura y los bloques de su horario', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, `/empresa/personal/${ANA}/editar`);
    expect(await screen.findByRole('heading', { name: 'Editar ficha' })).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez · Personal de limpieza')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombres/)).toHaveValue('Ana');
    expect(screen.getByLabelText(/Correo de la app/)).toHaveAttribute('readonly');
    expect(screen.getByText('se cambia en Acceso y cuenta')).toBeInTheDocument();
    expect(screen.getByText('2 bloques')).toBeInTheDocument();
    expect(screen.getByText('1 de 2')).toBeInTheDocument();
    expect(screen.getByText('Sin foto')).toBeInTheDocument();
    expect(guardar()).toBeDisabled();
    expect(screen.queryByText('Documentos para la verificación')).not.toBeInTheDocument();
  });

  it('guarda solo lo que cambió, sube la foto elegida y vuelve a la ficha', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, `/empresa/personal/${ANA}/editar`);
    await screen.findByRole('heading', { name: 'Editar ficha' });
    fireEvent.change(screen.getByLabelText(/Apellidos/), { target: { value: 'Pérez Gil' } });
    fireEvent.change(screen.getByLabelText('Disponibilidad'), { target: { value: 'vacaciones' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Limpieza Express/ }));
    fireEvent.change(screen.getAllByLabelText('Fin')[1], { target: { value: '18:00' } });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' })] } });
    fireEvent.click(guardar());

    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(`/empresa/personal/${ANA}`));
    expect(avisos()).toContain('Guardamos los datos.');
    const cambio = api.peticiones.find((p) => p.metodo === 'PATCH')!;
    expect(cambio.cuerpo).toEqual({
      apellidos: 'Pérez Gil',
      estadoDisponibilidad: 'vacaciones',
      categorias: [PROFUNDA, EXPRESS],
      horarios: [
        { dia: 1, horaInicio: '04:00', horaFin: '20:00' },
        { dia: 3, horaInicio: '08:00', horaFin: '18:00' },
      ],
    });
    expect((api.peticiones.find((p) => p.metodo === 'PUT')!.formData!.get('foto') as File).name).toBe('ana.jpg');
  });

  it('exige al menos un servicio', async () => {
    sesion();
    api = apiFormulario();
    montar(rutasFormulario, `/empresa/personal/${ANA}/editar`);
    await screen.findByRole('heading', { name: 'Editar ficha' });
    fireEvent.click(screen.getByRole('checkbox', { name: /Limpieza Profunda/ }));
    fireEvent.click(guardar());
    expect(screen.getByText('Elige al menos un servicio que atiende.')).not.toHaveAttribute('hidden');
    expect(api.peticiones.some((p) => p.metodo === 'PATCH')).toBe(false);
  });

  it('con cambios sin guardar, salir pide confirmación: «Seguir editando» se queda y «Descartar cambios» sale', async () => {
    sesion();
    api = apiFormulario();
    const router = montar(rutasFormulario, `/empresa/personal/${ANA}/editar`);
    await screen.findByRole('heading', { name: 'Editar ficha' });

    // Sin cambios, «Cancelar» sale sin preguntar.
    fireEvent.change(screen.getByLabelText(/Nombres/), { target: { value: 'Anita' } });
    fireEvent.click(screen.getByRole('link', { name: 'Cancelar' }));
    const aviso = await screen.findByRole('dialog', { name: 'Tienes cambios sin guardar' });
    expect(within(aviso).getByText('Si sales ahora, se pierden los cambios que hiciste en esta pantalla.')).toBeInTheDocument();
    fireEvent.click(within(aviso).getByRole('button', { name: 'Seguir editando' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/empresa/personal/${ANA}/editar`);
    expect(screen.getByLabelText(/Nombres/)).toHaveValue('Anita');

    fireEvent.click(screen.getByRole('link', { name: 'Cancelar' }));
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: 'Tienes cambios sin guardar' })).getByRole('button', { name: 'Descartar cambios' })
    );
    await waitFor(() => expect(router.state.location.pathname).toBe(`/empresa/personal/${ANA}`));
    expect(api.peticiones.some((p) => p.metodo === 'PATCH')).toBe(false);
  });

  it('sin cambios, «Cancelar» vuelve a la ficha sin preguntar', async () => {
    sesion();
    api = apiFormulario();
    const router = montar(rutasFormulario, `/empresa/personal/${ANA}/editar`);
    await screen.findByRole('heading', { name: 'Editar ficha' });
    fireEvent.click(screen.getByRole('link', { name: 'Cancelar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/empresa/personal/${ANA}`));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
