import React, { useEffect, useState } from 'react';
import { adminVerificationRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { IdentityVerification, VerificationStatus } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

/**
 * A05 · Verificación de personal (/admin/verificaciones)
 * Estados oficiales: pendiente | aprobada | rechazada.
 */
export const AdminVerificationsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<IdentityVerification[]>([]);
  const [filter, setFilter] = useState<'todas' | VerificationStatus>('todas');
  const [selectedId, setSelectedId] = useState<string>('');
  const [observation, setObservation] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!actor) return;
    setLoading(true);
    try {
      const list = await adminVerificationRepo.list(actor);
      setItems(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las verificaciones.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor]);

  const filtered = items.filter((v) => (filter === 'todas' ? true : v.status === filter));
  const selected = items.find((v) => v.id === selectedId) ?? filtered[0] ?? null;

  const handleDecision = async (decision: 'aprobada' | 'rechazada') => {
    if (!actor || !selected) return;
    setSaving(true);
    try {
      await adminVerificationRepo.resolve(actor, selected.id, decision, observation);
      setObservation('');
      showToast(
        `Verificación de ${selected.staffName} marcada como ${STAFF_STATUS_LABELS[decision]}.`,
        decision === 'aprobada' ? 'success' : 'warning'
      );
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDocument = async () => {
    if (!actor || !selected) return;
    try {
      const url = await adminVerificationRepo.getDocumentUrl(
        actor,
        'personal',
        selected.documentId || selected.id
      );
      if (url && url !== '#documento-demo') {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        showToast('Vista previa de documento disponible en entorno con backend.', 'info');
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo obtener la URL firmada del documento.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(['todas', 'pendiente', 'aprobada', 'rechazada'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'todas'
              ? `Todas · ${items.length}`
              : `${STAFF_STATUS_LABELS[st]} · ${items.filter((v) => v.status === st).length}`}
          </div>
        ))}
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Expedientes de personal ({filtered.length})</div>
          </div>
          {filtered.map((v) => (
            <div
              key={v.id}
              className="vitem"
              onClick={() => setSelectedId(v.id)}
              style={{
                cursor: 'pointer',
                borderColor: selected?.id === v.id ? 'var(--wine)' : undefined,
                background: selected?.id === v.id ? '#fdf6f2' : '#fff',
              }}
            >
              <div className="info">
                <div className="nm">{v.staffName}</div>
                <div className="proto-muted">
                  {v.companyName} · {v.documentType}
                </div>
              </div>
              <span className={`proto-badge ${STAFF_STATUS_BADGE[v.status]}`}>
                {STAFF_STATUS_LABELS[v.status]}
              </span>
            </div>
          ))}
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un expediente.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{selected.staffName}</div>
                  <div className="proto-muted">
                    {selected.companyName} · {selected.documentType}
                  </div>
                </div>
                <span className={`proto-badge ${STAFF_STATUS_BADGE[selected.status]}`}>
                  {STAFF_STATUS_LABELS[selected.status]}
                </span>
              </div>

              <button className="tbtn" onClick={handleOpenDocument}>
                📄 Ver documento adjunto (URL firmada)
              </button>

              {selected.status === 'pendiente' && (
                <>
                  <textarea
                    rows={2}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Observación del revisor (obligatoria para rechazar)…"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      fontSize: 12.5,
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="tbtn pri"
                      disabled={saving}
                      onClick={() => handleDecision('aprobada')}
                    >
                      ✓ Aprobar verificación
                    </button>
                    <button
                      className="tbtn dg"
                      disabled={saving}
                      onClick={() => handleDecision('rechazada')}
                    >
                      ✕ Rechazar
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminVerificationsPage;
