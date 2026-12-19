/** M14 · Auditoría: tabla, filtros en el servidor y acceso por nivel. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { ACCIONES_BITACORA, etiquetaAccion } from '@/features/admin/components/acciones';
import { LineaBitacora } from '@/features/admin/components/LineaBitacora';
import { DiffBitacora } from '@/features/admin/components/DiffBitacora';
import { HistorialBitacora } from '@/features/admin/components/Detalle';
import { puedeEntrar } from '@/features/admin/capacidades';
import { instalarApiFalsa, ErrorFalso, type Respuesta } from './apiFalsa';
import { ejemploPagina, uuid } from './contrato';
import { CAPACIDADES_SIMULADAS, sesionAdmin } from './sesiones';

const EMPRESA = uuid(1401);
const ADMIN = uuid(1402);

let api: ReturnType<typeof instalarApiFalsa> | undefined;
afterEach(() => api?.restaurar());

const evento = (cambios: Record<string, unknown> = {}) =>
  ejemploPagina('GET', '/admin/bitacora', {
    accion: 'cambiar_comision',
    entidad: 'empresa',
    idEntidad: EMPRESA,
    etiqueta: 'RanDynamics',
    administrador: 'Kevin Santana',
    idAdministrador: ADMIN,
    fecha: '2026-12-14T18:22:00.000Z',
    valorAnterior: '{"comision":null}',
    valorNuevo: '{"comision":15}',
    motivo: 'Acuerdo nuevo',
    ...cambios,
  });

function abrir(ruta = '/admin/auditoria', bitacora: Respuesta = evento()) {
  sesionAdmin('superadmin');
  api = instalarApiFalsa({
    'GET /admin/bitacora': bitacora,
    'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { id: ADMIN, rol: 'administrador', nombres: 'Kevin', apellidos: 'Santana' }),
  });
  const router = createMemoryRouter([{ path: '/admin/auditoria', element: <AdminAuditPage /> }], { initialEntries: [ruta] });
  render(<RouterProvider router={router} />);
  return router;
}
const pedidas = () => api!.peticiones.filter((p) => p.ruta === '/admin/bitacora');
const ultima = () => pedidas().slice(-1)[0].consulta;
const cambiar = (campo: string, valor: string) => fireEvent.change(screen.getByLabelText(campo, { selector: 'input,select' }), { target: { value: valor } });

describe('M14-V01 · La tabla', () => {
  it('muestra la hora de Santo Domingo, el tipo de acción, el registro con su nombre, el cambio y el motivo', async () => {
    abrir();
    const fila = (await screen.findByText('RanDynamics')).closest('tr')!;
    const celdas = within(fila);
    expect(celdas.getByText('14 dic, 02:22 p. m.')).toBeInTheDocument();
    expect(celdas.getByText('Modificación')).toBeInTheDocument();
    expect(celdas.getByText('Cambió la comisión')).toBeInTheDocument();
    expect(celdas.getByText('Empresa')).toBeInTheDocument();
    expect(celdas.getByText(EMPRESA)).toBeInTheDocument();
    expect(fila.querySelector('.diff')).toHaveTextContent('Comisión: vacío 15');
    expect(celdas.getByText('Acuerdo nuevo')).toBeInTheDocument();
  });

  it('sin nombre, sin cambio y sin motivo se ven rayas; lo que no es JSON se muestra como antes → después', async () => {
    abrir('/admin/auditoria', evento({ accion: 'suspender_empresa', etiqueta: null, valorAnterior: 'certificada', valorNuevo: 'suspendida', motivo: null }));
    const fila = (await screen.findByText('Restricción')).closest('tr')!;
    const [, , , , registro, cambio, motivo] = Array.from(fila.querySelectorAll('td'));
    expect(registro.textContent).toBe(`—${EMPRESA}`);
    expect(cambio).toHaveTextContent('certificada suspendida');
    expect(motivo.textContent).toBe('—');
  });
});

describe('M14-V01 · Textos legibles', () => {
  it('traduce las claves conocidas de «Antes y después» y deja las desconocidas tal cual', async () => {
    abrir('/admin/auditoria', evento({ accion: 'editar_perfil', valorAnterior: '{"telefono":"809-000-0000","claveNueva":1}', valorNuevo: '{"telefono":"829-111-1111","claveNueva":2}' }));
    const diff = (await screen.findByText('RanDynamics')).closest('tr')!.querySelector('.diff')!;
    expect(diff).toHaveTextContent('Teléfono: 809-000-0000 829-111-1111');
    expect(diff).toHaveTextContent('claveNueva: 1 2');
  });

  it('muestra el dinero en RD$ y los estados con su nombre; los identificadores, tal cual', async () => {
    abrir(
      '/admin/auditoria',
      evento({ accion: 'crear_ajuste', valorAnterior: '{"montoCentavos":13500,"estadoLiquidacion":"por_liquidar","estado":"en_camino","idEmpresa":"abc"}', valorNuevo: '{"montoCentavos":150050,"estadoLiquidacion":"liquidada","estado":"estado_nuevo","idEmpresa":"abc"}' })
    );
    const diff = (await screen.findByText('RanDynamics')).closest('tr')!.querySelector('.diff')!;
    expect(diff).toHaveTextContent('Monto: RD$135.00 RD$1,500.50');
    expect(diff).toHaveTextContent('Estado de la liquidación: Por liquidar Liquidada');
    expect(diff).toHaveTextContent('Estado: En camino estado_nuevo');
    expect(diff).toHaveTextContent('ID de la empresa: abc abc');
    expect(diff.textContent).not.toContain('centavos');
  });

  it('los historiales de cuenta y de empresa muestran «Antes y después» como la tabla', () => {
    const { container } = render(
      <LineaBitacora
        eventos={[{ id: '1', adminId: ADMIN, adminName: 'Kevin', action: 'editar_servicio_empresa', entity: 'empresa', entityId: EMPRESA, label: null, date: '2026-12-14T18:22:00.000Z', before: '{"precioCentavos":100000}', after: '{"precioCentavos":120000}', reason: null }]}
      />
    );
    expect(container.querySelector('.tl .diff')).toHaveTextContent('Precio: RD$1,000.00 RD$1,200.00');
    expect(container.textContent).not.toMatch(/Antes:|Después:|\{/);
  });

  it('booleanos como Sí/No, fechas del portal y códigos con su nombre; lo desconocido, tal cual', () => {
    const antes = '{"principal":false,"tipo":"movil","prioridad":"media","fechaHora":"2026-12-14T18:22:00.000Z","documentos":["rnc","otro_papel"],"nombre":"casa","marca":"visa"}';
    const despues = '{"principal":true,"tipo":"cobro_incorrecto","prioridad":"alta","fechaHora":"2026-12-15","documentos":[],"nombre":"movil","marca":"visa"}';
    const { container } = render(<DiffBitacora antes={antes} despues={despues} />);
    const renglones = Array.from(container.querySelectorAll('.diff > div'), (d) => d.textContent!.replace(/\s+/g, ' '));
    expect(renglones).toEqual([
      'Principal: No Sí',
      'Tipo: Móvil Cobro incorrecto',
      'Prioridad: Media Alta',
      'Fecha y hora: 14 dic 2026, 02:22 p. m. 15 dic 2026',
      'Documentos: RNC, otro_papel vacío',
      'Nombre: casa movil',
      'Marca: Visa Visa',
    ]);
  });

  it('los horarios se leen un día por línea; sin la forma esperada, tal cual', () => {
    const { container } = render(
      <DiffBitacora
        antes='{"horarios":[{"dia":1,"horaInicio":"08:00","horaFin":"17:00"},{"dia":6,"horaInicio":"09:30","horaFin":"12:00"}]}'
        despues='{"horarios":[{"dia":9,"horaInicio":"08:00","horaFin":"17:00"}]}'
      />
    );
    expect(container.querySelector('s')!.textContent).toBe('Lun 8:00 a. m. – 5:00 p. m.\nSáb 9:30 a. m. – 12:00 p. m.');
    expect(container).toHaveTextContent('[{"dia":9,"horaInicio":"08:00","horaFin":"17:00"}]');
  });

  it('un valor suelto también se lee: Sí/No y fecha', () => {
    const { container } = render(<DiffBitacora antes="false" despues="2026-12-14" />);
    expect(container).toHaveTextContent('No 14 dic 2026');
  });

  it('el historial de los paneles (reserva, pago, reseña, incidencia y ticket) usa el mismo «Antes y después»', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'GET /admin/bitacora': evento({ accion: 'editar_ticket', valorAnterior: '{"prioridad":"baja"}', valorNuevo: '{"prioridad":"alta"}' }) });
    const { container } = render(<HistorialBitacora entidad="ticket_soporte" idEntidad={EMPRESA} />);
    await screen.findByText('Cambió el tipo o la prioridad del ticket');
    expect(container).toHaveTextContent('14 dic 2026, 02:22 p. m.');
    expect(container.querySelector('.diff')).toHaveTextContent('Prioridad: Baja Alta');
    expect(container.textContent).not.toMatch(/Antes:|Después:|\{/);
  });

  it('toda acción del backend tiene su texto en pasado, el mismo en el filtro, la tabla y los historiales', async () => {
    expect(ACCIONES_BITACORA.filter((a) => etiquetaAccion(a) === a)).toEqual([]);
    expect(etiquetaAccion('accion_nueva')).toBe('accion_nueva');

    abrir();
    await screen.findByText('RanDynamics');
    expect(screen.getByRole('option', { name: 'Cambió la comisión' })).toBeInTheDocument();
    render(
      <LineaBitacora
        eventos={[{ id: '1', adminId: ADMIN, adminName: 'Kevin', action: 'cambiar_comision', entity: 'empresa', entityId: EMPRESA, label: null, date: '2026-12-14T18:22:00.000Z', before: null, after: null, reason: null }]}
      />
    );
    // Opción del filtro, fila de la tabla y línea del historial.
    expect(screen.getAllByText('Cambió la comisión')).toHaveLength(3);
  });
});

describe('M14-V01 · Los filtros', () => {
  it('cada filtro viaja a la API y queda en la URL; «Limpiar filtros» los quita todos', async () => {
    const router = abrir();
    await screen.findByText('RanDynamics');
    await screen.findByRole('option', { name: 'Kevin Santana' });

    cambiar('Entidad', 'empresa');
    cambiar('Acción', 'certificar_empresa');
    cambiar('Administrador', ADMIN);
    cambiar('Desde', '2026-12-01');
    cambiar('Hasta', '2026-12-14');
    cambiar('ID de registro', EMPRESA);
    await waitFor(() =>
      expect(ultima()).toMatchObject({
        entidad: 'empresa',
        accion: 'certificar_empresa',
        idAdministrador: ADMIN,
        desde: '2026-12-01T00:00:00-04:00',
        hasta: '2026-12-15T00:00:00-04:00',
        idEntidad: EMPRESA,
      })
    );
    expect(router.state.location.search).toContain('desde=2026-12-01');
    expect(router.state.location.search).toContain(`idEntidad=${EMPRESA}`);

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    await waitFor(() => expect(Object.keys(ultima()).sort()).toEqual(['limite', 'pagina']));
    expect(screen.getByLabelText('ID de registro')).toHaveValue('');
  });

  it('un identificador a medias no se manda (la API solo acepta uno completo) y se avisa', async () => {
    abrir();
    await screen.findByText('RanDynamics');
    const antes = pedidas().length;
    cambiar('ID de registro', EMPRESA.slice(0, 8));
    expect(screen.getByText('Escribe el identificador completo.')).toBeInTheDocument();
    expect(pedidas()).toHaveLength(antes);
  });

  it('pide una sola página de administradores para el selector', async () => {
    abrir();
    await screen.findByRole('option', { name: 'Kevin Santana' });
    const cuentas = api!.peticiones.filter((p) => p.ruta === '/admin/cuentas');
    expect(cuentas).toHaveLength(1);
    expect(cuentas[0].consulta).toMatchObject({ rol: 'administrador', limite: '50' });
  });

  it('M14-A01 · «Más filtros» abre la tarjeta y pasa a «Menos filtros»', async () => {
    abrir();
    const tarjeta = screen.getByRole('region', { name: 'Filtros' });
    fireEvent.click(screen.getByRole('button', { name: 'Más filtros' }));
    expect(tarjeta).toHaveClass('open');
    fireEvent.click(screen.getByRole('button', { name: 'Menos filtros' }));
    expect(tarjeta).not.toHaveClass('open');
    await screen.findByText('RanDynamics');
  });
});

describe('M14-V01 · Estados y acceso', () => {
  it('vacío y error con «Reintentar»', async () => {
    let falla = true;
    abrir('/admin/auditoria', () => {
      if (falla) {
        falla = false;
        return new ErrorFalso(500, 'internal_error', 'Falló.');
      }
      return { elementos: [], pagina: 1, limite: 25, total: 0 };
    });
    fireEvent.click(await screen.findByRole('button', { name: /reintentar/i }));
    expect(await screen.findByText('Sin eventos con estos filtros')).toBeInTheDocument();
  });

  it('solo el nivel superadmin puede entrar en la ruta', () => {
    const conAcceso = Object.entries(CAPACIDADES_SIMULADAS)
      .filter(([, capacidades]) => puedeEntrar({ capacidades }, '/admin/auditoria'))
      .map(([nivel]) => nivel);
    expect(conAcceso).toEqual(['superadmin']);
  });
});
