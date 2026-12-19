import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Flag } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Estrellas } from '@/components/ui/Estrellas';
import { Badge } from '@/components/ui/Badge';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { BotonLimpiar, CampoFiltro, FechaFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import type { TonoInsignia } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { getErrorMessage } from '@/lib/api';
import { fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { formatDateTime } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { adminReviewRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminReview, ReviewModerationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { mensajeError } from '../components/Lista';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { useEmpresas } from '../finanzas/useEmpresas';
import { BuscadorEmpresa } from '../components/BuscadorEmpresa';

const ESTADO: Record<ReviewModerationStatus, [string, TonoInsignia]> = {
  visible: ['Visible', 'ok'],
  reportada: ['Reportada', 'warn'],
  oculta: ['Oculta', 'neu'],
};

const ESTADOS: ReviewModerationStatus[] = ['reportada', 'visible', 'oculta'];
const CHIPS: Array<[ReviewModerationStatus, string]> = [
  ['reportada', 'Reportadas'],
  ['visible', 'Visibles'],
  ['oculta', 'Ocultas'],
];

const CALIFICACIONES: Array<[string, string]> = [
  ['', 'Cualquiera'],
  ['5', '5 estrellas'],
  ['4', '4 estrellas'],
  ['3', '3 estrellas'],
  ['2', '2 estrellas'],
  ['1', '1 estrella'],
];

const ORDEN: Array<[string, string]> = [
  ['', 'Fecha'],
  ['calificacion', 'Calificación'],
];

interface Cambio {
  review: AdminReview;
  nuevo: 'visible' | 'oculta';
}

/**
 * Lo que hace el backend al moderar (M-004): el promedio y el total de la empresa cuentan lo que no está oculto, el perfil público
 * muestra visibles y reportadas, el motivo del reporte se conserva y solo se puede reportar una reseña visible.
 */
function efecto({ review, nuevo }: Cambio): string {
  if (nuevo === 'oculta') {
    const recalculo = 'El promedio y el total de la empresa se recalculan sin ella';
    return review.status === 'reportada' ? `${recalculo} y el reporte queda cerrado.` : `${recalculo}.`;
  }
  return review.status === 'reportada'
    ? 'Se cierra el reporte: sigue en el perfil público y en el promedio, y la empresa puede volver a reportarla.'
    : 'Vuelve al perfil público y a contar en el promedio y el total de la empresa.';
}

const Botones: React.FC<{ review: AdminReview; alElegir: (c: Cambio) => void }> = ({ review, alElegir }) => (
  <>
    {review.status !== 'oculta' && (
      <button type="button" className="btn sm dg" onClick={() => alElegir({ review, nuevo: 'oculta' })}>
        <EyeOff className="i14" />
        Ocultar
      </button>
    )}
    {review.status !== 'visible' && (
      <button type="button" className="btn sm" onClick={() => alElegir({ review, nuevo: 'visible' })}>
        <Eye className="i14" />
        Dejar visible
      </button>
    )}
  </>
);

/**
 * M12-V01 · Moderación de reseñas (`/admin/resenas`). Estado, empresa, calificación, desde, orden y página van al servidor y quedan
 * en la URL (`hasta` y `direccion` se siguen respetando si llegan en el enlace). Los cuatro números de arriba cuentan todas las
 * reseñas, con el promedio de BE-013; el de cada chip es el `total` real con los demás filtros. El listado no trae el código de la
 * reserva: se enlaza con «Ver reserva». El detalle con el historial de la bitácora (`?id=`) se abre tocando la reseña. Moderar pide
 * motivo (5 a 500) y queda en la bitácora.
 */
export const AdminReviewsPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estadoModeracion') as '' | ReviewModerationStatus;
  const calificacion = url.get('calificacion');
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const moderar = puede('support_operations');
  const verReservas = puede('view_bookings');
  const [cambio, setCambio] = useState<Cambio | null>(null);
  const [enviando, setEnviando] = useState(false);

  const pedir = (e: '' | ReviewModerationStatus, pagina: number, limite: number) =>
    adminReviewRepo.list({
      estadoModeracion: e || undefined,
      calificacion: calificacion ? Number(calificacion) : undefined,
      idEmpresa,
      desde,
      hasta,
      orden: (orden || undefined) as 'calificacion' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const filtrosClave = [calificacion, idEmpresa, desde, hasta].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, orden, direccion, url.pagina].join('|'));

  const { contadores, recargar: recargarContadores } = useContadoresEstado({
    estados: ['', ...ESTADOS],
    clave: `admin-resenas|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as '' | ReviewModerationStatus, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: contadores[''] ?? null },
    ...CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];

  const totales = useConsulta(async () => {
    const [todas, reportadas, ocultas] = await Promise.all(
      ([undefined, 'reportada', 'oculta'] as const).map((e) => adminReviewRepo.list({ estadoModeracion: e, pagina: 1, limite: 1 }))
    );
    return { todas: todas.total, promedio: todas.average, reportadas: reportadas.total, ocultas: ocultas.total };
  });
  const empresas = useEmpresas(puede('view_companies'));

  const items = lista.data?.items ?? [];
  const abierta = items.find((r) => r.id === url.abierto) ?? null;
  const limpiar = () =>
    url.set({ estadoModeracion: undefined, calificacion: undefined, idEmpresa: undefined, desde: undefined, hasta: undefined, orden: undefined, direccion: undefined });

  const guardar = async (motivo: string) => {
    if (!cambio || enviando) return;
    const { review, nuevo } = cambio;
    setCambio(null);
    setEnviando(true);
    try {
      await adminReviewRepo.moderate(review.id, nuevo, motivo);
      if (nuevo === 'oculta') showToast('Ocultamos la reseña.', 'warning');
      else showToast('La reseña queda visible.', 'success');
      void lista.recargar();
      recargarContadores();
      totales.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo moderar la reseña.'), 'error');
    } finally {
      setEnviando(false);
    }
  };

  /** Tocar la reseña abre su detalle, salvo que se haya tocado un botón o un enlace. */
  const abrir = (e: React.MouseEvent, id: string) => {
    if (!(e.target as HTMLElement).closest('button, a')) url.abrir(id);
  };

  const t = totales.dato;

  return (
    <>
      <PageHead titulo="Reseñas" subtitulo="Moderación de las reseñas que dejan los hogares" />

      {totales.error ? (
        <section className="card" style={{ marginBottom: 16 }}>
          <ErrorState message={mensajeError(totales.error, 'No se pudieron cargar los totales.')} onRetry={totales.recargar} />
        </section>
      ) : (
        t && (
          <Conteos
            items={[
              { valor: t.todas, etiqueta: 'Reseñas', tono: 'wine' },
              { valor: t.reportadas, etiqueta: 'Reportadas por empresas', tono: 'warn' },
              { valor: t.ocultas, etiqueta: 'Ocultas', tono: 'neu' },
              { valor: t.promedio === null ? '—' : t.promedio.toFixed(1), etiqueta: 'Promedio general', tono: 'tang' },
            ]}
          />
        )
      )}

      <TarjetaFiltros
        campos={
          <>
            {puede('view_companies') && (
              <CampoFiltro etiqueta="Buscar empresa" ancho2>
                <BuscadorEmpresa
                  empresas={empresas.opciones}
                  valor={idEmpresa}
                  cargando={empresas.cargando}
                  error={empresas.error}
                  onReintentar={empresas.recargar}
                  onCambiar={(v) => url.set({ idEmpresa: v })}
                />
              </CampoFiltro>
            )}
            <CampoFiltro etiqueta="Empresa">
              <SelectFiltro valor={idEmpresa} etiquetaAria="Empresa" opciones={[['', 'Todas las empresas'], ...empresas.opciones]} onCambiar={(v) => url.set({ idEmpresa: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Calificación">
              <SelectFiltro valor={calificacion} etiquetaAria="Calificación" opciones={CALIFICACIONES} onCambiar={(v) => url.set({ calificacion: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor={desde} etiquetaAria="Desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Orden">
              <SelectFiltro valor={orden} etiquetaAria="Orden" opciones={ORDEN} onCambiar={(v) => url.set({ orden: v, direccion: v ? 'asc' : undefined })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ estadoModeracion: v })} />
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={7} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las reseñas.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState title="Sin reseñas con estos filtros" description="" />
        ) : (
          <>
            {items.map((r) => (
              <div key={r.id} className="review" style={{ cursor: 'pointer' }} onClick={(e) => abrir(e, r.id)}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Estrellas valor={r.rating} />
                    <b>{r.companyName}</b>
                    {verReservas && (
                      <Link className="muted" style={{ fontSize: 11.5 }} to={`/admin/reservas/${r.bookingId}`}>
                        Ver reserva
                      </Link>
                    )}
                    <span className="muted" style={{ fontSize: 11.5 }}>
                      {fechaLarga(fechaSD(r.createdAt))}
                    </span>
                    <Badge tono={ESTADO[r.status][1]}>{ESTADO[r.status][0]}</Badge>
                  </div>
                  {moderar && (
                    <div className="rowacts">
                      <Botones review={r} alElegir={setCambio} />
                    </div>
                  )}
                </div>
                <p style={{ margin: '8px 0 0' }}>{r.comment ? r.comment : <span className="faint">Sin comentario</span>}</p>
                {r.reportReason && (
                  <p className="note" style={{ margin: '8px 0 0', color: 'var(--warn)' }}>
                    <Flag />
                    <span>
                      <b>Motivo del reporte de la empresa:</b> {r.reportReason}
                    </span>
                  </p>
                )}
              </div>
            ))}
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="reseñas" onCambiar={url.setPagina} />
            )}
          </>
        )}
      </section>

      <PanelDetalle abierto={Boolean(url.abierto)} onCerrar={url.cerrar} titulo={abierta ? `Reseña de ${abierta.companyName}` : 'Reseña'} descripcion="Detalle de la reseña">
        {!abierta ? (
          <p className="proto-muted">Esta reseña no está en la página actual de la lista.</p>
        ) : (
          <>
            <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
              <Badge tono={ESTADO[abierta.status][1]}>{ESTADO[abierta.status][0]}</Badge> <Estrellas valor={abierta.rating} /> · {formatDateTime(abierta.createdAt)}
              <div>{abierta.comment ?? <span className="proto-muted">Sin comentario</span>}</div>
              {abierta.tags.length > 0 && <div className="proto-muted">{abierta.tags.join(' · ')}</div>}
            </div>
            {abierta.reportReason && (
              <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fff0f2', border: '1px solid #f2b8c2', fontSize: 12.5 }}>
                <b>Motivo del reporte de la empresa:</b> {abierta.reportReason}
                {abierta.reportedAt && <div className="proto-muted">Reportada el {formatDateTime(abierta.reportedAt)}</div>}
              </div>
            )}
            <EspacioAcciones>
              {moderar && (
                <div className="rowacts" style={{ justifyContent: 'flex-start' }}>
                  <Botones
                    review={abierta}
                    alElegir={(c) => {
                      url.cerrar();
                      setCambio(c);
                    }}
                  />
                </div>
              )}
            </EspacioAcciones>
            <HistorialBitacora entidad="resena" idEntidad={abierta.id} />
          </>
        )}
      </PanelDetalle>

      <PedirMotivo
        isOpen={Boolean(cambio)}
        accion={
          cambio
            ? cambio.nuevo === 'oculta'
              ? `Vas a ocultar la reseña de ${cambio.review.companyName}: sale de la reputación y del perfil público`
              : `Vas a dejar visible la reseña de ${cambio.review.companyName}`
            : ''
        }
        efecto={cambio ? efecto(cambio) : undefined}
        onGuardar={(motivo) => void guardar(motivo)}
        onCancelar={() => setCambio(null)}
      />
    </>
  );
};

export default AdminReviewsPage;
