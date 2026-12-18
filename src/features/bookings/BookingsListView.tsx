import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarRange, Eye, Flag, UserRoundX } from 'lucide-react';
import { bookingRepository, catalogRepository, staffRepository } from '@/repositories';
import type { Booking, BookingStatus, Page } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRefresco } from '@/hooks/useRefresco';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { BotonLimpiar, CampoFiltro, FechaFiltro, InterruptorFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Persona, Resaltado } from '@/components/ui/Persona';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { dineroRD } from '@/utils/formato';
import { fechaDeReserva, horaDeReserva } from '@/features/reservas/formato';

const ESTADOS: Array<[BookingStatus | '', string]> = [
  ['', 'Todas'],
  ['agendada', 'Agendadas'],
  ['confirmada', 'Confirmadas'],
  ['en_camino', 'En camino'],
  ['en_ejecucion', 'En ejecución'],
  ['completada', 'Completadas'],
  ['cancelada', 'Canceladas'],
];

const ES_ESTADO = (v: string | null): v is BookingStatus => ESTADOS.some(([valor]) => valor !== '' && valor === v);

interface Opcion {
  valor: string;
  etiqueta: string;
}

/** Los filtros que viajan a la API (sin el estado: cada chip pide el suyo para su contador). */
interface FiltrosLista {
  q: string;
  idCategoria: string;
  idPersonal: string;
  desde: string;
  hasta: string;
  sinPersonal: boolean;
  revision: boolean;
}

const pedir = (f: FiltrosLista, estado: BookingStatus | '', pagina: number, limite: number) =>
  bookingRepository.list({
    status: estado || 'todas',
    requiresReview: f.revision,
    unassigned: f.sinPersonal,
    q: f.q,
    categoryId: f.idCategoria,
    staffId: f.idPersonal,
    from: f.desde,
    to: f.hasta,
    pagina,
    limite,
  });

/**
 * M03-V03 y M03-V04 · Reservas de la empresa. Todo lo filtra y pagina la API (`GET /empresa/reservas`) y los filtros
 * viven en la URL para poder recargar o compartir la vista:
 * - estado (`estado`, con «Agendadas» desde BE-008) y «Requieren revisión» (`requiereRevision`; `?rev=1` también lo activa);
 * - búsqueda por código o nombre del cliente (`q`, espera 300 ms y pide 2 caracteres), servicio, personal y fechas;
 * - «Sin asignar» (`sinPersonal`, BE-007).
 * El número de cada chip es el `total` real de la API con el mismo filtro y `limite=1`; si un conteo falla, el chip va sin número.
 */
