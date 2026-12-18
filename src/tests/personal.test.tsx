/**
 * M06 · Ficha del personal (V03 a V07, V09 a V11), foto (P02), suspender, reactivar y eliminar (P03, P04) y «Usuarios del
 * portal» (V02, P01). Antes eran PW-45 y PW-46 (ORDEN-ALAN-WEB-4, X5) y DEC-05 sobre el panel de la lista; ahora la ficha
 * es una página con pestañas. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { PersonalPerfilPage } from '@/features/staff/PersonalPerfilPage';
import { UsuariosPortalView } from '@/features/staff/UsuariosPortalView';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ID = uuid(70);
const ZONA = uuid(71);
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
      empresa: {
        idEmpresa: uuid(2),
        nombreComercial: 'Limpieza Brillante',
        estado,
      },
      versionPoliticaVigente: '1.2',
    } as never,
  });
}

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

const base = {
  idPersonal: ID,
  nombres: 'Ana',
  apellidos: 'Pérez',
  correo: 'ana@brillante.do',
  fotoUrl: null,
  zona: { idZona: ZONA, nombre: 'Naco' },
  estadoCuenta: 'activa',
  estadoVerificacion: 'rechazada',
  estadoDisponibilidad: 'disponible',
  asignable: false,
  fechaCreacion: '2026-11-20T12:00:00.000Z',
};
const rechazo = {
  idVerificacion: uuid(72),
  estado: 'rechazada',
  observaciones: 'La cédula está borrosa; sube una foto nítida.',
  fechaEnvio: '2026-11-20T12:00:00.000Z',
  fechaDecision: '2026-11-22T09:00:00.000Z',
  documentos: ['cedula', 'antecedentes_penales'],
};

const [catalogo] = ejemplo<{ elementos: Record<string, unknown>[] }>('GET', '/catalogo/categorias').elementos;
const CATEGORIAS = {
  ...ejemplo<Record<string, unknown>>('GET', '/catalogo/categorias'),
  elementos: [
    {
      ...catalogo,
      idCategoria: PROFUNDA,
      nombre: 'Limpieza Profunda',
      descripcion: 'Cocina y baños',
    },
    {
      ...catalogo,
      idCategoria: EXPRESS,
      nombre: 'Limpieza Express',
      descripcion: 'Mantenimiento rápido',
    },
  ],
};

const [reservaBase] = ejemploPagina<Record<string, unknown>>('GET', '/empresa/reservas').elementos;
const reserva = (n: number, estado: string, fechaHora: string, extra: Record<string, unknown> = {}) => ({
  ...reservaBase,
  idReserva: uuid(300 + n),
  codigo: `POP-${3000 + n}`,
  estado,
  fechaHora,
  categoria: 'Limpieza Profunda',
  sector: 'Naco',
  totalCentavos: 450000,
  requiereRevision: false,
  motivoRevision: null,
  ...extra,
});
const RESERVAS = [
  reserva(1, 'confirmada', '2099-12-17T13:00:00.000Z'),
  reserva(2, 'en_camino', '2099-12-18T13:00:00.000Z'),
  reserva(3, 'completada', '2026-12-01T13:00:00.000Z'),
  reserva(4, 'cancelada', '2026-11-25T13:00:00.000Z', {
    requiereRevision: true,
    motivoRevision: 'Sin llegada',
  }),
];

/** Lista de reservas de la API falsa: filtra por estado, código y personal como lo hace la API. */
const listaReservas =
  (reservas = RESERVAS) =>
  (p: PeticionRegistrada) => {
    const { estado, q, limite = '25' } = p.consulta;
    const filtradas = reservas.filter((r) => (!estado || r.estado === estado) && (!q || r.codigo.includes(q)));
    return {
      elementos: filtradas.slice(0, Number(limite)),
      pagina: 1,
      limite: Number(limite),
      total: filtradas.length,
    };
  };

