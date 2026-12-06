import React, { useState } from 'react';
import { adminReviewRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { AdminReview, ReviewModerationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista } from '../components/Lista';
import { formatDateShort } from '@/utils/format';
import { fechaSD } from '@/utils/dates';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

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

/**
 * A09 · Moderación de reseñas (/admin/resenas). Filtro `estadoModeracion` y paginación del servidor.
 * Moderar envía `{ estado: 'visible' | 'oculta' }`. El contrato no trae el autor ni el motivo del reporte.
 */
export const AdminReviewsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const estado = url.get('estadoModeracion') as '' | ReviewModerationStatus;
  const [savingId, setSavingId] = useState<string | null>(null);
  const canModerate = actor ? hasPermission(actor.role, 'reviews:moderate') : false;

  const lista = useListaServidor(
    () => adminReviewRepo.list({ estadoModeracion: estado || undefined, pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }),
    `${estado}|${url.pagina}`
  );

  const handleModerate = async (review: AdminReview, nuevo: 'visible' | 'oculta') => {
    setSavingId(review.id);
    try {
      await adminReviewRepo.moderate(review.id, nuevo);
      showToast(`Reseña actualizada a ${ETIQUETA[nuevo].toLowerCase()}.`, 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo moderar la reseña.'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <Chips opciones={FILTROS} valor={estado} onCambiar={(v) => url.set({ estadoModeracion: v || undefined })} />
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
                  <tr key={r.id}>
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
                    </td>
                    <td>
                      <span className={`proto-badge ${BADGE[r.status]}`}>{ETIQUETA[r.status]}</span>
                    </td>
                    {canModerate && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {r.status !== 'oculta' && (
                            <button className="tbtn dg" disabled={savingId === r.id} onClick={() => handleModerate(r, 'oculta')}>
                              Ocultar
                            </button>
                          )}
                          {r.status !== 'visible' && (
                            <button className="tbtn pri" disabled={savingId === r.id} onClick={() => handleModerate(r, 'visible')}>
                              Dejar visible
                            </button>
                          )}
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
    </div>
  );
};

export default AdminReviewsPage;
