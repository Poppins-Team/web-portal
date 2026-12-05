import React, { useEffect, useState } from 'react';
import { adminCatalogRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { CatalogAddon, CatalogCategory } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatCurrencyRD } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

type CatalogTab = 'categorias' | 'adicionales';

/**
 * A07 · Catálogo general (/admin/servicios)
 * CRUD de categorías (/admin/categorias) y servicios adicionales (/admin/servicios-adicionales).
 */
export const AdminCatalogPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [tab, setTab] = useState<CatalogTab>('categorias');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [addons, setAddons] = useState<CatalogAddon[]>([]);

  const [catCodigo, setCatCodigo] = useState('');
  const [catNombre, setCatNombre] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [addNombre, setAddNombre] = useState('');
  const [addDesc, setAddDesc] = useState('');
  const [addPrice, setAddPrice] = useState('350');
  const [saving, setSaving] = useState(false);

  const canManage = actor ? hasPermission(actor.role, 'catalog:manage') : false;

  const load = async () => {
    setLoading(true);
    try {
      const [cats, adds] = await Promise.all([
        adminCatalogRepo.listCategories(),
        adminCatalogRepo.listAddons(),
      ]);
      setCategories(cats);
      setAddons(adds);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cargar el catálogo general.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !catCodigo.trim() || !catNombre.trim()) return;
    setSaving(true);
    try {
      await adminCatalogRepo.createCategory(actor, {
        codigo: catCodigo.trim().toLowerCase(),
        nombre: catNombre.trim(),
        descripcion: catDesc.trim(),
        activa: true,
      });
      setCatCodigo('');
      setCatNombre('');
      setCatDesc('');
      showToast('Categoría creada.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategory = async (cat: CatalogCategory) => {
    if (!actor) return;
    try {
      await adminCatalogRepo.updateCategory(actor, cat.id, { activa: !cat.activa });
      showToast(`Categoría "${cat.nombre}" ${cat.activa ? 'desactivada' : 'activada'}.`, 'info');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteCategory = async (cat: CatalogCategory) => {
    if (!actor || !window.confirm(`¿Eliminar la categoría "${cat.nombre}"?`)) return;
    try {
      await adminCatalogRepo.deleteCategory(actor, cat.id);
      showToast('Categoría eliminada.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !addNombre.trim()) return;
    setSaving(true);
    try {
      await adminCatalogRepo.createAddon(actor, {
        nombre: addNombre.trim(),
        descripcion: addDesc.trim(),
        precioSugeridoRD: Number(addPrice) || 0,
        activo: true,
      });
      setAddNombre('');
      setAddDesc('');
      setAddPrice('350');
      showToast('Servicio adicional creado.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAddon = async (addon: CatalogAddon) => {
    if (!actor) return;
    try {
      await adminCatalogRepo.updateAddon(actor, addon.id, { activo: !addon.activo });
      showToast(`Servicio adicional "${addon.nombre}" actualizado.`, 'info');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteAddon = async (addon: CatalogAddon) => {
    if (!actor || !window.confirm(`¿Eliminar "${addon.nombre}"?`)) return;
    try {
      await adminCatalogRepo.deleteAddon(actor, addon.id);
      showToast('Servicio adicional eliminado.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${tab === 'categorias' ? 'on' : ''}`}
          onClick={() => setTab('categorias')}
          role="button"
          tabIndex={0}
        >
          Categorías ({categories.length})
        </div>
        <div
          className={`fchip ${tab === 'adicionales' ? 'on' : ''}`}
          onClick={() => setTab('adicionales')}
          role="button"
          tabIndex={0}
        >
          Servicios adicionales ({addons.length})
        </div>
      </div>

      {tab === 'categorias' && (
        <div className="proto-grid2">
          <div className="proto-card" style={{ padding: '8px 10px' }}>
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontFamily: 'monospace' }}>{c.codigo}</td>
                    <td>
                      <b>{c.nombre}</b>
                      <div className="proto-muted" style={{ fontSize: 11 }}>{c.descripcion}</div>
                    </td>
                    <td>
                      <span className={`proto-badge ${c.activa ? 'b-ok' : 'b-gray'}`}>
                        {c.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td>
                      {canManage && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="tbtn" onClick={() => handleToggleCategory(c)}>
                            {c.activa ? 'Desactivar' : 'Activar'}
                          </button>
                          <button className="tbtn dg" onClick={() => handleDeleteCategory(c)}>
                            Eliminar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canManage && (
            <div className="proto-card" style={{ alignSelf: 'start' }}>
              <div className="cardhead">
                <div className="t">Nueva categoría</div>
              </div>
              <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="text"
                  placeholder="Código (ej. express, profunda, mudanza)"
                  value={catCodigo}
                  onChange={(e) => setCatCodigo(e.target.value)}
                  required
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <input
                  type="text"
                  placeholder="Nombre visible"
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  required
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <textarea
                  rows={2}
                  placeholder="Descripción"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <button type="submit" className="tbtn pri" disabled={saving}>
                  {saving ? 'Guardando…' : 'Crear categoría'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'adicionales' && (
        <div className="proto-grid2">
          <div className="proto-card" style={{ padding: '8px 10px' }}>
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Servicio adicional</th>
                  <th>Precio sugerido</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {addons.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <b>{a.nombre}</b>
                      <div className="proto-muted" style={{ fontSize: 11 }}>{a.descripcion}</div>
                    </td>
                    <td>{formatCurrencyRD(a.precioSugeridoRD)}</td>
                    <td>
                      <span className={`proto-badge ${a.activo ? 'b-ok' : 'b-gray'}`}>
                        {a.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      {canManage && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="tbtn" onClick={() => handleToggleAddon(a)}>
                            {a.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button className="tbtn dg" onClick={() => handleDeleteAddon(a)}>
                            Eliminar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canManage && (
            <div className="proto-card" style={{ alignSelf: 'start' }}>
              <div className="cardhead">
                <div className="t">Nuevo servicio adicional</div>
              </div>
              <form onSubmit={handleCreateAddon} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="text"
                  placeholder="Nombre (ej. Limpieza de horno)"
                  value={addNombre}
                  onChange={(e) => setAddNombre(e.target.value)}
                  required
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <textarea
                  rows={2}
                  placeholder="Descripción"
                  value={addDesc}
                  onChange={(e) => setAddDesc(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <input
                  type="number"
                  min={0}
                  step={50}
                  placeholder="Precio sugerido RD$"
                  value={addPrice}
                  onChange={(e) => setAddPrice(e.target.value)}
                  required
                  style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
                />
                <button type="submit" className="tbtn pri" disabled={saving}>
                  {saving ? 'Guardando…' : 'Crear servicio adicional'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminCatalogPage;
