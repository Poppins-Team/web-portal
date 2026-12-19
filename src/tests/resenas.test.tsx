/**
 * M12 · Reseñas: vista de la empresa (resumen, chips, orden y reportar) y moderación del administrador (totales, filtros,
 * ocultar y dejar visible). Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { ReviewsView } from '@/features/reviews/ReviewsView';
import { AdminReviewsPage } from '@/features/admin/pages/AdminReviewsPage';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ID = uuid(1);
const ID_RESERVA = uuid(2);
const ID_EMPRESA = uuid(3);
let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir(pantalla: React.ReactNode, ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              {pantalla}
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const url = () => new URL(screen.getByTestId('url').textContent ?? '', 'http://x').searchParams;
const pedidas = (metodo: string, ruta: string) => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta === ruta);
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);
const chip = (nombre: RegExp) => within(screen.getByRole('group', { name: 'Filtrar por estado' })).getByRole('button', { name: nombre });

/* ------------------------------------------------ Empresa ------------------------------------------------ */

function sesionEmpresa(estado = 'certificada') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(9),
      name: 'RanDynamics',
      email: 'laura@ran.do',
      role: 'responsable',
      empresa: { idEmpresa: ID_EMPRESA, nombreComercial: 'RanDynamics', estado },
    } as never,
  });
}

const resenasEmpresa = (total: number, elemento: Record<string, unknown> = {}, resumen = { promedio: 4.8, total: 6, porEstrellas: { 1: 0, 2: 1, 3: 0, 4: 1, 5: 4 } }) => ({
  ...ejemploPagina('GET', '/empresa/resenas', {
    idResena: ID,
    idReserva: ID_RESERVA,
    codigoReserva: 'POP-2120',
    calificacion: 5,
    comentario: 'Llegaron a tiempo',
    etiquetas: ['Puntual'],
    estadoModeracion: 'visible',
    fecha: '2026-12-13T15:00:00.000Z',
    ...elemento,
  }, total),
  resumen,
});

const apiEmpresa = (extra: Record<string, Respuesta> = {}) =>
  (api = instalarApiFalsa({
    'GET /empresa/resenas': (p: PeticionRegistrada) => resenasEmpresa((p.valores.calificacion?.length ?? 0) === 2 ? 1 : 6),
    ...extra,
  }));

