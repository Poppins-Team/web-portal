import React, { useCallback, useEffect, useState } from 'react';
import { AVISO_PRECIO_RESERVAS, esCancelado, MAX_DESCRIPCION_OFERTA } from '@/repositories';
import type { CatalogService } from '@/types';
import { formatCurrencyRD } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { useUIStore } from '@/store/uiStore';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';
import { errorMotivo } from '@/features/admin/gestion/motivo';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AdicionalesEmpresa } from './AdicionalesEmpresa';
import { SolicitarCategoria } from './SolicitarCategoria';

const campo: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: '12.5px',
};
const etiqueta: React.CSSProperties = { fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' };

function EstadoOferta({ s }: { s: CatalogService }) {
  if (s.retired) return <span className="proto-badge b-gray">Retirada del catálogo</span>;
  if (!s.offered) return <span className="proto-badge b-gray">No ofrecido</span>;
  if (s.paused) return <span className="proto-badge b-warn">Pausado</span>;
  return <span className="proto-badge b-ok">Ofrecido</span>;
}

/**
 * Servicios de la empresa: las categorías del catálogo con su estado en la empresa (ofrecida, pausada
 * o no ofrecida), con precio, duración y una descripción propia de la oferta. La empresa fija su precio
 * y su duración; el catálogo no muestra valores de referencia (DEC-17).
 *
 * Una categoría retirada del catálogo que la empresa todavía ofrece sale al final como "Retirada del
 * catálogo": no se puede editar ni volver a ofrecer, solo dejar de ofrecer. Debajo van los servicios
 * adicionales y el botón para pedir una categoría nueva (ticket `solicitud_categoria`).
 *
 * Y4: la misma pantalla sirve al backoffice (`/admin/empresas/{id}/servicios`): el formulario lleva el motivo y avisa
 * que el precio nuevo no toca las reservas que ya existen; pedir una categoría es solo del portal.
 */
export const ServicesCatalogView: React.FC = () => {
  const { addToast } = useUIStore();
  const { catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const soloLectura = useSoloLecturaEmpresa();
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [editing, setEditing] = useState<CatalogService | null>(null);
  const [price, setPrice] = useState('');
  const [minutes, setMinutes] = useState('');
  const [ownDescription, setOwnDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<CatalogService | null>(null);
  const [removing, setRemoving] = useState(false);
  const [pausing, setPausing] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setServices(await catalogRepository.list());
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el catálogo.'));
    } finally {
      setLoading(false);
    }
  }, [catalogRepository]);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  const openForm = (service: CatalogService) => {
    setEditing(service);
    setPrice(service.price === null ? '' : String(service.price));
    setMinutes(service.durationMinutes === null ? '' : String(service.durationMinutes));
    setOwnDescription(service.ownDescription ?? '');
    setFormError(null);
    setMotivo('');
    setErrorDelMotivo(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editing) return;
    const priceValue = Number(price);
    const minutesValue = Number(minutes);
    if (!Number.isFinite(priceValue) || priceValue < 0 || price.trim() === '') {
      setFormError('Escribe un precio válido en RD$.');
      return;
    }
    if (!Number.isInteger(minutesValue) || minutesValue < 15) {
      setFormError('La duración debe ser de 15 minutos o más.');
      return;
    }
    if (ownDescription.trim().length > MAX_DESCRIPCION_OFERTA) {
      setFormError(`La descripción admite hasta ${MAX_DESCRIPCION_OFERTA} caracteres.`);
      return;
    }
    if (enBackoffice) {
      const problema = errorMotivo(motivo);
      setErrorDelMotivo(problema);
      if (problema) return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await catalogRepository.save(
        editing.id,
        {
          price: priceValue,
          durationMinutes: minutesValue,
          ownDescription: ownDescription.trim() || null,
        },
        enBackoffice ? motivo.trim() : undefined
      );
      addToast({
        title: editing.offered ? 'Servicio actualizado' : 'Servicio ofrecido',
        description: `"${editing.name}" quedó en ${enBackoffice ? 'el catálogo de la empresa' : 'tu catálogo'}. Las reservas existentes conservan su precio.`,
        type: 'success',
      });
      setEditing(null);
      await fetchServices();
    } catch (err) {
      setFormError(getErrorMessage(err, 'No se pudo guardar el servicio.'));
    } finally {
      setSaving(false);
    }
  };

  const togglePause = async (s: CatalogService) => {
    setPausing(s.id);
    try {
      await catalogRepository.save(s.id, { paused: !s.paused });
      addToast({
        title: s.paused ? 'Servicio reanudado' : 'Servicio pausado',
        description: s.paused
          ? `Los hogares vuelven a ver "${s.name}".`
          : `"${s.name}" no recibe reservas nuevas hasta que lo reanudes. Las reservas existentes siguen igual.`,
        type: 'success',
      });
      await fetchServices();
    } catch (err) {
      if (esCancelado(err)) return;
      addToast({ title: 'No se pudo cambiar la pausa', description: getErrorMessage(err), type: 'error' });
    } finally {
      setPausing(null);
    }
  };

  const handleRemove = async (servicio: CatalogService | null = toRemove) => {
    if (!servicio) return;
    setRemoving(true);
    try {
      await catalogRepository.stopOffering(servicio.id, servicio.name);
      addToast({ title: 'Servicio retirado', description: `Ya no se ofrece "${servicio.name}".`, type: 'success' });
      setToRemove(null);
      await fetchServices();
    } catch (err) {
      if (esCancelado(err)) return;
      // 409 de la API (p. ej. reservas activas): se muestra su mensaje.
      addToast({ title: 'No se pudo retirar el servicio', description: getErrorMessage(err), type: 'error' });
      setToRemove(null);
    } finally {
      setRemoving(false);
    }
  };

  if (loading && services.length === 0) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={fetchServices} />;

  return (
    <div className="proto-pane">
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="proto-muted" style={{ fontSize: '12px' }}>
          Elige qué servicios del catálogo de Poppins ofreces y a qué precio. Tú fijas el precio y la duración.
        </span>
        {!soloLectura && !enBackoffice && (
          <button className="tbtn" onClick={() => setRequesting(true)}>
            Solicitar una categoría
          </button>
        )}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Descripción</th>
              <th>Estado</th>
              <th>Duración</th>
              <th>Precio base</th>
              <th>Pausado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 && (
              <tr>
                <td colSpan={7} className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                  El catálogo todavía no tiene servicios.
                </td>
              </tr>
            )}
            {services.map((s) => (
              <tr key={s.id}>
                <td>
                  <b style={{ color: 'var(--wine)', fontSize: '13px' }}>{s.name}</b>
                </td>
                <td>
                  <span className="proto-muted" style={{ fontSize: '12px', display: 'block', maxWidth: '340px' }}>
                    {s.ownDescription ?? s.description ?? '—'}
                  </span>
                  {s.ownDescription && (
                    <span className="proto-muted" style={{ fontSize: 10.5 }}>
                      Tu descripción
                    </span>
                  )}
                </td>
                <td>
                  <EstadoOferta s={s} />
                </td>
                <td>{s.durationMinutes === null ? '—' : `${s.durationMinutes} min`}</td>
                <td>
                  {s.price === null ? (
                    '—'
                  ) : (
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace', fontSize: '13.5px' }}>
                      {formatCurrencyRD(s.price)}
                    </b>
                  )}
                </td>
                <td>
                  {s.offered && !s.retired ? (
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label={`Pausado: ${s.name}`}
                      checked={s.paused}
                      disabled={soloLectura || pausing === s.id}
                      onChange={() => void togglePause(s)}
                    />
                  ) : (
                    '—'
                  )}
                </td>
                <td style={{ display: 'flex', gap: 6 }}>
                  {!soloLectura && !s.retired && (
                    <button className={`tbtn ${s.offered ? '' : 'pri'}`} onClick={() => openForm(s)}>
                      {s.offered ? 'Editar' : 'Ofrecer'}
                    </button>
                  )}
                  {!soloLectura && s.offered && (
                    <button className="tbtn dg" onClick={() => (enBackoffice ? void handleRemove(s) : setToRemove(s))}>
                      Dejar de ofrecer
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AdicionalesEmpresa soloLectura={soloLectura} />

      <Drawer
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.offered ? `Editar: ${editing.name}` : `Ofrecer: ${editing?.name ?? ''}`}
        description={AVISO_PRECIO_RESERVAS}
        footer={
          <>
            <button className="tbtn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {formError && (
            <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, border: '1px solid #f2c9c9', fontSize: 12 }}>
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="srv-price" style={etiqueta}>
              Precio base (RD$, sin ITBIS)
            </label>
            <input id="srv-price" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required style={campo} />
          </div>
          <div>
            <label htmlFor="srv-min" style={etiqueta}>
              Duración (minutos, mínimo 15)
            </label>
            <input id="srv-min" type="number" min={15} step={5} value={minutes} onChange={(e) => setMinutes(e.target.value)} required style={campo} />
          </div>
          <div>
            <label htmlFor="srv-desc" style={etiqueta}>
              Tu descripción del servicio (opcional)
            </label>
            <textarea
              id="srv-desc"
              rows={4}
              value={ownDescription}
              onChange={(e) => setOwnDescription(e.target.value)}
              maxLength={MAX_DESCRIPCION_OFERTA}
              placeholder={editing?.description ?? 'Qué incluye tu servicio'}
              style={campo}
            />
            <span className="proto-muted" style={{ fontSize: 11 }}>
              Los hogares la ven en tu ficha. Si la dejas vacía, se muestra la del catálogo. {ownDescription.trim().length}/{MAX_DESCRIPCION_OFERTA}
            </span>
          </div>
          {editing?.offered && (
            <p className="proto-muted" role="note" style={{ fontSize: 12, margin: 0 }}>
              {AVISO_PRECIO_RESERVAS}
            </p>
          )}
          {enBackoffice && <CampoMotivo id="srv-motivo" valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />}
        </form>
      </Drawer>

      <ConfirmDialog
        isOpen={toRemove !== null}
        onCancel={() => setToRemove(null)}
        onConfirm={() => void handleRemove()}
        title="¿Dejar de ofrecer este servicio?"
        description={
          toRemove?.retired
            ? `"${toRemove.name}" ya no está en el catálogo de Poppins: si dejas de ofrecerlo, no podrás volver a agregarlo. Si tiene reservas pendientes, la API no lo permitirá.`
            : `"${toRemove?.name ?? ''}" dejará de aparecer para los hogares. Si tiene reservas pendientes, la API no lo permitirá.`
        }
        confirmLabel="Sí, dejar de ofrecer"
        cancelLabel="Volver"
        variant="danger"
        isLoading={removing}
      />

      <SolicitarCategoria isOpen={requesting} onClose={() => setRequesting(false)} />
    </div>
  );
};

export default ServicesCatalogView;
