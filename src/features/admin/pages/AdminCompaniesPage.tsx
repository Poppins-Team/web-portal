import React, { useCallback, useEffect, useState } from 'react';
import { adminCompanyRepo, adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { AdminCompanyDetail, CertificationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { formatDateShort, formatDateTime } from '@/utils/format';
import { fechaSD } from '@/utils/dates';

const ETIQUETA: Record<CertificationStatus, string> = {
  pendiente: 'Pendiente',
  certificada: 'Certificada',
  suspendida: 'Suspendida',
};

const BADGE: Record<CertificationStatus, string> = {
  pendiente: 'b-warn',
  certificada: 'b-ok',
  suspendida: 'b-wine',
};

const FILTROS: { valor: '' | CertificationStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'certificada', etiqueta: 'Certificadas' },
  { valor: 'suspendida', etiqueta: 'Suspendidas' },
];

/**
 * A04 · Certificación de empresas (/admin/empresas). La lista, el filtro por estado y la
 * paginación son del servidor; el detalle sale de `GET /admin/empresas/{id}`. Al rechazar, la
 * empresa permanece en `pendiente`.
 */
export const AdminCompaniesPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | CertificationStatus;

  const lista = useListaServidor(
    () => adminCompanyRepo.list({ estado: estado || undefined, pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }),
    `${estado}|${url.pagina}`
  );

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<AdminCompanyDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [note, setNote] = useState('');
  const [commissionInput, setCommissionInput] = useState('');
  const [saving, setSaving] = useState(false);

  const canCertify = actor ? hasPermission(actor.role, 'companies:certify') : false;
  const canEditCommission = actor ? hasPermission(actor.role, 'companies:commission') : false;

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      setDetailError(null);
      const d = await adminCompanyRepo.getById(id);
      setDetail(d);
      setCommissionInput(d.commissionRate === null ? '' : String(d.commissionRate));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    if (!selectedId && lista.data?.items[0]) setSelectedId(lista.data.items[0].id);
  }, [lista.data, selectedId]);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const runAction = async (action: 'certify' | 'reject' | 'suspend' | 'reactivate') => {
    if (!detail) return;
    setSaving(true);
    try {
      if (action === 'certify') {
        await adminCompanyRepo.certify(detail.id);
        showToast(`${detail.name} certificada.`, 'success');
      } else if (action === 'reject') {
        await adminCompanyRepo.reject(detail.id, note);
        showToast(`Observaciones enviadas. ${detail.name} permanece pendiente.`, 'info');
      } else if (action === 'suspend') {
        await adminCompanyRepo.suspend(detail.id, note);
        showToast(`${detail.name} suspendida.`, 'warning');
      } else {
        await adminCompanyRepo.reactivate(detail.id);
        showToast(`${detail.name} reactivada.`, 'success');
      }
      setNote('');
      await Promise.all([lista.recargar(), loadDetail(detail.id)]);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCommission = async (restablecer: boolean) => {
    if (!detail) return;
    let tasa: number | null = null;
    if (!restablecer) {
      tasa = Number(commissionInput);
      if (commissionInput.trim() === '' || !Number.isFinite(tasa) || tasa < 0 || tasa > 100) {
        showToast('Indica un porcentaje de comisión entre 0 y 100.', 'warning');
        return;
      }
    }
    setSaving(true);
    try {
      await adminCompanyRepo.updateCommission(detail.id, tasa);
      showToast(
        tasa === null
          ? `${detail.name} vuelve a la comisión general.`
          : `Comisión de ${detail.name} actualizada a ${tasa}%.`,
        'success'
      );
      await loadDetail(detail.id);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo actualizar la comisión.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDocument = async (docId: string) => {
    try {
      const link = await adminVerificationRepo.getDocumentUrl('empresa', docId);
      window.open(link, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo abrir el documento.'), 'error');
    }
  };

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <Chips opciones={FILTROS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Empresas {lista.data ? `(${lista.data.total})` : ''}</div>
          </div>
          <EstadoLista
            data={lista.data}
            loading={lista.loading}
            error={lista.error}
            onRetry={lista.recargar}
            fallback="No se pudieron cargar las empresas."
            vacio="No hay empresas con este estado."
            onPagina={url.setPagina}
          >
            {(items) =>
              items.map((c) => (
                <div
                  key={c.id}
                  className="vitem"
                  onClick={() => setSelectedId(c.id)}
                  style={{
                    cursor: 'pointer',
                    borderColor: selectedId === c.id ? 'var(--wine)' : undefined,
                    background: selectedId === c.id ? '#fdf6f2' : '#fff',
                  }}
                >
                  <div className="info">
                    <div className="nm">{c.name}</div>
                    <div className="proto-muted">
                      RNC {c.rnc} · {c.totalReviews > 0 ? `${c.rating.toFixed(1)} ★ (${c.totalReviews})` : 'Sin reseñas'}
                      {c.pendingVerification ? ' · Verificación pendiente' : ''}
                    </div>
                  </div>
                  <span className={`proto-badge ${BADGE[c.status]}`}>{ETIQUETA[c.status]}</span>
                </div>
              ))
            }
          </EstadoLista>
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar la empresa.')} onRetry={() => loadDetail(selectedId)} />
          ) : !selectedId ? (
            <p className="proto-muted">Selecciona una empresa.</p>
          ) : !detail ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{detail.name}</div>
                  <div className="proto-muted">
                    {detail.legalName} · RNC {detail.rnc}
                  </div>
                </div>
                <span className={`proto-badge ${BADGE[detail.status]}`}>{ETIQUETA[detail.status]}</span>
              </div>

              <div className="proto-muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
                {detail.email} · {detail.phone}
                <br />
                {detail.address}
                <br />
                Alta: {formatDateShort(fechaSD(detail.createdAt))}
                {detail.certifiedAt ? ` · Certificada: ${formatDateShort(fechaSD(detail.certifiedAt))}` : ''} · Personal:{' '}
                {detail.staffCount}
              </div>

              {detail.description && <div style={{ fontSize: 12.5 }}>{detail.description}</div>}

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Zonas de cobertura</div>
                {detail.zones.length === 0 ? (
                  <span className="proto-muted">Sin zonas registradas.</span>
                ) : (
                  detail.zones.map((z) => (
                    <span key={z.id} className="proto-badge b-info" style={{ marginRight: 6 }}>
                      {z.zone} · {z.province}
                    </span>
                  ))
                )}
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Responsables</div>
                {detail.responsibles.map((r) => (
                  <div key={r.id} className="proto-muted" style={{ fontSize: 12 }}>
                    {r.name} · {r.email} · {r.status}
                  </div>
                ))}
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Expediente de verificación</div>
                {detail.verifications.length === 0 ? (
                  <span className="proto-muted">Sin envíos de documentos.</span>
                ) : (
                  detail.verifications.map((v) => (
                    <div key={v.id} style={{ fontSize: 12, marginBottom: 6 }}>
                      <b>{v.status}</b> · enviado {formatDateTime(v.submittedAt)}
                      {v.decidedAt ? ` · decidido ${formatDateTime(v.decidedAt)}` : ''}
                      {v.observations ? <div className="proto-muted">Observaciones: {v.observations}</div> : null}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {v.documents.map((d) => (
                          <button key={d.id} className="tbtn" onClick={() => openDocument(d.id)}>
                            Ver {d.type}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {canCertify && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Observaciones o motivo (obligatorio para rechazar o suspender)…"
                    style={estiloCampo}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {detail.status === 'pendiente' && (
                      <>
                        <button className="tbtn pri" disabled={saving} onClick={() => runAction('certify')}>
                          ✓ Certificar empresa
                        </button>
                        <button className="tbtn dg" disabled={saving} onClick={() => runAction('reject')}>
                          Rechazar (permanece pendiente)
                        </button>
                      </>
                    )}
                    {detail.status === 'certificada' && (
                      <button className="tbtn dg" disabled={saving} onClick={() => runAction('suspend')}>
                        Suspender empresa
                      </button>
                    )}
                    {detail.status === 'suspendida' && (
                      <button className="tbtn pri" disabled={saving} onClick={() => runAction('reactivate')}>
                        Reactivar empresa
                      </button>
                    )}
                  </div>
                </div>
              )}

              {canEditCommission && (
                <div style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>Comisión propia (%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={commissionInput}
                      onChange={(e) => setCommissionInput(e.target.value)}
                      placeholder="General"
                      aria-label="Comisión propia en porcentaje"
                      style={{ ...estiloCampo, width: 90 }}
                    />
                    <button className="tbtn pri" disabled={saving} onClick={() => handleSaveCommission(false)}>
                      Guardar comisión
                    </button>
                    {detail.commissionRate !== null && (
                      <button className="tbtn" disabled={saving} onClick={() => handleSaveCommission(true)}>
                        Usar la comisión general
                      </button>
                    )}
                  </div>
                  <div className="proto-muted" style={{ marginTop: 4 }}>
                    {detail.commissionRate === null
                      ? 'Esta empresa usa la comisión general de la plataforma.'
                      : `Tasa propia vigente: ${detail.commissionRate}%.`}
                  </div>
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
