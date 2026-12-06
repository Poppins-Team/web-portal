import React, { useCallback, useEffect, useState } from 'react';
import { adminCatalogRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { CatalogAddon, CatalogCategory } from '../types';
import { estiloCampo, mensajeError } from '../components/Lista';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatCurrencyRD } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

type CatalogTab = 'categorias' | 'adicionales';

/**
 * A07 · Catálogo general (/admin/servicios). Categorías (`/admin/categorias`: nombre, descripción,
 * precio y duración de referencia) y servicios adicionales (`/admin/servicios-adicionales`: solo
 * nombre). Las empresas ponen su propio precio sobre estas categorías.
 */
export const AdminCatalogPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [tab, setTab] = useState<CatalogTab>('categorias');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [addons, setAddons] = useState<CatalogAddon[]>([]);

  const [editingCat, setEditingCat] = useState<CatalogCategory | null>(null);
  const [catNombre, setCatNombre] = useState('');
  const [catCodigo, setCatCodigo] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catPrecio, setCatPrecio] = useState('');
  const [catMinutos, setCatMinutos] = useState('');

  const [editingAdd, setEditingAdd] = useState<CatalogAddon | null>(null);
  const [addNombre, setAddNombre] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage = actor ? hasPermission(actor.role, 'catalog:manage') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const [cats, adds] = await Promise.all([adminCatalogRepo.listCategories(), adminCatalogRepo.listAddons()]);
      setCategories(cats);
      setAddons(adds);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resetCat = () => {
    setEditingCat(null);
    setCatNombre('');
    setCatCodigo('');
    setCatDesc('');
    setCatPrecio('');
    setCatMinutos('');
  };

  const editCat = (c: CatalogCategory) => {
    setEditingCat(c);
    setCatNombre(c.name);
    setCatDesc(c.description ?? '');
    setCatPrecio(c.referencePriceRD === null ? '' : String(c.referencePriceRD));
    setCatMinutos(c.referenceMinutes === null ? '' : String(c.referenceMinutes));
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNombre.trim()) return;
    const input = {
      name: catNombre,
      code: catCodigo,
      description: catDesc.trim() || null,
      referencePriceRD: catPrecio.trim() === '' ? null : Number(catPrecio),
      referenceMinutes: catMinutos.trim() === '' ? null : Number(catMinutos),
    };
    if (input.referencePriceRD !== null && (!Number.isFinite(input.referencePriceRD) || input.referencePriceRD < 0)) {
      showToast('El precio de referencia no es válido.', 'warning');
      return;
    }
    if (input.referenceMinutes !== null && (!Number.isInteger(input.referenceMinutes) || input.referenceMinutes < 1)) {
      showToast('La duración de referencia debe ser un número entero de minutos (mínimo 1).', 'warning');
      return;
    }
    setSaving(true);
    try {
      if (editingCat) await adminCatalogRepo.updateCategory(editingCat.id, input);
      else await adminCatalogRepo.createCategory(input);
      showToast(editingCat ? 'Categoría actualizada.' : 'Categoría creada.', 'success');
      resetCat();
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar la categoría.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: CatalogCategory) => {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?`)) return;
    try {
      await adminCatalogRepo.deleteCategory(cat.id);
      showToast('Categoría eliminada.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo eliminar la categoría.'), 'error');
    }
  };

  const handleSaveAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addNombre.trim()) return;
    setSaving(true);
    try {
      if (editingAdd) await adminCatalogRepo.updateAddon(editingAdd.id, addNombre);
      else await adminCatalogRepo.createAddon(addNombre);
      showToast(editingAdd ? 'Servicio adicional actualizado.' : 'Servicio adicional creado.', 'success');
      setEditingAdd(null);
      setAddNombre('');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar el servicio adicional.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddon = async (addon: CatalogAddon) => {
    if (!window.confirm(`¿Eliminar "${addon.name}"?`)) return;
    try {
      await adminCatalogRepo.deleteAddon(addon.id);
      showToast('Servicio adicional eliminado.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo eliminar el servicio adicional.'), 'error');
    }
  };

  if (loading && categories.length === 0 && addons.length === 0) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={mensajeError(error, 'No se pudo cargar el catálogo general.')} onRetry={load} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${tab === 'categorias' ? 'on' : ''}`} onClick={() => setTab('categorias')} role="button" tabIndex={0}>
          Categorías ({categories.length})
        </div>
        <div className={`fchip ${tab === 'adicionales' ? 'on' : ''}`} onClick={() => setTab('adicionales')} role="button" tabIndex={0}>
          Servicios adicionales ({addons.length})
        </div>
      </div>

      {tab === 'categorias' && (
        <div className="proto-grid2">
          <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
            {categories.length === 0 ? (
              <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                Aún no hay categorías en el catálogo.
              </p>
            ) : (
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th>Precio de referencia</th>
                    <th>Duración de referencia</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <b>{c.name}</b>
                        <div className="proto-muted" style={{ fontSize: 11 }}>
                          {c.description}
                        </div>
                      </td>
                      <td>{formatCurrencyRD(c.referencePriceRD)}</td>
                      <td>{c.referenceMinutes === null ? '—' : `${c.referenceMinutes} min`}</td>
                      <td>
                        {canManage && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="tbtn" onClick={() => editCat(c)}>
                              Editar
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
            )}
          </div>

          {canManage && (
            <div className="proto-card" style={{ alignSelf: 'start' }}>
              <div className="cardhead">
                <div className="t">{editingCat ? `Editar "${editingCat.name}"` : 'Nueva categoría'}</div>
              </div>
              <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input type="text" placeholder="Nombre visible" value={catNombre} onChange={(e) => setCatNombre(e.target.value)} required style={estiloCampo} />
                {!editingCat && (
                  <input
                    type="text"
                    placeholder="Código (ej. limpieza_profunda); no se puede cambiar después"
                    value={catCodigo}
                    onChange={(e) => setCatCodigo(e.target.value)}
                    required
                    pattern="[a-z0-9_]{2,40}"
                    title="De 2 a 40 caracteres: minúsculas, números o guion bajo"
                    style={estiloCampo}
                  />
                )}
                <textarea rows={2} placeholder="Descripción" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} style={estiloCampo} />
                <input
                  type="number"
                  min={0}
                  step={50}
                  placeholder="Precio de referencia en RD$ (opcional)"
                  value={catPrecio}
                  onChange={(e) => setCatPrecio(e.target.value)}
                  style={estiloCampo}
                />
                <input
                  type="number"
                  min={1}
                  step={15}
                  placeholder="Duración de referencia en minutos (opcional)"
                  value={catMinutos}
                  onChange={(e) => setCatMinutos(e.target.value)}
                  style={estiloCampo}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="tbtn pri" disabled={saving}>
                    {saving ? 'Guardando…' : editingCat ? 'Guardar cambios' : 'Crear categoría'}
                  </button>
                  {editingCat && (
                    <button type="button" className="tbtn" onClick={resetCat}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'adicionales' && (
        <div className="proto-grid2">
          <div className="proto-card" style={{ padding: '8px 10px' }}>
            {addons.length === 0 ? (
              <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                Aún no hay servicios adicionales.
              </p>
            ) : (
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Servicio adicional</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {addons.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <b>{a.name}</b>
                      </td>
                      <td>
                        {canManage && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="tbtn"
                              onClick={() => {
                                setEditingAdd(a);
                                setAddNombre(a.name);
                              }}
                            >
                              Renombrar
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
            )}
          </div>

          {canManage && (
            <div className="proto-card" style={{ alignSelf: 'start' }}>
              <div className="cardhead">
                <div className="t">{editingAdd ? `Renombrar "${editingAdd.name}"` : 'Nuevo servicio adicional'}</div>
              </div>
              <form onSubmit={handleSaveAddon} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input type="text" placeholder="Nombre" value={addNombre} onChange={(e) => setAddNombre(e.target.value)} required style={estiloCampo} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="tbtn pri" disabled={saving}>
                    {saving ? 'Guardando…' : editingAdd ? 'Guardar nombre' : 'Crear servicio adicional'}
                  </button>
                  {editingAdd && (
                    <button
                      type="button"
                      className="tbtn"
                      onClick={() => {
                        setEditingAdd(null);
                        setAddNombre('');
                      }}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminCatalogPage;
