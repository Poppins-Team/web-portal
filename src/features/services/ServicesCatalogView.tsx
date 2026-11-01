import React, { useEffect, useState } from 'react';
import { catalogRepository } from '@/repositories';
import { ServiceItem } from '@/types';
import { formatCurrencyRD } from '@/utils/format';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';

export const ServicesCatalogView: React.FC = () => {
  const { addToast } = useUIStore();
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationHours, setDurationHours] = useState(2);
  const [price, setPrice] = useState(1500);
  const [category, setCategory] = useState<ServiceItem['category']>('profunda');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const data = await catalogRepository.list();
      setServices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleOpenCreate = () => {
    setEditingService(null);
    setName('');
    setDescription('');
    setDurationHours(2);
    setPrice(1500);
    setCategory('profunda');
    setActive(true);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (srv: ServiceItem) => {
    setEditingService(srv);
    setName(srv.name);
    setDescription(srv.description);
    setDurationHours(srv.durationHours);
    setPrice(srv.price);
    setCategory(srv.category);
    setActive(srv.active);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      if (editingService) {
        await catalogRepository.update(editingService.id, {
          name,
          description,
          durationHours: Number(durationHours),
          price: Number(price),
          category,
          active,
        });
        addToast({
          title: 'Servicio actualizado',
          description: `El servicio "${name}" ha sido actualizado. Las reservas existentes conservan su precio original.`,
          type: 'success',
        });
      } else {
        await catalogRepository.create({
          name,
          description,
          durationHours: Number(durationHours),
          price: Number(price),
          category,
          active,
        });
        addToast({
          title: 'Servicio registrado',
          description: `Se ha registrado el nuevo servicio "${name}" en el catálogo.`,
          type: 'success',
        });
      }
      setDrawerOpen(false);
      await fetchServices();
    } finally {
      setSaving(false);
    }
  };

  if (loading && services.length === 0) {
    return <LoadingSkeleton rows={5} />;
  }

  return (
    <div className="proto-pane">
      {/* Barra superior del catálogo */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <span className="proto-muted" style={{ fontSize: '12px' }}>
            Tarifas oficiales, tiempos estimados y estado de activación en el marketplace
          </span>
        </div>
        <button className="tbtn pri" onClick={handleOpenCreate}>
          + Agregar servicio
        </button>
      </div>

      {/* Tabla estilo Prototipo (W06) */}
      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Descripción</th>
              <th>Duración</th>
              <th>Precio</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id}>
                <td>
                  <b style={{ color: 'var(--wine)', fontSize: '13px' }}>{s.name}</b>
                </td>
                <td>
                  <span className="proto-muted" style={{ fontSize: '12px', display: 'block', maxWidth: '380px' }}>
                    {s.description}
                  </span>
                </td>
                <td>{s.durationHours} horas</td>
                <td>
                  <b style={{ color: 'var(--red)', fontFamily: 'monospace', fontSize: '13.5px' }}>
                    {formatCurrencyRD(s.price)}
                  </b>
                </td>
                <td>
                  {s.active ? (
                    <span className="proto-badge b-ok">Activo</span>
                  ) : (
                    <span className="proto-badge b-gray">Inactivo</span>
                  )}
                </td>
                <td>
                  <button className="tbtn" onClick={() => handleOpenEdit(s)}>
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Drawer para Crear o Editar Servicio */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingService ? `Editar: ${editingService.name}` : 'Nuevo servicio'}
        description="Regla RN-07: Las tarifas actualizadas aplicarán únicamente a futuras reservas; las órdenes históricas mantienen su precio congelado."
        footer={
          <>
            <button className="tbtn" onClick={() => setDrawerOpen(false)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Nombre del servicio
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Limpieza profunda residencial"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Descripción del servicio
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalla las actividades y áreas incluidas…"
              required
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Duración (horas)
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                required
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '12.5px',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Precio base (RD$)
              </label>
              <input
                type="number"
                min={100}
                step={50}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                required
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '12.5px',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Categoría
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ServiceItem['category'])}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            >
              <option value="profunda">Limpieza profunda</option>
              <option value="express">Limpieza express</option>
              <option value="mudanza">Mudanza</option>
              <option value="oficina">Oficinas & Locales</option>
              <option value="especial">Especial</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '4px' }}>
            <input
              type="checkbox"
              id="srv-active"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              style={{ width: '16px', height: '16px' }}
            />
            <label htmlFor="srv-active" style={{ fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}>
              Servicio activo para agendamiento por clientes
            </label>
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default ServicesCatalogView;