export const BookingsListView: React.FC = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const empresa = useAuthStore((s) => s.user?.empresa?.nombreComercial ?? '');

  const estadoUrl = params.get('estado') ?? params.get('status');
  const estado: BookingStatus | '' = ES_ESTADO(estadoUrl) ? estadoUrl : '';
  const filtros: FiltrosLista = useMemo(
    () => ({
      q: params.get('q') ?? '',
      idCategoria: params.get('idCategoria') ?? '',
      idPersonal: params.get('idPersonal') ?? '',
      desde: params.get('desde') ?? '',
      hasta: params.get('hasta') ?? '',
      sinPersonal: params.get('sinPersonal') === 'true',
      revision: params.get('requiereRevision') === 'true' || params.get('rev') === '1',
    }),
    [params]
  );
  const pagina = Math.max(1, Number(params.get('pagina')) || 1);
  const claveFiltros = JSON.stringify(filtros);

  const fijar = (cambios: Record<string, string | null | undefined>) => {
    const siguiente = new URLSearchParams(params);
    // `?rev=1` y `?status=` son formas viejas de la URL: pasan a `requiereRevision=true` y `estado=`.
    if (params.get('rev') === '1' && !siguiente.has('requiereRevision')) siguiente.set('requiereRevision', 'true');
    siguiente.delete('rev');
    if (params.get('status') && !siguiente.has('estado')) siguiente.set('estado', params.get('status') ?? '');
    siguiente.delete('status');
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    if (!('pagina' in cambios)) siguiente.delete('pagina');
    setParams(siguiente, { replace: true });
  };

  const [servicios, setServicios] = useState<Opcion[]>([]);
  const [personal, setPersonal] = useState<Opcion[]>([]);
  useEffect(() => {
    catalogRepository
      .list()
      .then((lista) => setServicios(lista.filter((s) => s.offered).map((s) => ({ valor: s.id, etiqueta: s.name }))))
      .catch(() => setServicios([]));
    staffRepository
      .list()
      .then((lista) => setPersonal(lista.map((p) => ({ valor: p.id, etiqueta: p.name }))))
      .catch(() => setPersonal([]));
  }, []);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Page<Booking> | null>(null);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setCargando(true);
        setError(null);
        setResultado(await pedir(filtros, estado, pagina, TAMANO_PAGINA));
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No fue posible cargar las reservas.'));
      } finally {
        setCargando(false);
      }
    },
    [filtros, estado, pagina]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  // Conteos de los chips: el mismo filtro (sin el estado) y `limite=1`, en paralelo y con caché mientras no cambien.
  const { contadores } = useContadoresEstado({
    estados: ESTADOS.map(([valor]) => valor),
    clave: `empresa-reservas|${claveFiltros}`,
    consultar: async (e) => (await pedir(filtros, e as BookingStatus | '', 1, 1)).total,
  });
  const opcionesEstado: OpcionEstado[] = ESTADOS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }));

  // Mosaicos de arriba y subtítulo: totales de toda la empresa, sin los filtros de la pantalla.
  const sinFiltros: FiltrosLista = { q: '', idCategoria: '', idPersonal: '', desde: '', hasta: '', sinPersonal: false, revision: false };
  const total = useConsulta(async () => (await pedir(sinFiltros, '', 1, 1)).total);
  const confirmadas = useConsulta(async () => (await pedir(sinFiltros, 'confirmada', 1, 1)).total);
  const aRevisar = useConsulta(async () => (await pedir({ ...sinFiltros, revision: true }, '', 1, 1)).total);
  const completadas = useConsulta(async () => (await pedir(sinFiltros, 'completada', 1, 1)).total);
  const valorMini = (c: { cargando: boolean; dato: number | null }) =>
    c.cargando ? <span className="skel" style={{ display: 'inline-block', width: 28, height: 22 }} /> : (c.dato ?? '—');

  const hayFiltros = Boolean(estado || filtros.q || filtros.idCategoria || filtros.idPersonal || filtros.desde || filtros.hasta || filtros.sinPersonal || filtros.revision);
  const limpiar = () => setParams(new URLSearchParams(), { replace: true });

  const columnas: ColumnaTabla<Booking>[] = [
    {
      clave: 'reserva',
      titulo: 'Reserva',
      celda: (b) => (
        <>
          <b className="mono">
            <Resaltado texto={b.code} buscado={filtros.q} />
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
    { clave: 'servicio', titulo: 'Servicio', celda: (b) => b.serviceName },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      celda: (b) => (
        <>
          {fechaDeReserva(b.startsAt)} <span className="muted">· {horaDeReserva(b.startsAt)}</span>
        </>
      ),
    },
    { clave: 'zona', titulo: 'Zona', celda: (b) => b.zone },
    {
      clave: 'personal',
      titulo: 'Personal asignado',
      celda: (b) =>
        b.status === 'cancelada' ? (
          <span className="faint">—</span>
        ) : b.assignedStaffName ? (
          <Persona nombre={b.assignedStaffName} color="#CE4257" />
        ) : (
          <Badge tono="warn">Sin asignar</Badge>
        ),
    },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (b) => <Badge tono={ESTADO_RESERVA[b.status][1]}>{ESTADO_RESERVA[b.status][0]}</Badge>,
    },
    { clave: 'monto', titulo: 'Monto', num: true, celda: (b) => <b>{dineroRD(b.totalAmount)}</b> },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (b) => (
        <Link className="btn sm" to={`/empresa/reservas/${b.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Ver
        </Link>
      ),
    },
  ];

  const subtitulo =
    total.dato === null
      ? undefined
      : `${total.dato} ${total.dato === 1 ? 'reserva' : 'reservas'}${empresa ? ` de ${empresa}` : ''}`;

  return (
    <>
      <PageHead titulo="Reservas" subtitulo={subtitulo}>
        <Link className="btn" to="/empresa/agenda">
          <CalendarRange className="i14" />
          Ver en la agenda
        </Link>
      </PageHead>

      <Conteos
        items={[
          { valor: valorMini(confirmadas), etiqueta: 'Confirmadas', tono: 'info' },
          { valor: valorMini(aRevisar), etiqueta: 'Requieren revisión', tono: 'tang' },
          { valor: valorMini(completadas), etiqueta: 'Completadas', tono: 'ok' },
        ]}
      />

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Buscar" ancho2>
              <Buscador
                valor={filtros.q}
                onBuscar={(texto) => fijar({ q: texto })}
                etiqueta="Buscar reservas"
                placeholder="Código de la reserva o nombre del cliente…"
                ocupado={cargando && Boolean(filtros.q)}
                minimo={2}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Servicio">
              <SelectFiltro
                valor={filtros.idCategoria}
                etiquetaAria="Servicio"
                opciones={[['', 'Todos los servicios'], ...servicios.map((s): [string, string] => [s.valor, s.etiqueta])]}
                onCambiar={(v) => fijar({ idCategoria: v })}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Personal">
              <SelectFiltro
                valor={filtros.idPersonal}
                etiquetaAria="Personal"
                opciones={[['', 'Todo el personal'], ...personal.map((p): [string, string] => [p.valor, p.etiqueta])]}
                // La API rechaza «Sin asignar» junto con un personal: escoger a alguien lo apaga.
                onCambiar={(v) => fijar({ idPersonal: v, ...(v ? { sinPersonal: null } : {}) })}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor={filtros.desde} etiquetaAria="Desde" onCambiar={(v) => fijar({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Hasta">
              <FechaFiltro valor={filtros.hasta} etiquetaAria="Hasta" onCambiar={(v) => fijar({ hasta: v })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opcionesEstado} valor={estado} onCambiar={(v) => fijar({ estado: v })} />
            <InterruptorFiltro
              activo={filtros.sinPersonal}
              etiqueta="Sin asignar"
              icono={<UserRoundX className="i14" />}
              // La API rechaza «Sin asignar» junto con un personal: activarlo quita al personal.
              onCambiar={(on) => fijar({ sinPersonal: on ? 'true' : null, ...(on ? { idPersonal: null } : {}) })}
            />
            <InterruptorFiltro activo={filtros.revision} etiqueta="Requieren revisión" onCambiar={(on) => fijar({ requiereRevision: on ? 'true' : null })} />
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {cargando && !resultado ? (
          <TarjetaTablaEsqueleto filas={7} />
        ) : error || !resultado ? (
          <ErrorState message={error ?? 'No fue posible cargar las reservas.'} onRetry={() => void cargar()} />
        ) : resultado.items.length === 0 ? (
          <EmptyState
            title="No se encontraron reservas con estos filtros"
            description={hayFiltros ? 'Cambia el estado o borra la búsqueda.' : 'Cuando el hogar confirme una reserva, aparecerá aquí.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={resultado.items} idFila={(b) => b.id} alAbrir={(b) => navigate(`/empresa/reservas/${b.id}`)} />
            <Paginador
              pagina={resultado.page}
              limite={resultado.limit}
              total={resultado.total}
              unidad="reservas"
              onCambiar={(p) => fijar({ pagina: p > 1 ? String(p) : null })}
            />
          </>
        )}
      </section>
    </>
  );
};

export default BookingsListView;
