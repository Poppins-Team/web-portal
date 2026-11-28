import React, { useEffect, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';
import { formatDateShort, formatDateTime } from '@/utils/format';
import { adminVerificationRepo } from '../services';
import { IdentityVerification, VerificationStatus } from '../types';
import { useAdminAuthStore } from '../store';

const VER_BADGE: Record<VerificationStatus, string> = {
  PENDIENTE: 'b-warn',
  APROBADA: 'b-ok',
  RECHAZADA: 'b-wine',
};

/**
 * A05 · Verificación de personal (/admin/verificaciones)
 * Expedientes ficticios PENDIENTE / APROBADA / RECHAZADA.
 * Aprobar habilita elegibilidad local; rechazar exige observación; consulta restringida audita.
 */
export const AdminVerificationsPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<IdentityVerification[]>([]);
  const [filter, setFilter] = useState<'TODOS' | VerificationStatus>('TODOS');
  const [selectedId, setSelectedId] = useState<string>('');
  const [observation, setObservation] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!admin) return;
    setLoading(true);
    try {
      const list = await adminVerificationRepo.list(admin);
      setItems(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin?.role]);

  const filtered = items.filter((v) => (filter === 'TODOS' ? true : v.status === filter));
  const selected = items.find((v) => v.id === selectedId) ?? filtered[0] ?? null;

  const handleSelect = async (v: IdentityVerification) => {
    setSelectedId(v.id);
    setObservation('');
    if (admin) {
      await adminVerificationRepo.logRestrictedView(admin, v.id);
    }
  };

  const handleDecision = async (decision: 'APROBADA' | 'RECHAZADA') => {
    if (!admin || !selected) return;
    if (decision === 'RECHAZADA' && !observation.trim()) {
      showToast('Debes escribir una observación del revisor para rechazar el expediente.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await adminVerificationRepo.resolve(admin, selected.id, decision, observation);
      const updatedList = await adminVerificationRepo.list(admin);
      setItems(updatedList);
      setObservation('');
      showToast(
        decision === 'APROBADA'
          ? `Expediente ${selected.id} aprobado. Personal habilitado en entorno demo.`
          : `Expediente ${selected.id} rechazado con observación registrada.`,
        decision === 'APROBADA' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al procesar expediente.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(['TODOS', 'PENDIENTE', 'APROBADA', 'RECHAZADA'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'TODOS' ? `Todos · ${items.length}` : st}
          </div>
        ))}
      </div>

      <div className="proto-grid2">
        {/* Lista de expedientes */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Expedientes de identidad (demo)</div>
            <span className="proto-muted">Sin documentos reales</span>
          </div>
          {filtered.length === 0 ? (
            <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
              No hay expedientes en este estado.
            </p>
          ) : (
            filtered.map((v) => (
              <div
                key={v.id}
                className="vitem"
                onClick={() => handleSelect(v)}
                style={{
                  cursor: 'pointer',
                  borderColor: selected?.id === v.id ? 'var(--wine)' : undefined,
                  background: selected?.id === v.id ? '#fdf6f2' : '#fff',
                }}
              >
                <div className="doc">🪪</div>
                <div className="info">
                  <div className="nm">
                    {v.id} · {v.staffName}
                  </div>
                  <div className="proto-muted">
                    {v.companyName} · {v.zone} · {formatDateShort(v.submittedAt)}
                  </div>
                </div>
                <span className={`proto-badge ${VER_BADGE[v.status]}`}>{v.status}</span>
              </div>
            ))
          )}
        </div>

        {/* Panel de revisión */}
        <div className="proto-card">
          {!selected ? (
            <p className="proto-muted">Selecciona un expediente para revisar.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div className="t">Expediente {selected.id}</div>
                <span className={`proto-badge ${VER_BADGE[selected.status]}`}>{selected.status}</span>
              </div>

              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: '#faf4f0',
                  border: '1px solid var(--line)',
                  fontSize: '12.5px',
                  lineHeight: 1.7,
                }}
              >
                <div><b>Nombre:</b> {selected.staffName}</div>
                <div><b>Empresa:</b> {selected.companyName}</div>
                <div><b>Tipo:</b> {selected.documentType}</div>
                <div><b>Archivo:</b> {selected.documentPreviewLabel}</div>
              </div>

              <div>
                <label
                  htmlFor="verif-obs"
                  style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}
                >
                  Observación del revisor (obligatoria para rechazar)
                </label>
                <textarea
                  id="verif-obs"
                  rows={3}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Escribe tus observaciones de validación…"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--line)',
                    font: 'inherit',
                    fontSize: '12px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="tbtn pri"
                  style={{ flex: 1, padding: '9px 12px' }}
                  disabled={saving}
                  onClick={() => handleDecision('APROBADA')}
                >
                  ✔ Aprobar
                </button>
                <button
                  className="tbtn dg"
                  style={{ flex: 1, padding: '9px 12px' }}
                  disabled={saving}
                  onClick={() => handleDecision('RECHAZADA')}
                >
                  ✕ Rechazar
                </button>
              </div>

              <div style={{ borderTop: '1px solid var(--line)', paddingTop: '12px' }}>
                <div style={{ fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: 'var(--wine)' }}>
                  Historial de decisiones ({selected.decisions.length})
                </div>
                {selected.decisions.length === 0 ? (
                  <div className="proto-muted">Aún no se registran decisiones sobre este expediente.</div>
                ) : (
                  selected.decisions.map((d) => (
                    <div key={d.id} className="rev">
                      <div className="h">
                        <span className="nm">{d.status}</span>
                        <span className="dt">{formatDateTime(d.timestamp)}</span>
                      </div>
                      <p>{d.observation}</p>
                      <div className="dt">Revisor: {d.actor}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminVerificationsPage;
