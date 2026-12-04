import React, { useEffect, useState } from 'react';
import { adminCompanyRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { AdminCompany, CertificationStatus } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const COMPANY_STATUS_LABELS: Record<CertificationStatus, string> = {
  pendiente: 'Pendiente',
  certificada: 'Certificada',
  suspendida: 'Suspendida',
};

const COMPANY_STATUS_BADGE: Record<CertificationStatus, string> = {
  pendiente: 'b-warn',
  certificada: 'b-ok',
  suspendida: 'b-wine',
};

/**
 * A04 · Certificación de empresas (/admin/empresas)
 * Estados oficiales: pendiente | certificada | suspendida (sin EN_REVISION).
 * Al rechazar, la empresa permanece en estado `pendiente`.
 */
export const AdminCompaniesPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [filter, setFilter] = useState<'todas' | CertificationStatus>('todas');
  const [selectedId, setSelectedId] = useState<string>('');
  const [note, setNote] = useState('');
  const [commissionInput, setCommissionInput] = useState('');
  const [saving, setSaving] = useState(false);

  const canCertify = actor ? hasPermission(actor.role, 'companies:certify') : false;
  const canEditCommission = actor ? hasPermission(actor.role, 'companies:commission') : false;

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminCompanyRepo.list();
      setCompanies(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
        setCommissionInput(String(list[0].commissionRate ?? 15));
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las empresas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = companies.filter((c) => (filter === 'todas' ? true : c.status === filter));
  const selected = companies.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const runAction = async (action: 'certify' | 'reject' | 'suspend' | 'reactivate') => {
    if (!actor || !selected) return;
    setSaving(true);
    try {
      if (action === 'certify') {
        await adminCompanyRepo.certify(actor, selected.id, note || 'Certificada');
        showToast(`${selected.name} certificada.`, 'success');
      } else if (action === 'reject') {
        await adminCompanyRepo.reject(actor, selected.id, note);
        showToast(`Observaciones enviadas. ${selected.name} permanece pendiente.`, 'info');
      } else if (action === 'suspend') {
        await adminCompanyRepo.suspend(actor, selected.id, note);
        showToast(`${selected.name} suspendida.`, 'warning');
      } else {
        await adminCompanyRepo.reactivate(actor, selected.id, note || 'Reactivada');
        showToast(`${selected.name} reactivada.`, 'success');
      }
      setNote('');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCommission = async () => {
    if (!actor || !selected) return;
    const rate = Number(commissionInput);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      showToast('Porcentaje de comisión inválido.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await adminCompanyRepo.updateCommission(actor, selected.id, rate);
      showToast(`Comisión de ${selected.name} actualizada a ${rate}%.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo actualizar la comisión.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(['todas', 'pendiente', 'certificada', 'suspendida'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'todas'
              ? `Todas · ${companies.length}`
              : `${COMPANY_STATUS_LABELS[st]} · ${companies.filter((c) => c.status === st).length}`}
          </div>
        ))}
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Empresas ({filtered.length})</div>
          </div>
          {filtered.map((c) => (
            <div
              key={c.id}
              className="vitem"
              onClick={() => {
                setSelectedId(c.id);
                setCommissionInput(String(c.commissionRate ?? 15));
              }}
              style={{
                cursor: 'pointer',
                borderColor: selected?.id === c.id ? 'var(--wine)' : undefined,
                background: selected?.id === c.id ? '#fdf6f2' : '#fff',
              }}
            >
              <div className="info">
                <div className="nm">{c.name}</div>
                <div className="proto-muted">
                  RNC {c.rnc} · {c.zone} · Comisión {c.commissionRate ?? 15}%
                </div>
              </div>
              <span className={`proto-badge ${COMPANY_STATUS_BADGE[c.status]}`}>
                {COMPANY_STATUS_LABELS[c.status]}
              </span>
            </div>
          ))}
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona una empresa.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{selected.name}</div>
                  <div className="proto-muted">
                    {selected.legalName || selected.email} · RNC {selected.rnc}
                  </div>
                </div>
                <span className={`proto-badge ${COMPANY_STATUS_BADGE[selected.status]}`}>
                  {COMPANY_STATUS_LABELS[selected.status]}
                </span>
              </div>

              {selected.lastReason && (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  Última observación: <b>{selected.lastReason}</b>
                </div>
              )}

              {canCertify && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Observaciones o motivo (obligatorio para rechazar o suspender)…"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      fontSize: 12.5,
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {selected.status === 'pendiente' && (
                      <>
                        <button
                          className="tbtn pri"
                          disabled={saving}
                          onClick={() => runAction('certify')}
                        >
                          ✓ Certificar empresa
                        </button>
                        <button
                          className="tbtn dg"
                          disabled={saving}
                          onClick={() => runAction('reject')}
                        >
                          Rechazar (permanece pendiente)
                        </button>
                      </>
                    )}
                    {selected.status === 'certificada' && (
                      <button
                        className="tbtn dg"
                        disabled={saving}
                        onClick={() => runAction('suspend')}
                      >
                        Suspender empresa
                      </button>
                    )}
                    {selected.status === 'suspendida' && (
                      <button
                        className="tbtn pri"
                        disabled={saving}
                        onClick={() => runAction('reactivate')}
                      >
                        Reactivar empresa
                      </button>
                    )}
                  </div>
                </div>
              )}

              {canEditCommission && (
                <div
                  style={{
                    paddingTop: 12,
                    borderTop: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600 }}>Comisión (%):</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={commissionInput}
                    onChange={(e) => setCommissionInput(e.target.value)}
                    style={{
                      width: 80,
                      padding: '6px 8px',
                      borderRadius: 8,
                      border: '1px solid var(--line)',
                      fontSize: 12.5,
                    }}
                  />
                  <button className="tbtn pri" disabled={saving} onClick={handleSaveCommission}>
                    Guardar comisión
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminCompaniesPage;
