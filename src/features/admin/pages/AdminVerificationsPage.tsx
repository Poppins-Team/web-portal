import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { StaffVerificationDetail, VerificationRow, VerificationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { formatDateTime } from '@/utils/format';

const ESTADOS: { valor: '' | VerificationStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'aprobada', etiqueta: 'Aprobadas' },
  { valor: 'rechazada', etiqueta: 'Rechazadas' },
];

const TIPOS: { valor: '' | 'personal' | 'empresa'; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Personal y empresas' },
  { valor: 'personal', etiqueta: 'Personal' },
  { valor: 'empresa', etiqueta: 'Empresas' },
];

/**
 * A05 · Verificaciones (/admin/verificaciones). Filtros por tipo y estado y paginación del servidor;
 * se actualiza solo al volver a la pestaña y cada 60 s. Las de personal se aprueban o rechazan aquí;
 * las de empresa se resuelven certificando o rechazando en la sección Empresas.
 */
export const AdminVerificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | VerificationStatus;
  const tipo = url.get('tipo') as '' | 'personal' | 'empresa';

  const lista = useListaServidor(
    () =>
      adminVerificationRepo.list({
        tipo: tipo || undefined,
        estado: estado || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${estado}|${tipo}|${url.pagina}`,
    true
  );

  const [selected, setSelected] = useState<VerificationRow | null>(null);
  const [detail, setDetail] = useState<StaffVerificationDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [observation, setObservation] = useState('');
  const [saving, setSaving] = useState(false);

  const canReview = actor ? hasPermission(actor.role, 'verifications:review') : false;

  const loadDetail = useCallback(async (fila: VerificationRow | null) => {
    setDetail(null);
    setDetailError(null);
    if (!fila || fila.kind !== 'personal') return;
    try {
      setDetail(await adminVerificationRepo.getStaff(fila.id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    if (!selected && lista.data?.items[0]) setSelected(lista.data.items[0]);
  }, [lista.data, selected]);

  useEffect(() => {
    void loadDetail(selected);
  }, [selected, loadDetail]);

  const handleDecision = async (decision: 'aprobada' | 'rechazada') => {
    if (!detail) return;
    setSaving(true);
    try {
      const actualizado =
        decision === 'aprobada'
          ? await adminVerificationRepo.approve(detail.id)
          : await adminVerificationRepo.reject(detail.id, observation);
      setDetail(actualizado);
      setObservation('');
      showToast(
        `Verificación de ${actualizado.staff.name} marcada como ${STAFF_STATUS_LABELS[decision]}.`,
        decision === 'aprobada' ? 'success' : 'warning'
      );
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo registrar la decisión.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDocument = async (idDocumento: string) => {
    try {
      const link = await adminVerificationRepo.getDocumentUrl('personal', idDocumento);
      window.open(link, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo obtener el enlace del documento.'), 'error');
    }
  };

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ESTADOS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
        <select
          className="fselect"
          style={{ marginLeft: 'auto' }}
          value={tipo}
          onChange={(e) => url.set({ tipo: e.target.value || undefined })}
          aria-label="Filtrar por tipo"
        >
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Expedientes {lista.data ? `(${lista.data.total})` : ''}</div>
          </div>
          <EstadoLista
            data={lista.data}
            loading={lista.loading}
            error={lista.error}
            onRetry={lista.recargar}
            fallback="No se pudieron cargar las verificaciones."
            vacio="No hay verificaciones con estos filtros."
            onPagina={url.setPagina}
          >
            {(items) =>
              items.map((v) => (
                <div
                  key={`${v.kind}-${v.id}`}
                  className="vitem"
                  onClick={() => setSelected(v)}
                  style={{
                    cursor: 'pointer',
                    borderColor: selected?.id === v.id ? 'var(--wine)' : undefined,
                    background: selected?.id === v.id ? '#fdf6f2' : '#fff',
                  }}
                >
                  <div className="info">
                    <div className="nm">{v.name}</div>
                    <div className="proto-muted">
                      {v.kind === 'personal' ? 'Personal' : 'Empresa'} · {v.companyName} · enviado {formatDateTime(v.submittedAt)}
                    </div>
                  </div>
                  <span className={`proto-badge ${STAFF_STATUS_BADGE[v.status]}`}>{STAFF_STATUS_LABELS[v.status]}</span>
                </div>
              ))
            }
          </EstadoLista>
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un expediente.</p>
          ) : selected.kind === 'empresa' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="t">{selected.name}</div>
              <p className="proto-muted">
                Los documentos de una empresa se revisan y se resuelven desde Empresas (certificar o rechazar).
              </p>
              <button className="tbtn pri" onClick={() => navigate('/admin/empresas')}>
                Ir a Empresas
              </button>
            </div>
          ) : detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar el expediente.')} onRetry={() => loadDetail(selected)} />
          ) : !detail ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{detail.staff.name}</div>
                  <div className="proto-muted">
                    {detail.company.name} · {detail.staff.email}
                  </div>
                </div>
                <span className={`proto-badge ${STAFF_STATUS_BADGE[detail.status]}`}>{STAFF_STATUS_LABELS[detail.status]}</span>
              </div>

              {!detail.current && (
                <div className="proto-muted">Este envío ya no es el vigente: el personal envió documentos más recientes.</div>
              )}

              {detail.observations && (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  Observaciones: <b>{detail.observations}</b>
                </div>
              )}

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {detail.documents.map((d) => (
                  <button key={d.id} className="tbtn" onClick={() => handleOpenDocument(d.id)}>
                    📄 Ver {d.type}
                  </button>
                ))}
                {detail.documents.length === 0 && <span className="proto-muted">Sin documentos adjuntos.</span>}
              </div>

              {canReview && detail.status === 'pendiente' && detail.current && (
                <>
                  <textarea
                    rows={2}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Observación del revisor (obligatoria para rechazar)…"
                    style={estiloCampo}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="tbtn pri" disabled={saving} onClick={() => handleDecision('aprobada')}>
                      ✓ Aprobar verificación
                    </button>
                    <button className="tbtn dg" disabled={saving} onClick={() => handleDecision('rechazada')}>
                      ✕ Rechazar
                    </button>
                  </div>
                </>
              )}

              {detail.history.length > 1 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Historial</div>
                  {detail.history.map((h) => (
                    <div key={h.id} className="proto-muted" style={{ fontSize: 12 }}>
                      {formatDateTime(h.submittedAt)} · {STAFF_STATUS_LABELS[h.status]}
                      {h.observations ? ` · ${h.observations}` : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminVerificationsPage;
