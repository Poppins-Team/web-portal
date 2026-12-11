import React, { useCallback, useEffect, useState } from 'react';
import { adminCompanyRepo, adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminCompanyDetail, CertificationStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { CampoBusqueda, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { ReservasEnConflicto } from '../components/ReservasEnConflicto';
import { reservasDelConflicto, type ReservaAsignada } from '@/features/staff/conflictos';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useNavigate } from 'react-router-dom';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { formatDateShort, formatDateTime } from '@/utils/format';
import { fechaSD } from '@/utils/dates';
import { BotonNuevo } from '../gestion/BotonNuevo';
import { NuevaEmpresa } from '../empresas/NuevaEmpresa';
import { GestionEmpresa } from '../empresas/GestionEmpresa';
import { AVISO_CORREO_NO_ENVIADO } from '../hogares/comun';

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

const ORDEN = [
  { valor: 'fechaCreacion', etiqueta: 'Fecha de alta' },
  { valor: 'nombreComercial', etiqueta: 'Nombre comercial' },
  { valor: 'calificacion', etiqueta: 'Calificación' },
];

/**
 * A04 · Certificación de empresas (/admin/empresas). Estado, búsqueda (`q`: nombre, razón social,
 * RNC o correo), rango de alta, orden y página van al servidor y quedan en la URL. El detalle se abre
 * en un panel lateral (`?id=`) con sus acciones y el historial de la bitácora. Al rechazar, la empresa
 * permanece en `pendiente`.
 *
 * Y4 (BACKEND-3 G4): "+ Nueva empresa" (alta asistida, `manage_companies`) y, en el detalle, la gestión de la empresa
 * con las pantallas del portal (datos, logo, documentos, zonas, servicios, cupos y responsables), siempre con motivo.
 */
export const AdminCompaniesPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const navigate = useNavigate();
  const estado = url.get('estado') as '' | CertificationStatus;
  const q = url.get('q');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const lista = useListaServidor(
    () =>
      adminCompanyRepo.list({
        estado: estado || undefined,
        q,
        desde,
        hasta,
        orden: (orden || undefined) as 'fechaCreacion' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${estado}|${q}|${desde}|${hasta}|${orden}|${direccion}|${url.pagina}`
  );

  const selectedId = url.abierto;
  const [detail, setDetail] = useState<AdminCompanyDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [note, setNote] = useState('');
  const [commissionInput, setCommissionInput] = useState('');
  const [saving, setSaving] = useState(false);
  /** DEC-04: reservas activas que devolvió el 409 al suspender; abre el diálogo para elegir la política. */
  const [activas, setActivas] = useState<ReservaAsignada[] | null>(null);
  const [politica, setPolitica] = useState<'' | 'mantener' | 'cancelar'>('');
  const [errorPolitica, setErrorPolitica] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  /** Empresa recién creada cuyo correo al responsable no salió (`correoEnviado: false`). */
  const [sinCorreo, setSinCorreo] = useState<string | null>(null);

  const canCertify = puede('certify_companies');
  const canEditCommission = puede('finance_operations');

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
      const reservas = action === 'suspend' ? reservasDelConflicto(err, 'company_has_active_bookings') : null;
      if (reservas) {
        setPolitica('');
        setErrorPolitica(null);
        setActivas(reservas);
      } else {
        showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  /** Segunda vuelta de la suspensión, con la política que eligió el administrador. */
  const suspenderConPolitica = async () => {
    if (!detail) return;
    if (!politica) {
      setErrorPolitica('Elige qué pasa con las reservas activas.');
      return;
    }
    setSaving(true);
    try {
      await adminCompanyRepo.suspend(detail.id, note, politica);
      showToast(
        politica === 'cancelar'
          ? `${detail.name} suspendida. Sus reservas confirmadas se cancelaron y se reembolsan.`
          : `${detail.name} suspendida. Sus reservas activas se mantienen.`,
        'warning'
      );
      setActivas(null);
      setNote('');
      await Promise.all([lista.recargar(), loadDetail(detail.id)]);
    } catch (err) {
      setErrorPolitica(getErrorMessage(err, 'No se pudo suspender la empresa.'));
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
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <CampoBusqueda valor={q} onCambiar={(v) => url.set({ q: v })} placeholder="Nombre, razón social, RNC o correo…" etiqueta="Buscar empresas" />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
      </div>

      <div>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Empresas {lista.data ? `(${lista.data.total})` : ''}</div>
            <BotonNuevo capacidad="manage_companies" etiqueta="Nueva empresa" onClick={() => setCreando(true)} />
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
                  onClick={() => url.abrir(c.id)}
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

        <PanelDetalle abierto={Boolean(selectedId)} onCerrar={url.cerrar} titulo={detail?.name ?? 'Empresa'} descripcion="Detalle de la empresa">
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar la empresa.')} onRetry={() => loadDetail(selectedId)} />
          ) : !detail || detail.id !== selectedId ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {sinCorreo === detail.id && (
                <p role="alert" style={{ margin: 0, padding: '8px 10px', borderRadius: 8, background: '#fff4e5', color: '#8a4b00', fontSize: 12.5 }}>
                  {AVISO_CORREO_NO_ENVIADO}
                </p>
              )}
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{detail.legalName}</div>
                  <div className="proto-muted">RNC {detail.rnc}</div>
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

              <button className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(`/admin/reservas?idEmpresa=${detail.id}`)}>
                Ver reservas de esta empresa →
              </button>

              <EspacioAcciones>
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
                <div>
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
              </EspacioAcciones>

              <GestionEmpresa key={detail.id} idEmpresa={detail.id} />

              <HistorialBitacora entidad="empresa" idEntidad={detail.id} />
            </div>
          )}
        </PanelDetalle>
      </div>

      <PanelDetalle
        abierto={creando}
        onCerrar={() => setCreando(false)}
        titulo="Nueva empresa"
        descripcion="La empresa nace pendiente. El responsable principal no lleva contraseña: le llega un correo para fijarla."
      >
        {creando && (
          <NuevaEmpresa
            onCreada={(empresa, correoEnviado) => {
              setCreando(false);
              setSinCorreo(correoEnviado ? null : empresa.idEmpresa);
              showToast(`Creamos la empresa ${empresa.nombre}.`, 'success');
              void lista.recargar();
              url.abrir(empresa.idEmpresa);
            }}
            onCancelar={() => setCreando(false)}
          />
        )}
      </PanelDetalle>

      <ConfirmDialog
        isOpen={activas !== null}
        title="La empresa tiene reservas activas"
        description="Para suspenderla, decide qué pasa con las reservas que ya tiene. La suspensión no se aplicó todavía."
        confirmLabel="Suspender empresa"
        cancelLabel="Volver"
        variant="danger"
        isLoading={saving}
        onConfirm={() => void suspenderConPolitica()}
        onCancel={() => setActivas(null)}
      >
        {activas && (
          <ReservasEnConflicto
            reservas={activas}
            titulo={activas.length === 1 ? 'Tiene 1 reserva activa:' : `Tiene ${activas.length} reservas activas:`}
          />
        )}
        <fieldset style={{ border: 'none', padding: 0, margin: '10px 0 0', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
          <legend style={{ fontWeight: 600, marginBottom: 4 }}>¿Qué pasa con estas reservas?</legend>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <input type="radio" name="politicaReservas" value="mantener" checked={politica === 'mantener'} onChange={() => setPolitica('mantener')} />
            <span>
              <b>Mantener</b>: la empresa atiende las reservas ya hechas, pero no recibe nuevas.
            </span>
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <input type="radio" name="politicaReservas" value="cancelar" checked={politica === 'cancelar'} onChange={() => setPolitica('cancelar')} />
            <span>
              <b>Cancelarlas y reembolsar</b>: se cancelan las confirmadas y el hogar recibe su reembolso.
            </span>
          </label>
        </fieldset>
        {errorPolitica && (
          <div role="alert" style={{ marginTop: 8, color: '#a8071a', fontSize: 12.5 }}>
            {errorPolitica}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminCompaniesPage;