describe('M12-V02 · Reseñas de la empresa', () => {
  it('muestra el resumen del servidor, la reseña y los chips con su total real', async () => {
    sesionEmpresa();
    apiEmpresa();
    abrir(<ReviewsView />, '/empresa/resenas');
    expect(await screen.findByText('Calificación de la empresa · 6 reseñas')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('5 estrellas', { selector: 'span:not(.lb)' }).parentElement).toHaveTextContent('4');
    expect(screen.getByRole('link', { name: 'POP-2120' })).toHaveAttribute('href', `/empresa/reservas/${ID_RESERVA}`);
    expect(screen.getByText('13 dic 2026')).toBeInTheDocument();
    expect(screen.getByText('Puntual')).toBeInTheDocument();
    await waitFor(() => expect(chip(/1–2 estrellas/)).toHaveTextContent('1'));
    expect(chip(/Todas/)).toHaveTextContent('6');
  });

  it('«1–2 estrellas» repite el parámetro y el orden va al servidor; los dos quedan en la URL', async () => {
    sesionEmpresa();
    apiEmpresa();
    abrir(<ReviewsView />, '/empresa/resenas');
    await screen.findByText('POP-2120');
    fireEvent.click(chip(/1–2 estrellas/));
    fireEvent.change(screen.getByLabelText('Ordenar reseñas'), { target: { value: 'peor' } });
    await waitFor(() => {
      const ultima = pedidas('GET', '/empresa/resenas').filter((p) => p.consulta.limite !== '1').pop()!;
      expect(ultima.valores.calificacion).toEqual(['1', '2']);
      expect(ultima.consulta).toMatchObject({ orden: 'calificacion', direccion: 'asc' });
    });
    expect(url().get('calificacion')).toBe('12');
    expect(url().get('orden')).toBe('peor');
  });

  it('reportar exige motivo (mínimo del contrato) y envía el texto', async () => {
    sesionEmpresa();
    apiEmpresa({ [`POST /empresa/resenas/${ID}/reportar`]: undefined });
    abrir(<ReviewsView />, '/empresa/resenas');
    fireEvent.click(await screen.findByRole('button', { name: 'Reportar' }));
    const dialogo = screen.getByRole('dialog', { name: 'Reportar la reseña de POP-2120' });
    const campo = within(dialogo).getByRole('textbox');
    fireEvent.change(campo, { target: { value: ' no ' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Reportar' }));
    expect(campo).toHaveClass('err');
    expect(pedidas('POST', `/empresa/resenas/${ID}/reportar`)).toHaveLength(0);
    fireEvent.change(campo, { target: { value: 'No corresponde al servicio' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Reportar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(pedidas('POST', `/empresa/resenas/${ID}/reportar`)[0].cuerpo).toEqual({ motivo: 'No corresponde al servicio' });
    expect(avisos()).toContain('Reportamos la reseña.');
  });

  it('una reseña reportada lleva su insignia y no se reporta de nuevo; una empresa suspendida no reporta', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'GET /empresa/resenas': resenasEmpresa(1, { estadoModeracion: 'reportada' }) });
    abrir(<ReviewsView />, '/empresa/resenas');
    expect(await screen.findByText('Reportada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reportar' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();
    sesionEmpresa('suspendida');
    apiEmpresa();
    abrir(<ReviewsView />, '/empresa/resenas');
    await screen.findByText('POP-2120');
    expect(screen.queryByRole('button', { name: 'Reportar' })).not.toBeInTheDocument();
  });

  it('si la consulta falla muestra el error con «Reintentar», sin ceros', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'GET /empresa/resenas': new ErrorFalso(500, 'error_interno', 'Falló') });
    abrir(<ReviewsView />, '/empresa/resenas');
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByText(/Calificación de la empresa/)).not.toBeInTheDocument();
  });
});

/* --------------------------------------------- Administrador --------------------------------------------- */

const resenasAdmin = (total: number, elemento: Record<string, unknown> = {}, promedio: number | null = 4) => ({
  ...ejemploPagina('GET', '/admin/resenas', {
    idResena: ID,
    idReserva: ID_RESERVA,
    idEmpresa: ID_EMPRESA,
    empresa: 'RanDynamics',
    calificacion: 2,
    comentario: 'No terminaron la habitación',
    estadoModeracion: 'reportada',
    fechaCreacion: '2026-12-10T15:00:00.000Z',
    motivoReporte: 'El hogar no permitió entrar',
    ...elemento,
  }, total),
  resumen: { promedio, total },
});

const TOTALES: Record<string, number> = { '': 9, reportada: 1, visible: 7, oculta: 1 };

const apiAdmin = (extra: Record<string, Respuesta> = {}) =>
  (api = instalarApiFalsa({
    'GET /admin/resenas': (p: PeticionRegistrada) => resenasAdmin(TOTALES[p.consulta.estadoModeracion ?? '']),
    'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: ID_EMPRESA, nombreComercial: 'RanDynamics' }),
    [`GET /admin/empresas/${ID_EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: ID_EMPRESA, nombreComercial: 'RanDynamics' }),
    ...extra,
  }));

const mosaico = (etiqueta: string) => screen.getByText(etiqueta, { selector: '.mini .l' }).parentElement!;

describe('M12-V01 · Moderación del administrador', () => {
  it('muestra los totales, el promedio general, los chips con su total y el motivo del reporte', async () => {
    sesionAdmin('soporte');
    apiAdmin();
    abrir(<AdminReviewsPage />, '/admin/resenas');
    expect(await screen.findByText('El hogar no permitió entrar')).toBeInTheDocument();
    await waitFor(() => expect(mosaico('Promedio general')).toHaveTextContent('4.0'));
    expect(mosaico('Reseñas')).toHaveTextContent('9');
    expect(mosaico('Reportadas por empresas')).toHaveTextContent('1');
    await waitFor(() => expect(chip(/Visibles/)).toHaveTextContent('7'));
    expect(screen.getByRole('link', { name: 'Ver reserva' })).toHaveAttribute('href', `/admin/reservas/${ID_RESERVA}`);
    expect(screen.queryByLabelText('Empresa')).not.toBeInTheDocument();
    expect(pedidas('GET', '/admin/empresas')).toHaveLength(0);
  });

  it('los filtros van al servidor, «Calificación» ordena de menor a mayor y «Limpiar filtros» los quita', async () => {
    sesionAdmin('operaciones');
    apiAdmin();
    abrir(<AdminReviewsPage />, '/admin/resenas');
    await screen.findByText('El hogar no permitió entrar');
    fireEvent.change(screen.getByLabelText('Calificación'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Orden'), { target: { value: 'calificacion' } });
    await waitFor(() => {
      const ultima = pedidas('GET', '/admin/resenas').filter((p) => p.consulta.limite !== '1').pop()!;
      expect(ultima.consulta).toMatchObject({ calificacion: '2', orden: 'calificacion', direccion: 'asc' });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByTestId('url').textContent).toBe('/admin/resenas');
  });

  it('ocultar pide motivo de 5 caracteres, llama a moderar y vuelve a consultar', async () => {
    sesionAdmin('soporte');
    apiAdmin({ [`POST /admin/resenas/${ID}/moderar`]: resenasAdmin(1, { estadoModeracion: 'oculta' }).elementos[0] });
    abrir(<AdminReviewsPage />, '/admin/resenas');
    fireEvent.click(await screen.findByRole('button', { name: 'Ocultar' }));
    const dialogo = screen.getByRole('dialog', { name: 'Motivo del cambio' });
    expect(dialogo).toHaveTextContent('Vas a ocultar la reseña de RanDynamics: sale de la reputación y del perfil público.');
    fireEvent.change(within(dialogo).getByRole('textbox'), { target: { value: 'abc' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(within(dialogo).getByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    const antes = pedidas('GET', '/admin/resenas').length;
    fireEvent.change(within(dialogo).getByRole('textbox'), { target: { value: 'Lenguaje ofensivo' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(avisos()).toContain('Ocultamos la reseña.'));
    expect(pedidas('POST', `/admin/resenas/${ID}/moderar`)[0].cuerpo).toEqual({ estado: 'oculta', motivo: 'Lenguaje ofensivo' });
    await waitFor(() => expect(pedidas('GET', '/admin/resenas').length).toBeGreaterThan(antes));
  });

  it('«Dejar visible» envía el estado visible', async () => {
    sesionAdmin('superadmin');
    apiAdmin({ [`POST /admin/resenas/${ID}/moderar`]: resenasAdmin(1, { estadoModeracion: 'visible' }).elementos[0] });
    abrir(<AdminReviewsPage />, '/admin/resenas');
    fireEvent.click(await screen.findByRole('button', { name: 'Dejar visible' }));
    const dialogo = screen.getByRole('dialog', { name: 'Motivo del cambio' });
    expect(dialogo).toHaveTextContent('Vas a dejar visible la reseña de RanDynamics.');
    fireEvent.change(within(dialogo).getByRole('textbox'), { target: { value: 'El reporte no procede' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(avisos()).toContain('La reseña queda visible.'));
    expect(pedidas('POST', `/admin/resenas/${ID}/moderar`)[0].cuerpo).toEqual({ estado: 'visible', motivo: 'El reporte no procede' });
  });

  it.each([
    ['reportada', 'Ocultar', 'El promedio y el total de la empresa se recalculan sin ella y el reporte queda cerrado.'],
    ['visible', 'Ocultar', 'El promedio y el total de la empresa se recalculan sin ella.'],
    ['reportada', 'Dejar visible', 'Se cierra el reporte: sigue en el perfil público y en el promedio, y la empresa puede volver a reportarla.'],
    ['oculta', 'Dejar visible', 'Vuelve al perfil público y a contar en el promedio y el total de la empresa.'],
  ])('el diálogo explica el efecto: %s → «%s»', async (estadoModeracion, boton, linea) => {
    sesionAdmin('soporte');
    apiAdmin({ 'GET /admin/resenas': resenasAdmin(1, { estadoModeracion }) });
    abrir(<AdminReviewsPage />, '/admin/resenas');
    fireEvent.click(await screen.findByRole('button', { name: boton }));
    expect(within(screen.getByRole('dialog', { name: 'Motivo del cambio' })).getByText(linea)).toBeInTheDocument();
  });

  it('tocar la reseña abre su detalle; los botones no', async () => {
    sesionAdmin('soporte');
    apiAdmin();
    abrir(<AdminReviewsPage />, '/admin/resenas');
    fireEvent.click(await screen.findByRole('button', { name: 'Ocultar' }));
    expect(url().get('id')).toBeNull();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    fireEvent.click(screen.getByText('No terminaron la habitación'));
    expect(url().get('id')).toBe(ID);
  });

  it('sin reseñas el promedio sale «—» y la lista queda vacía', async () => {
    sesionAdmin('soporte');
    apiAdmin({ 'GET /admin/resenas': { ...resenasAdmin(0, {}, null), elementos: [] } });
    abrir(<AdminReviewsPage />, '/admin/resenas');
    expect(await screen.findByText('Sin reseñas con estos filtros')).toBeInTheDocument();
    await waitFor(() => expect(mosaico('Promedio general')).toHaveTextContent('—'));
  });
});

describe('M12-V01 · Buscador de empresa', () => {
  const OTRA = uuid(4);
  const dos = () => {
    const base = ejemploPagina('GET', '/admin/empresas', {}, 2);
    return {
      ...base,
      elementos: [
        { ...(base.elementos[0] as object), idEmpresa: ID_EMPRESA, nombreComercial: 'RanDynamics' },
        { ...(base.elementos[0] as object), idEmpresa: OTRA, nombreComercial: 'Brillo Hogar' },
      ],
    };
  };
  const esperar = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
  const sinResenas = { ...resenasAdmin(0, {}, null), elementos: [] };
  /** Todo lo pedido a empresas: la lista y el detalle. */
  const aEmpresas = () => api!.peticiones.filter((p) => p.ruta.startsWith('/admin/empresas'));
  const montar = async (extra: Record<string, Respuesta> = {}, ruta = '/admin/resenas', listo = 'El hogar no permitió entrar') => {
    sesionAdmin('soporte');
    apiAdmin({ 'GET /admin/empresas': dos(), ...extra });
    abrir(<AdminReviewsPage />, ruta);
    await screen.findByText(listo);
    return screen.getByRole('combobox', { name: 'Buscar empresa' });
  };

  it('consulta desde 2 caracteres, una sola vez tras la pausa, con q y limite=8', async () => {
    const campo = await montar();
    fireEvent.change(campo, { target: { value: 'r' } });
    await esperar(400);
    expect(pedidas('GET', '/admin/empresas')).toHaveLength(0);
    fireEvent.change(campo, { target: { value: 'ra' } });
    await esperar(100);
    fireEvent.change(campo, { target: { value: 'ran' } });
    expect(screen.getByText('Buscando…')).toBeInTheDocument();
    expect(await screen.findByRole('option', { name: 'RanDynamics' })).toBeInTheDocument();
    expect(pedidas('GET', '/admin/empresas').map((p) => p.consulta)).toEqual([{ q: 'ran', pagina: '1', limite: '8' }]);
  });

  it('una tecla nueva cancela la consulta en curso: no hay dos a la vez ni reintento', async () => {
    const campo = await montar();
    const normal = globalThis.fetch;
    const lentas: AbortSignal[] = [];
    globalThis.fetch = ((entrada: RequestInfo | URL, init?: RequestInit) => {
      if (!String(entrada).includes('q=ran&')) return normal(entrada, init);
      lentas.push(init!.signal!);
      return new Promise<Response>((_, rechazar) => init!.signal!.addEventListener('abort', () => rechazar(new DOMException('cancelada', 'AbortError'))));
    }) as typeof fetch;
    fireEvent.change(campo, { target: { value: 'ran' } });
    await waitFor(() => expect(lentas).toHaveLength(1));
    expect(lentas[0].aborted).toBe(false);
    fireEvent.change(campo, { target: { value: 'rand' } });
    expect(lentas[0].aborted).toBe(true);
    expect(await screen.findByRole('option', { name: 'RanDynamics' })).toBeInTheDocument();
    expect(lentas).toHaveLength(1);
  });

  it('«/» lleva el foco, las flechas escogen, Enter filtra, Escape cierra y limpiar quita el filtro', async () => {
    const campo = await montar();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(campo).toHaveFocus();
    fireEvent.change(campo, { target: { value: 'br' } });
    await screen.findByRole('option', { name: 'Brillo Hogar' });
    fireEvent.keyDown(campo, { key: 'Escape' });
    expect(screen.queryByRole('option', { name: 'Brillo Hogar' })).not.toBeInTheDocument();
    fireEvent.change(campo, { target: { value: 'br' } });
    await screen.findByRole('option', { name: 'Brillo Hogar' });
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    fireEvent.keyDown(campo, { key: 'ArrowUp' });
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    fireEvent.keyDown(campo, { key: 'Enter' });
    await waitFor(() => expect(url().get('idEmpresa')).toBe(OTRA));
    expect(campo).toHaveValue('Brillo Hogar');
    await waitFor(() => expect(pedidas('GET', '/admin/resenas').some((p) => p.consulta.idEmpresa === OTRA)).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(url().get('idEmpresa')).toBeNull();
    expect(campo).toHaveValue('');
  });

  it('al entrar no pide ninguna empresa', async () => {
    const campo = await montar();
    await esperar(50);
    expect(campo).toHaveValue('');
    expect(aEmpresas()).toHaveLength(0);
  });

  it('con idEmpresa en la URL el nombre sale de las reseñas, sin pedir empresas, y «Limpiar filtros» vacía la barra', async () => {
    const campo = await montar({}, `/admin/resenas?idEmpresa=${ID_EMPRESA}`);
    await waitFor(() => expect(campo).toHaveValue('RanDynamics'));
    expect(aEmpresas()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    await waitFor(() => expect(campo).toHaveValue(''));
  });

  it('si la empresa de la URL no tiene reseñas pide solo esa empresa', async () => {
    const campo = await montar({ 'GET /admin/resenas': sinResenas }, `/admin/resenas?idEmpresa=${ID_EMPRESA}`, 'Sin reseñas con estos filtros');
    await waitFor(() => expect(campo).toHaveValue('RanDynamics'));
    expect(aEmpresas().map((p) => p.ruta)).toEqual([`/admin/empresas/${ID_EMPRESA}`]);
  });

  it('si falla el nombre o la búsqueda lo dice y deja reintentar', async () => {
    const falla = new ErrorFalso(500, 'error_interno', 'Falló');
    const campo = await montar(
      { 'GET /admin/resenas': sinResenas, [`GET /admin/empresas/${ID_EMPRESA}`]: falla, 'GET /admin/empresas': falla },
      `/admin/resenas?idEmpresa=${ID_EMPRESA}`,
      'Sin reseñas con estos filtros'
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el nombre de la empresa.');
    expect(screen.getByRole('button', { name: 'Limpiar búsqueda' })).toBeInTheDocument();
    fireEvent.change(campo, { target: { value: 'ran' } });
    expect(await within(screen.getByRole('listbox')).findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
