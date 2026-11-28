import React, { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { showToast } from '@/utils/toast';
import { formatDateShort } from '@/utils/format';
import { adminCompanyRepo } from '../services';
import { AdminCompany, CertificationStatus } from '../types';
import { useAdminAuthStore } from '../store';

const CERT_BADGE: Record<CertificationStatus, string> = {
  CERTIFICADA: 'b-ok',
  EN_REVISION: 'b-tang',
  PENDIENTE: 'b-warn',
  RECHAZADA: 'b-wine',
  SUSPENDIDA: 'b-wine',
};

/**
 * A04 · Certificación de empresas (/admin/empresas)
 * Flujo: PENDIENTE -> EN_REVISION -> CERTIFICADA, ramas RECHAZADA / SUSPENDIDA.
 * Solo CERTIFICADA es elegible en catálogo. Cada cambio exige motivo y genera auditoría.
 */
export const AdminCompaniesPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [statusFilter, setStatusFilter] = useState<'TODAS' | CertificationStatus>('TODAS');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AdminCompany | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setCompanies(await adminCompanyRepo.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return companies.filter((c) => {
      if (statusFilter !== 'TODAS' && c.status !== statusFilter) return false;
      if (q && !`${c.name} ${c.zone} ${c.rnc}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [companies, statusFilter, search]);

  const handleTransition = async (nextStatus: CertificationStatus) => {
    if (!admin || !selected) return;
    if (!reason.trim()) {
      showToast('Debes ingresar un motivo para guardar el cambio de certificación.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const updated = await adminCompanyRepo.transitionCertification(
        admin,
        selected.id,
        nextStatus,
        reason
      );
      setCompanies(await adminCompanyRepo.list());
      setSelected(updated);
      setReason('');
      showToast(`${updated.name} pasó a estado ${nextStatus}. Evento registrado en auditoría.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo completar el cambio.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODAS', 'CERTIFICADA', 'EN_REVISION', 'PENDIENTE', 'RECHAZADA', 'SUSPENDIDA'] as const).map(
          (st) => (
            <div
              key={st}
              className={`fchip ${statusFilter === st ? 'on' : ''}`}
              onClick={() => setStatusFilter(st)}
              role="button"
              tabIndex={0}
            >
              {st === 'TODAS' ? `Todas · ${companies.length}` : st}
            </div>
          )
        )}
        <div className="search" style={{ marginLeft: 'auto', width: '220px' }}>
          <span>🔎</span>
          <input
            placeholder="Buscar empresa o zona…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar empresas"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Zona</th>
              <th>Personal</th>
              <th>Certificación</th>
              <th>Elegible catálogo</th>
              <th style={{ textAlign: 'right' }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay empresas que coincidan con el filtro.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr
                  key={c.id}
                  className="clickable"
                  onClick={() => {
                    setSelected(c);
                    setReason('');
                  }}
                >
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <div className="proto-muted" style={{ fontSize: '11px' }}>
                      RNC ficticio: {c.rnc} · Alta {formatDateShort(c.submittedAt)}
                    </div>
                  </td>
                  <td>{c.zone}</td>
                  <td>{c.staffCount} especialistas</td>
                  <td>
                    <span className={`proto-badge ${CERT_BADGE[c.status]}`}>{c.status}</span>
                  </td>
                  <td>
                    {c.status === 'CERTIFICADA' ? (
                      <span className="proto-badge b-ok">✔ Sí</span>
                    ) : (
                      <span className="proto-badge b-gray">No elegible</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="tbtn pri"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(c);
                        setReason('');
                      }}
                    >
                      Ver
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Drawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? selected.name : 'Expediente de empresa'}
        description="Flujo permitido: PENDIENTE → EN_REVISION → CERTIFICADA (ramas RECHAZADA / SUSPENDIDA)."
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`proto-badge ${CERT_BADGE[selected.status]}`}>{selected.status}</span>
              <span className="proto-muted">RNC: {selected.rnc}</span>
              <span className="proto-muted">· {selected.zone}</span>
            </div>

            <div className="proto-card" style={{ padding: '14px', fontSize: '12.5px' }}>
              <div><b>Correo demo:</b> {selected.email}</div>
              <div><b>Personal registrado:</b> {selected.staffCount}</div>
              <div><b>Servicios completados:</b> {selected.completedJobs}</div>
              {selected.lastReason && (
                <div style={{ marginTop: '8px' }} className="proto-muted">
                  <b>Última nota:</b> {selected.lastReason}
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Motivo / justificación (obligatorio)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Registra el motivo de aprobación, revisión, rechazo o suspensión…"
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

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {selected.status === 'PENDIENTE' && (
                <>
                  <button
                    className="tbtn pri"
                    disabled={saving}
                    onClick={() => handleTransition('EN_REVISION')}
                  >
                    Mover a EN_REVISION
                  </button>
                  <button
                    className="tbtn dg"
                    disabled={saving}
                    onClick={() => handleTransition('RECHAZADA')}
                  >
                    Rechazar solicitud
                  </button>
                </>
              )}
              {selected.status === 'EN_REVISION' && (
                <>
                  <button
                    className="tbtn pri"
                    disabled={saving}
                    onClick={() => handleTransition('CERTIFICADA')}
                  >
                    ✔ Aprobar certificación
                  </button>
                  <button
                    className="tbtn dg"
                    disabled={saving}
                    onClick={() => handleTransition('RECHAZADA')}
                  >
                    Rechazar
                  </button>
                </>
              )}
              {selected.status === 'CERTIFICADA' && (
                <button
                  className="tbtn dg"
                  disabled={saving}
                  onClick={() => handleTransition('SUSPENDIDA')}
                >
                  Suspender certificación
                </button>
              )}
              {selected.status === 'SUSPENDIDA' && (
                <button
                  className="tbtn pri"
                  disabled={saving}
                  onClick={() => handleTransition('CERTIFICADA')}
                >
                  Restaurar certificación
                </button>
              )}
              {selected.status === 'RECHAZADA' && (
                <button
                  className="tbtn"
                  disabled={saving}
                  onClick={() => handleTransition('EN_REVISION')}
                >
                  Reabrir en EN_REVISION
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default AdminCompaniesPage;
