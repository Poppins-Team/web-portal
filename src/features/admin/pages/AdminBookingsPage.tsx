import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CalendarPlus, Eye, Flag } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { BotonLimpiar, CampoFiltro, FechaFiltro, InterruptorFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Resaltado } from '@/components/ui/Persona';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { useConsulta } from '@/hooks/useConsulta';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { fechaDeReserva, horaDeReserva } from '@/features/reservas/formato';
import { adminBookingRepo, adminCatalogRepo, adminCompanyRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { FiltroActivo } from '../components/Filtros';
import { usePuede } from '../capacidades';
import { useListaServidor, useParamsUrl } from '../hooks';
import { mensajeError } from '../components/Lista';
import { PanelNuevaReserva } from '../reservas/PanelNuevaReserva';
import type { AdminBookingRow, AdminBookingStatus } from '../types';

const ESTADOS: Array<[AdminBookingStatus | '', string]> = [
  ['', 'Todas'],
  ['agendada', 'Agendadas'],
  ['confirmada', 'Confirmadas'],
  ['en_camino', 'En camino'],
  ['en_ejecucion', 'En ejecución'],
  ['completada', 'Completadas'],
  ['cancelada', 'Canceladas'],
];

const ORDEN: Array<[string, string]> = [
  ['', 'Fecha del servicio'],
  ['fechaCreacion', 'Fecha de creación'],
  ['total', 'Total'],
];

const ES_ESTADO = (v: string): v is AdminBookingStatus => ESTADOS.some(([valor]) => valor !== '' && valor === v);

/**
 * M03-V01 y M03-V02 · Reservas de todas las empresas (`/admin/reservas`). Los filtros del servidor viven en la URL:
 * estado (con «Agendadas», BE-008), código, empresa, servicio, rango de fechas, orden y «Requieren revisión»
 * (`requiereRevision=true`; `?rev=1` también lo activa). Del detalle de otras pantallas llegan además `idPersonal` e
 * `idUsuario`, con su botón para quitarlos. El número de cada chip es el `total` real con el mismo filtro y `limite=1`.
 * `?id=` (el panel lateral de antes) lleva al detalle `/admin/reservas/:id`. «Nueva reserva» (`manage_bookings`) abre M03-P01.
 */
export const AdminBookingsPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const navigate = useNavigate();

  const estadoUrl = url.get('estado');
  const estado: AdminBookingStatus | '' = ES_ESTADO(estadoUrl) ? estadoUrl : '';
  const codigo = url.get('codigo');
  const idEmpresa = url.get('idEmpresa');
  const idCategoria = url.get('idCategoria');
  const idPersonal = url.get('idPersonal');
  const idUsuario = url.get('idUsuario');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const revision = url.get('requiereRevision') === 'true' || url.get('rev') === '1';

  const [categorias, setCategorias] = useState<Array<[string, string]>>([]);
  const [empresas, setEmpresas] = useState<Array<[string, string]>>([]);
  const [nueva, setNueva] = useState(false);

  useEffect(() => {
    adminCatalogRepo
      .listActiveForFilter()
      .then((lista) => setCategorias(lista.map((c): [string, string] => [c.id, c.name])))
      .catch(() => showToast('No se pudo cargar la lista de servicios para filtrar.', 'error'));
    adminCompanyRepo
      .list({ estado: 'certificada', limite: 100 })
      .then((res) => setEmpresas(res.items.map((e): [string, string] => [e.id, e.name])))
      .catch(() => setEmpresas([]));
  }, []);

  const pedir = (e: AdminBookingStatus | '', pagina: number, limite: number) =>
    adminBookingRepo.list({
      estado: e || undefined,
      codigo,
      idEmpresa,
      idCategoria,
      idPersonal,
      idUsuario,
      desde,
      hasta,
      orden: (orden || undefined) as 'total' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      requiereRevision: revision ? 'true' : undefined,
      pagina,
      limite,
    });

  const filtrosClave = [codigo, idEmpresa, idCategoria, idPersonal, idUsuario, desde, hasta, revision].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, orden, direccion, url.pagina].join('|'), true);

  const { contadores } = useContadoresEstado({
    estados: ESTADOS.map(([valor]) => valor),
    clave: `admin-reservas|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as AdminBookingStatus | '', 1, 1)).total,
  });
  const opcionesEstado: OpcionEstado[] = ESTADOS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }));

  // El subtítulo cuenta todas las reservas, sin los filtros de la pantalla.
  const total = useConsulta(async () => (await adminBookingRepo.list({ pagina: 1, limite: 1 })).total);

  // El panel lateral de antes (`?id=`) pasó a la página de detalle.
  if (url.abierto) return <Navigate to={`/admin/reservas/${url.abierto}`} replace />;

  const hayFiltros = Boolean(estado || codigo || idEmpresa || idCategoria || idPersonal || idUsuario || desde || hasta || orden || revision);
  const limpiar = () =>
    url.set({ estado: undefined, codigo: undefined, idEmpresa: undefined, idCategoria: undefined, idPersonal: undefined, idUsuario: undefined, desde: undefined, hasta: undefined, orden: undefined, direccion: undefined, requiereRevision: undefined, rev: undefined });

  const columnas: ColumnaTabla<AdminBookingRow>[] = [
    {
      clave: 'reserva',
      titulo: 'Reserva',
      celda: (b) => (
        <>
          <b className="mono">
            <Resaltado texto={b.code} buscado={codigo} />
          </b>
          {b.requiresReview && (
            <>
              {' '}
              <Badge tono="bad" sinPunto title={b.reviewReason ?? undefined}>
                <Flag className="i14" />
                Revisar
              </Badge>
            </>
          )}
        </>
      ),
    },
    { clave: 'empresa', titulo: 'Empresa', celda: (b) => b.companyName },
    { clave: 'servicio', titulo: 'Servicio', celda: (b) => b.category },
    { clave: 'sector', titulo: 'Sector', celda: (b) => b.sector },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      celda: (b) => (
        <>
          {fechaDeReserva(b.dateTime)} <span className="muted">· {horaDeReserva(b.dateTime)}</span>
        </>
      ),
    },
    { clave: 'estado', titulo: 'Estado', celda: (b) => <Badge tono={ESTADO_RESERVA[b.status][1]}>{ESTADO_RESERVA[b.status][0]}</Badge> },
    { clave: 'total', titulo: 'Total', num: true, celda: (b) => <b>{dineroRD(b.totalRD)}</b> },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (b) => (
        <Link className="btn sm" to={`/admin/reservas/${b.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Revisar
        </Link>
      ),
    },
  ];

  const subtitulo = total.dato === null ? undefined : `${total.dato} ${total.dato === 1 ? 'reserva' : 'reservas'} en todas las empresas`;
  const items = lista.data?.items ?? [];

  return (
    <>
      <PageHead titulo="Reservas" subtitulo={subtitulo}>
        {puede('manage_bookings') && (
          <button type="button" className="btn pri" onClick={() => setNueva(true)}>
            <CalendarPlus className="i14" />
            Nueva reserva
          </button>
        )}
      </PageHead>

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Código de reserva" ancho2>
              <Buscador valor={codigo} onBuscar={(texto) => url.set({ codigo: texto })} etiqueta="Buscar por código de reserva" placeholder="POP-…" ocupado={lista.loading && Boolean(codigo)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Empresa">
              <SelectFiltro valor={idEmpresa} etiquetaAria="Empresa" opciones={[['', 'Todas las empresas'], ...empresas]} onCambiar={(v) => url.set({ idEmpresa: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Servicio">
              <SelectFiltro valor={idCategoria} etiquetaAria="Servicio" opciones={[['', 'Todos'], ...categorias]} onCambiar={(v) => url.set({ idCategoria: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor={desde} etiquetaAria="Desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Hasta">
              <FechaFiltro valor={hasta} etiquetaAria="Hasta" onCambiar={(v) => url.set({ hasta: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Orden">
              <SelectFiltro valor={orden} etiquetaAria="Orden" opciones={ORDEN} onCambiar={(v) => url.set({ orden: v, direccion: undefined })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opcionesEstado} valor={estado} onCambiar={(v) => url.set({ estado: v })} />
            <InterruptorFiltro
              activo={revision}
              etiqueta="Requieren revisión"
              onCambiar={(on) => url.set({ requiereRevision: on ? 'true' : undefined, rev: undefined })}
            />
            {idPersonal && <FiltroActivo etiqueta="Quitar filtro de personal" onQuitar={() => url.set({ idPersonal: undefined })} />}
            {idUsuario && <FiltroActivo etiqueta="Quitar filtro de cliente" onQuitar={() => url.set({ idUsuario: undefined })} />}
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={7} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las reservas.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState title="No hay reservas con estos filtros" description={hayFiltros ? 'Cambia el estado o borra la búsqueda.' : 'Cuando un hogar reserve, aparecerá aquí.'} />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(b) => b.id} alAbrir={(b) => navigate(`/admin/reservas/${b.id}`)} />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="reservas" onCambiar={url.setPagina} />
          </>
        )}
      </section>

      {nueva && (
        <PanelNuevaReserva
          onClose={() => setNueva(false)}
          onCreada={(r) => {
            showToast(`Creamos ${r.code}. El hogar tiene 25 minutos para completar el pago.`, 'success');
            setNueva(false);
            navigate(`/admin/reservas/${r.id}`);
          }}
        />
      )}
    </>
  );
};

export default AdminBookingsPage;