/** API del personal con estado: la ficha devuelve lo último que se guardó. */
function apiPersonal(extra: Record<string, Respuesta> = {}, inicial: Record<string, unknown> = {}) {
  let ficha: Record<string, unknown> = {
    ...base,
    categorias: [PROFUNDA],
    horarios: [
      { dia: 1, horaInicio: '04:00', horaFin: '20:00' },
      { dia: 3, horaInicio: '08:00', horaFin: '17:00' },
    ],
    verificaciones: [rechazo],
    ...inicial,
  };
  const actualizar = (cambios: Record<string, unknown>) => {
    ficha = { ...ficha, ...cambios };
    return ficha;
  };
  return {
    'GET /empresa/personal': () => [
      {
        ...base,
        fotoUrl: ficha.fotoUrl,
        estadoVerificacion: ficha.estadoVerificacion,
      },
    ],
    [`GET /empresa/personal/${ID}`]: () => ficha,
    'GET /empresa/zonas': [
      {
        idZona: ZONA,
        zona: 'Naco',
        provincia: 'Distrito Nacional',
        personal: 1,
      },
    ],
    'GET /catalogo/categorias': CATEGORIAS,
    'GET /empresa/servicios': [],
    'GET /empresa/reservas': listaReservas(),
    [`PUT /empresa/personal/${ID}/foto`]: () => actualizar({ fotoUrl: 'https://cdn.poppins.do/personal/ana.jpg' }),
    [`POST /empresa/personal/${ID}/documentos`]: () =>
      actualizar({
        estadoVerificacion: 'pendiente',
        verificaciones: [
          {
            ...rechazo,
            idVerificacion: uuid(73),
            estado: 'pendiente',
            observaciones: null,
            fechaEnvio: '2026-12-09T15:00:00.000Z',
            fechaDecision: null,
          },
          rechazo,
        ],
      }),
    [`POST /empresa/personal/${ID}/suspender`]: () => {
      actualizar({ estadoCuenta: 'suspendida' });
      return undefined;
    },
    [`POST /empresa/personal/${ID}/reactivar`]: () => {
      actualizar({ estadoCuenta: 'activa' });
      return undefined;
    },
    ...extra,
  };
}

function abrirFicha(tab = '') {
  render(
    <MemoryRouter initialEntries={[`/empresa/personal/${ID}${tab ? `?tab=${tab}` : ''}`]}>
      <Routes>
        <Route
          path="/empresa/personal/:id"
          element={
            <>
              <PersonalPerfilPage />
              <MostrarUrl />
            </>
          }
        />
        <Route path="*" element={<MostrarUrl />} />
      </Routes>
    </MemoryRouter>
  );
}

const hero = () => within(document.querySelector('.hero') as HTMLElement);
const dialogo = () => within(screen.getByRole('dialog'));

const TEXTO_POLITICA = 'Confirmo que el responsable invitado conoce y acepta la política de privacidad vigente';

