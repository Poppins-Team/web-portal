import React from 'react';
import { adminReviewRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminReview, ReviewModerationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista } from '../components/Lista';
import { FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { formatDateShort, formatDateTime } from '@/utils/format';
import { fechaSD } from '@/utils/dates';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';

const ETIQUETA: Record<ReviewModerationStatus, string> = {
  visible: 'Visible',
  reportada: 'Reportada',
  oculta: 'Oculta',
};

const BADGE: Record<ReviewModerationStatus, string> = {
  visible: 'b-ok',
  reportada: 'b-warn',
  oculta: 'b-wine',
};

const FILTROS: { valor: '' | ReviewModerationStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'reportada', etiqueta: 'Reportadas' },
  { valor: 'visible', etiqueta: 'Visibles' },
  { valor: 'oculta', etiqueta: 'Ocultas' },
];

const ORDEN = [
  { valor: 'fechaCreacion', etiqueta: 'Fecha' },
  { valor: 'calificacion', etiqueta: 'Calificación' },
];

const CALIFICACIONES = [5, 4, 3, 2, 1].map((n) => ({ valor: String(n), etiqueta: `${n} ★` }));

/**
 * A09 · Moderación de reseñas (/admin/resenas). Estado, calificación, empresa, fechas, orden y página
 * van al servidor y quedan en la URL. Cada reseña reportada muestra el motivo que escribió la empresa
 * (BE-008). El detalle se abre en un panel lateral (`?id=`) con el historial de la bitácora; el
 * contrato no tiene `GET` de una reseña, así que el panel usa la fila de la página actual.
 * Moderar envía `{ estado: 'visible' | 'oculta', motivo }` (G7: el motivo es obligatorio y queda en la bitácora con el
 * estado anterior y el nuevo). El contrato no trae el autor.
 */
const Moderar: React.FC<{ review: AdminReview; nuevo: 'visible' | 'oculta'; etiqueta: string; onHecho: () => void }> = ({
  review,
  nuevo,
  etiqueta,
  onHecho,
}) => (
  <AccionAdministrativa
    capacidad="support_operations"
    etiqueta={etiqueta}
    titulo={nuevo === 'oculta' ? `Ocultar la reseña de ${review.companyName}` : `Dejar visible la reseña de ${review.companyName}`}
    peligrosa={nuevo === 'oculta'}
    consecuencias={
      nuevo === 'oculta'
        ? ['Los hogares dejan de ver la reseña en el perfil de la empresa.', 'La bitácora guarda el estado anterior y el nuevo.']
        : [
            review.status === 'reportada'
              ? 'Se descarta el reporte de la empresa y la reseña sigue a la vista de los hogares.'
              : 'Los hogares vuelven a ver la reseña en el perfil de la empresa.',
            'La bitácora guarda el estado anterior y el nuevo.',
          ]
    }
    ejecutar={(motivo) => adminReviewRepo.moderate(review.id, nuevo, motivo)}
    exito={`Reseña actualizada a ${ETIQUETA[nuevo].toLowerCase()}.`}
    onHecho={onHecho}
  />
);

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
  const canModerate = puede('support_operations');

  const lista = useListaServidor(
    () =>
      adminReviewRepo.list({
        estadoModeracion: estado || undefined,
        calificacion: calificacion ? Number(calificacion) : undefined,
        idEmpresa,
        desde,
        hasta,
        orden: (orden || undefined) as 'calificacion' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [estado, calificacion, idEmpresa, desde, hasta, orden, direccion, url.pagina].join('|')
  );
  const abierta = lista.data?.items.find((r) => r.id === url.abierto) ?? null;

  const recargar = () => void lista.recargar();

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <Chips opciones={FILTROS} valor={estado} onCambiar={(v) => url.set({ estadoModeracion: v || undefined })} />
      </div>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <FiltroSelect etiqueta="Calificación" valor={calificacion} opciones={CALIFICACIONES} onCambiar={(v) => url.set({ calificacion: v })} todos="Todas" />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudieron cargar las reseñas."
          vacio="No hay reseñas con este estado."
          onPagina={url.setPagina}
        >
          {(items) => (
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Fecha</th>
                  <th>Calificación</th>
                  <th>Comentario</th>
                  <th>Estado</th>
                  {canModerate && <th>Moderación</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="clickable" onClick={() => url.abrir(r.id)}>
                    <td>
                      <b>{r.companyName}</b>
                    </td>
                    <td>{formatDateShort(fechaSD(r.createdAt))}</td>
                    <td>
                      <span className="proto-rating" aria-label={`${r.rating} de 5 estrellas`}>
                        {'★'.repeat(r.rating)}
                      </span>
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      <div>{r.comment ?? <span className="proto-muted">Sin comentario</span>}</div>
                      {r.tags.length > 0 && (
                        <div className="proto-muted" style={{ fontSize: 11 }}>
                          {r.tags.join(' · ')}
                        </div>
                      )}
                      {r.reportReason && (
                        <div style={{ fontSize: 11, color: 'var(--red)', marginTop: 4 }}>Motivo del reporte: {r.reportReason}</div>
                      )}
                    </td>
                    <td>
                      <span className={`proto-badge ${BADGE[r.status]}`}>{ETIQUETA[r.status]}</span>
                    </td>
                    {canModerate && (
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {r.status !== 'oculta' && <Moderar review={r} nuevo="oculta" etiqueta="Ocultar" onHecho={recargar} />}
                          {r.status !== 'visible' && <Moderar review={r} nuevo="visible" etiqueta="Dejar visible" onHecho={recargar} />}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </EstadoLista>
      </div>

      <PanelDetalle abierto={Boolean(url.abierto)} onCerrar={url.cerrar} titulo={abierta ? `Reseña de ${abierta.companyName}` : 'Reseña'} descripcion="Detalle de la reseña">
        {!abierta ? (
          <p className="proto-muted">Esta reseña no está en la página actual de la lista.</p>
        ) : (
          <>
            <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
              <span className={`proto-badge ${BADGE[abierta.status]}`}>{ETIQUETA[abierta.status]}</span>{' '}
              <span className="proto-rating">{'★'.repeat(abierta.rating)}</span> · {formatDateTime(abierta.createdAt)}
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
              {canModerate && abierta.status !== 'oculta' && <Moderar review={abierta} nuevo="oculta" etiqueta="Ocultar reseña" onHecho={recargar} />}
              {canModerate && abierta.status !== 'visible' && <Moderar review={abierta} nuevo="visible" etiqueta="Dejar visible" onHecho={recargar} />}
            </EspacioAcciones>
            <HistorialBitacora entidad="resena" idEntidad={abierta.id} />
          </>
        )}
      </PanelDetalle>
    </div>
  );
};

export default AdminReviewsPage;
