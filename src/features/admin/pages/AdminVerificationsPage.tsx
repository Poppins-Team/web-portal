import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { StaffVerificationDetail, VerificationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { CampoBusqueda, FiltroActivo, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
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

const ORDEN = [{ valor: 'fechaEnvio', etiqueta: 'Fecha de envío' }];

/**
 * A05 · Verificaciones (/admin/verificaciones). Tipo, estado, empresa, búsqueda (`q`: nombre),
 * rango de envío, orden y página van al servidor y quedan en la URL; se actualiza al volver a la
 * pestaña y cada 60 s. Las de personal se abren en el panel lateral (`?id=`) y se aprueban o rechazan
 * ahí; las de empresa llevan al detalle de la empresa, donde se certifica o rechaza.
 */
export const AdminVerificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | VerificationStatus;
  const tipo = url.get('tipo') as '' | 'personal' | 'empresa';
  const q = url.get('q');
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const lista = useListaServidor(
    () =>
      adminVerificationRepo.list({
        tipo: tipo || undefined,
        estado: estado || undefined,
        q,
        idEmpresa,
        desde,
        hasta,
        orden: (orden || undefined) as 'fechaEnvio' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [estado, tipo, q, idEmpresa, desde, hasta, orden, direccion, url.pagina].join('|'),
    true
  );

  const selectedId = url.abierto;
  const [detail, setDetail] = useState<StaffVerificationDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [observation, setObservation] = useState('');
  const [saving, setSaving] = useState(false);

  const canReview = puede('certify_companies');

  const loadDetail = useCallback(async (id: string) => {
    setDetail(null);
    setDetailError(null);
    if (!id) return;
    try {
      setDetail(await adminVerificationRepo.getStaff(id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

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
        <CampoBusqueda valor={q} onCambiar={(v) => url.set({ q: v })} placeholder="Nombre del personal o empresa…" etiqueta="Buscar verificaciones" />
      </div>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
      </div>

      <div>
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
                  onClick={() => (v.kind === 'empresa' ? navigate(`/admin/empresas?id=${v.companyId}`) : url.abrir(v.id))}
                  title={v.kind === 'empresa' ? 'Se resuelve en el detalle de la empresa' : undefined}
                  style={{
                    cursor: 'pointer',
                    borderColor: selectedId === v.id ? 'var(--wine)' : undefined,
                    background: selectedId === v.id ? '#fdf6f2' : '#fff',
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

        <PanelDetalle abierto={Boolean(selectedId)} onCerrar={url.cerrar} titulo={detail?.staff.name ?? 'Verificación'} descripcion="Verificación de personal">
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar el expediente.')} onRetry={() => loadDetail(selectedId)} />
          ) : !detail || detail.id !== selectedId ? (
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

              <EspacioAcciones>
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
              </EspacioAcciones>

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

              <HistorialBitacora entidad="verificacion_personal" idEntidad={detail.id} />
            </div>
          )}
        </PanelDetalle>
      </div>
    </div>
  );
};

export default AdminVerificationsPage;