describe('M06-V03 · Ficha del personal: encabezado y pestañas', () => {
  it('el encabezado cuenta las reservas vivas de la API y la próxima; la pestaña Reservas, el total', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha();
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();

    // Dos vivas (confirmada y en camino) y la próxima es la primera con fecha futura.
    await waitFor(() => expect(hero().getByText('Reservas asignadas').nextSibling).toHaveTextContent('2'));
    expect(hero().getByText('Próxima reserva').nextSibling).toHaveTextContent('17 dic');
    expect(hero().getByText('Horario').nextSibling).toHaveTextContent('2 bloques a la semana');
    expect(hero().getByText('Servicios que atiende').nextSibling).toHaveTextContent('1');
    expect(hero().getByText('Documentos rechazados')).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: /Reservas\s*4/ })).toBeInTheDocument();
    expect(screen.getByText('Naco · Distrito Nacional', { selector: '.dl .v' })).toBeInTheDocument();
    // Las tres búsquedas de vivas piden al personal de la ficha.
    const vivas = api.peticiones.filter((p) => p.ruta === '/empresa/reservas' && p.consulta.idPersonal === ID && p.consulta.limite === '50');
    expect(vivas.map((p) => p.consulta.estado).sort()).toEqual(['confirmada', 'en_camino', 'en_ejecucion']);
  });

  it('cada pestaña vive en la URL y muestra su contenido', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    expect(screen.getByText('Limpieza Profunda', { selector: '.chip' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Horario/ }));
    expect(screen.getByTestId('url')).toHaveTextContent(`/empresa/personal/${ID}?tab=horario`);
    expect(screen.getByText('Solo recibe reservas dentro de estos bloques.')).toBeInTheDocument();
    expect(screen.getByText('04:00 a. m. – 08:00 p. m.')).toBeInTheDocument();
    expect(screen.getAllByText('Libre')).toHaveLength(5);

    fireEvent.click(screen.getByRole('tab', { name: /Verificación/ }));
    expect(screen.getByTestId('url')).toHaveTextContent('?tab=verificacion');
    expect((await screen.findByText('Poppins rechazó los documentos.')).closest('p')).toHaveTextContent('La cédula está borrosa; sube una foto nítida.');
  });

  it('la pestaña Reservas filtra por estado y por código en la API y cada chip trae su total', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha('reservas');
    expect(await screen.findByText('POP-3001')).toBeInTheDocument();
    expect(screen.getByText('POP-3004').closest('tr')).toHaveTextContent('Revisar');
    await waitFor(() => expect(screen.getByRole('button', { name: /Confirmadas\s*1/ })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Todas\s*4/ })).toBeInTheDocument();
    expect(screen.getByText('4 reservas')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Completadas/ }));
    await waitFor(() => expect(screen.queryByText('POP-3001')).not.toBeInTheDocument());
    expect(screen.getByText('POP-3003')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('estado=completada');

    fireEvent.click(screen.getByRole('button', { name: /Todas/ }));
    expect(await screen.findByText('POP-3001')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Buscar reservas'), {
      target: { value: 'POP-3002' },
    });
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('q=POP-3002'));
    await waitFor(() => expect(screen.queryByText('POP-3001')).not.toBeInTheDocument());
    expect(screen.getByText('POP-3002')).toBeInTheDocument();
    expect(api.peticiones.some((p) => p.consulta.q === 'POP-3002' && p.consulta.idPersonal === ID)).toBe(true);
  });

  it('una persona que no existe muestra el error con su salida a la lista', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        [`GET /empresa/personal/${ID}`]: new ErrorFalso(404, 'not_found', 'No existe'),
      })
    );
    abrirFicha();
    expect(await screen.findByRole('button', { name: 'Volver a Personal' })).toBeInTheDocument();
  });

  it('con la empresa suspendida (solo lectura) no hay acciones de escritura ni «Acceso y cuenta»', async () => {
    sesion('suspendida');
    api = instalarApiFalsa(apiPersonal());
    abrirFicha('acceso');
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    expect(screen.queryByRole('link', { name: 'Editar ficha' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cambiar foto' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Acceso y cuenta/ })).not.toBeInTheDocument();
    // La pestaña pedida por la URL cae en Información general.
    expect(screen.getByRole('tab', { name: /Información general/ })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('M06-P02 · Cambiar foto del personal', () => {
  it('sube un JPG con el campo "foto" y la ficha muestra la foto nueva', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar foto' }));
    const panel = dialogo();
    expect(panel.getByText('JPG o PNG, hasta 5 MB. Se reduce a 800 px y se borra la anterior.')).toBeInTheDocument();

    // Sin archivo no hay petición: el selector se marca y sale el aviso.
    fireEvent.click(panel.getByRole('button', { name: 'Subir' }));
    expect(avisos()).toContain('Elige la imagen.');
    expect(api.peticiones.some((p) => p.metodo === 'PUT')).toBe(false);

    const archivo = new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' });
    fireEvent.change(panel.getByTestId('file-input'), {
      target: { files: [archivo] },
    });
    fireEvent.click(panel.getByRole('button', { name: 'Subir' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByRole('img', { name: 'Foto de Ana Pérez' })).toHaveAttribute('src', 'https://cdn.poppins.do/personal/ana.jpg');
    const subida = api.peticiones.find((p) => p.metodo === 'PUT')!;
    expect(subida.ruta).toBe(`/empresa/personal/${ID}/foto`);
    expect((subida.formData?.get('foto') as File).name).toBe('ana.jpg');
    expect(avisos()).toContain('Subimos la foto.');
  });

  it('una imagen GIF no llega a la API y el panel avisa', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar foto' }));
    const panel = dialogo();
    fireEvent.change(panel.getByTestId('file-input'), {
      target: { files: [new File(['gif'], 'a.gif', { type: 'image/gif' })] },
    });
    fireEvent.click(panel.getByRole('button', { name: 'Subir' }));
    await waitFor(() => expect(panel.getByRole('alert')).toBeInTheDocument());
    expect(api.peticiones.some((p) => p.metodo === 'PUT')).toBe(false);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('M06-V09 · Verificación: reenvío de documentos', () => {
  it('reenvía cédula y antecedentes y el historial suma el envío nuevo', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha('verificacion');
    expect((await screen.findByText('Poppins rechazó los documentos.')).closest('p')).toHaveTextContent('La cédula está borrosa; sube una foto nítida.');
    expect(screen.getAllByTestId('verificacion')).toHaveLength(1);

    // Con un solo documento no se envía nada.
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    const entradas = screen.getAllByTestId('file-input');
    fireEvent.change(entradas[0], { target: { files: [pdf('cedula.pdf')] } });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar documentos' }));
    expect(avisos()).toContain('Elige los dos documentos: cédula y antecedentes penales.');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(entradas[1], {
      target: { files: [pdf('antecedentes.pdf')] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar documentos' }));

    await waitFor(() => expect(screen.getAllByTestId('verificacion')).toHaveLength(2));
    const envio = api.peticiones.find((p) => p.metodo === 'POST')!;
    expect(envio.ruta).toBe(`/empresa/personal/${ID}/documentos`);
    expect((envio.formData?.get('cedula') as File).name).toBe('cedula.pdf');
    expect((envio.formData?.get('antecedentes_penales') as File).name).toBe('antecedentes.pdf');
    expect(avisos()).toContain('Enviamos los documentos. Poppins los revisará.');
    expect(screen.queryByText('Poppins rechazó los documentos.')).not.toBeInTheDocument();
  });

  it('una persona aprobada ve «Documentos» y no el reenvío', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal(
        {},
        {
          estadoVerificacion: 'aprobada',
          verificaciones: [{ ...rechazo, estado: 'aprobada', observaciones: null }],
        }
      )
    );
    abrirFicha('verificacion');
    expect(await screen.findByText('Los documentos están aprobados.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reenviar documentos' })).not.toBeInTheDocument();
  });
});

describe('M06-V10 · Acceso a la app', () => {
  it('valida antes de enviar y cambia el correo y la contraseña con una sola petición', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        [`PATCH /empresa/personal/${ID}/credenciales`]: undefined,
      })
    );
    abrirFicha('acceso');
    expect(await screen.findByText('ana@brillante.do', { selector: 'b' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar acceso' }));
    expect(avisos()).toContain('Escribe un correo nuevo, una contraseña nueva o los dos.');

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), {
      target: { value: 'soloLetras' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar acceso' }));
    expect(avisos()).toContain('Revisa el correo y la contraseña.');
    expect(api.peticiones.some((p) => p.metodo === 'PATCH')).toBe(false);

    fireEvent.change(screen.getByLabelText('Correo nuevo'), {
      target: { value: 'ana.nueva@brillante.do' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña nueva'), {
      target: { value: 'Brillante2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar acceso' }));
    await waitFor(() => expect(avisos()).toContain('Actualizamos el acceso a la app. Avísale a la persona.'));
    const cambio = api.peticiones.find((p) => p.metodo === 'PATCH')!;
    expect(cambio.cuerpo).toEqual({
      correo: 'ana.nueva@brillante.do',
      contrasena: 'Brillante2026',
    });
    expect(screen.getByLabelText('Correo nuevo')).toHaveValue('');
  });
});

describe('M06-P03 · Suspender y reactivar', () => {
  it('sin reservas vivas suspende, avisa y la ficha pasa a «Reactivar cuenta»', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        'GET /empresa/reservas': listaReservas(RESERVAS.slice(2)),
      })
    );
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    await waitFor(() => expect(hero().getByText('Reservas asignadas').nextSibling).toHaveTextContent('0'));
    expect(hero().getByText('Próxima reserva').nextSibling).toHaveTextContent('Ninguna');

    fireEvent.click(screen.getByRole('button', { name: 'Suspender cuenta' }));
    const confirmacion = within(screen.getByRole('dialog', { name: 'Suspender a Ana Pérez' }));
    expect(confirmacion.getByText('No podrá entrar a la app ni recibir reservas hasta que la reactives.')).toBeInTheDocument();
    fireEvent.click(confirmacion.getByRole('button', { name: 'Suspender' }));

    await waitFor(() => expect(avisos()).toContain('Ana Pérez quedó suspendida.'));
    expect(await screen.findByText('Cuenta suspendida')).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'POST' && p.ruta.endsWith('/suspender'))).toHaveLength(1);

    fireEvent.click(await screen.findByRole('button', { name: 'Reactivar cuenta' }));
    const reactivar = within(screen.getByRole('dialog', { name: 'Reactivar a Ana Pérez' }));
    expect(reactivar.getByText(/Vuelve a entrar a la app/)).toBeInTheDocument();
    fireEvent.click(reactivar.getByRole('button', { name: 'Reactivar' }));
    await waitFor(() => expect(avisos()).toContain('Ana Pérez vuelve a estar activa.'));
    await waitFor(() => expect(screen.queryByText('Cuenta suspendida')).not.toBeInTheDocument());
  });

  it('con reservas vivas el diálogo las lista y lleva a la pestaña Reservas sin llamar a la API', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    await waitFor(() => expect(hero().getByText('Reservas asignadas').nextSibling).toHaveTextContent('2'));

    fireEvent.click(screen.getByRole('button', { name: 'Suspender cuenta' }));
    const confirmacion = within(screen.getByRole('dialog', { name: 'Suspender a Ana Pérez' }));
    const lista = confirmacion.getByTestId('reservas-asignadas');
    expect(confirmacion.getByText('Tiene 2 reservas asignadas.')).toBeInTheDocument();
    expect(lista).toHaveTextContent('POP-3001 · Confirmada');
    expect(lista).toHaveTextContent('POP-3002 · En camino');

    fireEvent.click(confirmacion.getByRole('button', { name: 'Ir a sus reservas' }));
    expect(screen.getByTestId('url')).toHaveTextContent(`/empresa/personal/${ID}?tab=reservas`);
    expect(api.peticiones.some((p) => p.ruta.endsWith('/suspender'))).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('M06-P04 · Eliminar personal (DEC-05)', () => {
  it('elimina y vuelve a la lista', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        [`DELETE /empresa/personal/${ID}`]: { resultado: 'eliminado' },
        'GET /empresa/reservas': listaReservas([]),
      })
    );
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    const confirmacion = within(screen.getByRole('dialog', { name: 'Eliminar a Ana Pérez' }));
    expect(confirmacion.getByText(/No se puede deshacer/)).toBeInTheDocument();
    fireEvent.click(confirmacion.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/empresa/personal'));
    expect(screen.getByTestId('url').textContent).toBe('/empresa/personal');
    expect(avisos().some((a) => a.includes('Eliminamos la cuenta de Ana Pérez'))).toBe(true);
  });

  it('el 409 staff_has_assignments muestra la lista de reservas que da la API y no cierra la ficha', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        'GET /empresa/reservas': listaReservas([]),
        [`DELETE /empresa/personal/${ID}`]: new ErrorFalso(
          409,
          'staff_has_assignments',
          'El personal tiene reservas asignadas: reasígnelas o cancélelas antes',
          {
            reservas: [
              {
                codigo: 'POP-3001',
                estado: 'confirmada',
                fecha: '2026-12-12T13:00:00.000Z',
              },
              {
                codigo: 'POP-3002',
                estado: 'agendada',
                fecha: '2026-12-15T14:00:00.000Z',
              },
            ],
          }
        ),
      })
    );
    abrirFicha();
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    const confirmacion = within(screen.getByRole('dialog', { name: 'Eliminar a Ana Pérez' }));
    fireEvent.click(confirmacion.getByRole('button', { name: 'Eliminar' }));
    const lista = await confirmacion.findByTestId('reservas-asignadas');
    expect(lista).toHaveTextContent('POP-3001 · Confirmada');
    expect(lista).toHaveTextContent('POP-3002 · Agendada');
    expect(confirmacion.getByText('Tiene 2 reservas asignadas.')).toBeInTheDocument();
    expect(confirmacion.getByRole('button', { name: 'Ir a sus reservas' })).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'DELETE')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
  });
});

