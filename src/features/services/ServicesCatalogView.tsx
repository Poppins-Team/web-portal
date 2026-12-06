import React, { useEffect, useState } from 'react';
import { catalogRepository } from '@/repositories';
import type { CatalogService } from '@/types';
import { formatCurrencyRD } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { useUIStore } from '@/store/uiStore';
import { useSoloLectura } from '@/store/authStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

/**
 * Servicios de la empresa: todas las categorías del catálogo con su estado en la empresa
 * (ofrecida con precio y duración, o no ofrecida). La empresa fija su precio y su duración; el
 * catálogo no muestra valores de referencia (DEC-17). Los adicionales y la pausa llegan con la
 * ORDEN-ALAN-WEB-4.
 */
export const ServicesCatalogView: React.FC = () => {
  const { addToast } = useUIStore();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [editing, setEditing] = useState<CatalogService | null>(null);
  const [price, setPrice] = useState('');
  const [minutes, setMinutes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<CatalogService | null>(null);
  const [removing, setRemoving] = useState(false);

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError(null);
      setServices(await catalogRepository.list());
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el catálogo.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchServices();
  }, []);

  const openForm = (service: CatalogService) => {
    setEditing(service);
    setPrice(service.price === null ? '' : String(service.price));
    setMinutes(service.durationMinutes === null ? '' : String(service.durationMinutes));
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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
    setSaving(true);
    setFormError(null);
    try {
      await catalogRepository.save(editing.id, { price: priceValue, durationMinutes: minutesValue });
      addToast({
        title: editing.offered ? 'Servicio actualizado' : 'Servicio ofrecido',
        description: `"${editing.name}" quedó en tu catálogo. Las reservas existentes conservan su precio.`,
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

  const handleRemove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await catalogRepository.stopOffering(toRemove.id);
      addToast({ title: 'Servicio retirado', description: `Dejaste de ofrecer "${toRemove.name}".`, type: 'success' });
      setToRemove(null);
      await fetchServices();
    } catch (err) {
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
      <div style={{ marginBottom: '16px' }}>
        <span className="proto-muted" style={{ fontSize: '12px' }}>
          Elige qué servicios del catálogo de Poppins ofreces y a qué precio. Tú fijas el precio y la duración.
        </span>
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
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 && (
              <tr>
                <td colSpan={6} className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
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
                    {s.description ?? '—'}
                  </span>
                </td>
                <td>
                  {s.offered ? (
                    <span className="proto-badge b-ok">Ofrecido</span>
                  ) : (
                    <span className="proto-badge b-gray">No ofrecido</span>
                  )}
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
                <td style={{ display: 'flex', gap: 6 }}>
                  {!soloLectura && (
                    <button className={`tbtn ${s.offered ? '' : 'pri'}`} onClick={() => openForm(s)}>
                      {s.offered ? 'Editar' : 'Ofrecer'}
                    </button>
                  )}
                  {!soloLectura && s.offered && (
                    <button className="tbtn dg" onClick={() => setToRemove(s)}>
                      Dejar de ofrecer
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Drawer
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.offered ? `Editar: ${editing.name}` : `Ofrecer: ${editing?.name ?? ''}`}
        description="Las tarifas actualizadas aplican únicamente a futuras reservas; las órdenes existentes mantienen su precio congelado."
        footer={
          <>
            <button className="tbtn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleSave} disabled={saving}>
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
            <label htmlFor="srv-price" style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Precio base (RD$, sin ITBIS)
            </label>
            <input
              id="srv-price"
              type="number"
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--line)', font: 'inherit', fontSize: '12.5px' }}
            />
          </div>
          <div>
            <label htmlFor="srv-min" style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Duración (minutos, mínimo 15)
            </label>
            <input
              id="srv-min"
              type="number"
              min={15}
              step={5}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
              style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--line)', font: 'inherit', fontSize: '12.5px' }}
            />
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        isOpen={toRemove !== null}
        onCancel={() => setToRemove(null)}
        onConfirm={handleRemove}
        title="¿Dejar de ofrecer este servicio?"
        description={`"${toRemove?.name ?? ''}" dejará de aparecer para los hogares. Si tiene reservas pendientes, la API no lo permitirá.`}
        confirmLabel="Sí, dejar de ofrecer"
        cancelLabel="Volver"
        variant="danger"
        isLoading={removing}
      />
    </div>
  );
};

export default ServicesCatalogView;