describe('M06-V02 · Usuarios del portal', () => {
  const responsables = (): Record<string, unknown>[] => [
    {
      idResponsable: uuid(80),
      nombres: 'Laura',
      apellidos: 'Martínez',
      correo: 'laura@brillante.do',
      telefono: '809-555-0101',
      estado: 'activo',
      fechaInvitacion: '2026-10-01T12:00:00.000Z',
      fechaActivacion: '2026-10-01T12:30:00.000Z',
    },
    {
      idResponsable: uuid(82),
      nombres: 'Pedro',
      apellidos: 'Núñez',
      correo: 'pedro@brillante.do',
      telefono: null,
      estado: 'invitado',
      fechaInvitacion: '2026-12-08T12:00:00.000Z',
      fechaActivacion: null,
    },
  ];

  function abrirUsuarios(extra: Record<string, Respuesta> = {}, lista = responsables()) {
    api = instalarApiFalsa({
      'GET /empresa/responsables': () => lista,
      'POST /empresa/responsables': (p: PeticionRegistrada) => {
        const b = p.cuerpo as {
          nombres: string;
          apellidos: string;
          correo: string;
        };
        const nuevo = {
          idResponsable: uuid(81),
          nombres: b.nombres,
          apellidos: b.apellidos,
          correo: b.correo,
          telefono: null,
          estado: 'invitado',
          fechaInvitacion: '2026-12-09T15:00:00.000Z',
          fechaActivacion: null,
        };
        lista.push(nuevo);
        return nuevo;
      },
      ...extra,
    });
    render(
      <MemoryRouter initialEntries={['/empresa/usuarios']}>
        <UsuariosPortalView />
        <MostrarUrl />
      </MemoryRouter>
    );
  }

  it('lista los responsables con su estado y filtra por estado y búsqueda en la URL', async () => {
    sesion();
    abrirUsuarios();
    expect(await screen.findByText('Laura Martínez')).toBeInTheDocument();
    expect(screen.getByText('Responsables que entran a este portal en nombre de Limpieza Brillante')).toBeInTheDocument();
    expect(screen.getByText('809-555-0101')).toBeInTheDocument();
    expect(screen.getByText('Sin teléfono')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Todos\s*2/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Invitados\s*1/ }));
    expect(screen.queryByText('Laura Martínez')).not.toBeInTheDocument();
    expect(screen.getByText('Pedro Núñez')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('estado=invitado');

    fireEvent.click(screen.getByRole('button', { name: /Todos/ }));
    fireEvent.change(screen.getByLabelText('Buscar responsables'), {
      target: { value: 'zzz' },
    });
    expect(await screen.findByText('Sin resultados')).toBeInTheDocument();
  });

  it('«Invitar responsable» valida el panel y envía la versión vigente de la política', async () => {
    sesion();
    abrirUsuarios();
    await screen.findByText('Laura Martínez');
    fireEvent.click(screen.getByRole('button', { name: 'Invitar responsable' }));
    const panel = within(screen.getByRole('dialog'));
    expect(panel.getByText('Le llega un correo para entrar a este portal')).toBeInTheDocument();
    expect(panel.getByText('Queda como invitado y se activa la primera vez que entra.')).toBeInTheDocument();

    fireEvent.click(panel.getByRole('button', { name: 'Enviar invitación' }));
    expect(panel.getByText('Revisa los campos marcados.')).not.toHaveAttribute('hidden');
    fireEvent.change(panel.getByLabelText('Nombres'), {
      target: { value: 'Pedro' },
    });
    fireEvent.change(panel.getByLabelText('Apellidos'), {
      target: { value: 'Gómez' },
    });
    fireEvent.change(panel.getByLabelText('Correo'), {
      target: { value: 'pedro@brillante.do' },
    });
    fireEvent.change(panel.getByLabelText('Contraseña inicial'), {
      target: { value: 'soloLetras' },
    });
    fireEvent.click(panel.getByRole('button', { name: 'Enviar invitación' }));
    expect(api!.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(panel.getByLabelText('Contraseña inicial'), {
      target: { value: 'Brillante2026' },
    });
    fireEvent.click(panel.getByRole('checkbox', { name: TEXTO_POLITICA }));
    fireEvent.click(panel.getByRole('button', { name: 'Enviar invitación' }));
    await waitFor(() => expect(screen.getByText('Pedro Gómez')).toBeInTheDocument());
    expect(api!.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toEqual({
      nombres: 'Pedro',
      apellidos: 'Gómez',
      correo: 'pedro@brillante.do',
      contrasena: 'Brillante2026',
      versionPolitica: '1.2',
    });
    expect(avisos()).toContain('Invitamos a Pedro Gómez.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('M06-P01: la casilla de política es obligatoria y solo marcada se envía versionPolitica', async () => {
    sesion();
    abrirUsuarios();
    await screen.findByText('Laura Martínez');
    fireEvent.click(screen.getByRole('button', { name: 'Invitar responsable' }));
    const panel = within(screen.getByRole('dialog'));
    const casilla = panel.getByRole('checkbox', { name: TEXTO_POLITICA });
    expect(casilla).not.toBeChecked();
    expect(casilla).toBeRequired();

    fireEvent.change(panel.getByLabelText('Nombres'), { target: { value: 'Pedro' } });
    fireEvent.change(panel.getByLabelText('Apellidos'), { target: { value: 'Gómez' } });
    fireEvent.change(panel.getByLabelText('Correo'), { target: { value: 'pedro@brillante.do' } });
    fireEvent.change(panel.getByLabelText('Contraseña inicial'), { target: { value: 'Brillante2026' } });

    // Con todo lleno pero sin marcar la casilla: el panel marca el error y no envía nada.
    fireEvent.click(panel.getByRole('button', { name: 'Enviar invitación' }));
    expect(panel.getByText('Revisa los campos marcados.')).not.toHaveAttribute('hidden');
    expect(casilla).toHaveClass('err');
    expect(api!.peticiones.some((p) => p.metodo === 'POST')).toBe(false);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Marcada: se envía con la versión vigente.
    fireEvent.click(casilla);
    expect(casilla).toBeChecked();
    fireEvent.click(panel.getByRole('button', { name: 'Enviar invitación' }));
    await waitFor(() => expect(screen.getByText('Pedro Gómez')).toBeInTheDocument());
    const envios = api!.peticiones.filter((p) => p.metodo === 'POST');
    expect(envios).toHaveLength(1);
    expect(envios[0].cuerpo).toMatchObject({ correo: 'pedro@brillante.do', versionPolitica: '1.2' });
  });

  it('con la empresa en solo lectura no aparece «Invitar responsable»', async () => {
    sesion('suspendida');
    abrirUsuarios();
    await screen.findByText('Laura Martínez');
    expect(screen.queryByRole('button', { name: 'Invitar responsable' })).not.toBeInTheDocument();
  });
});
