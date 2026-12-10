import React, { useCallback, useEffect, useState } from 'react';
import { adminCatalogRepo, type CategoryInput } from '../services';
import { usePuede } from '../capacidades';
import { useParamsUrl } from '../hooks';
import type { CatalogAddon, CatalogCategory } from '../types';
import { estiloCampo, mensajeError } from '../components/Lista';
import { FiltroSelect } from '../components/Filtros';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrencyRD } from '@/utils/format';
import { ApiError, getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { AdminSectores } from './AdminSectores';

type CatalogTab = 'categorias' | 'adicionales' | 'sectores';
type EstadoFiltro = '' | 'activa' | 'retirada';

const CODIGO_VALIDO = /^[a-z0-9_]{2,40}$/;
const ORDEN_MAXIMO = 100000;

interface Confirmacion {
  titulo: string;
  descripcion: string;
  boton: string;
  peligro: boolean;
  accion: () => Promise<void>;
}

/** Errores de la API que pertenecen a un campo del formulario de categoría. */
function errorDeCampo(err: unknown): { campo: 'nombre' | 'codigo'; mensaje: string } | null {
  if (!(err instanceof ApiError)) return null;
  if (err.codigo === 'category_name_taken') return { campo: 'nombre', mensaje: 'Ya existe una categoría con ese nombre.' };
  if (err.codigo === 'category_code_taken') return { campo: 'codigo', mensaje: 'Ya existe una categoría con ese código.' };
  return null;
}

/**
 * A07 · Catálogo general (/admin/servicios).
 *
 * Categorías (`/admin/categorias`): nombre, código (obligatorio al crear y fijo después), estado
 * Activa o Retirada, orden, descripción, y precio y duración de referencia. Retirar una categoría la
 * saca del catálogo de los hogares y de las empresas sin borrar su historia; borrarla solo se puede si
 * nadie la usó (409 `in_use`). Servicios adicionales (`/admin/servicios-adicionales`): solo nombre.
 *
 * La API devuelve todas las categorías de una vez, sin paginar y ordenadas por `orden`; el filtro por
 * estado se aplica sobre esa lista completa.
 *
 * Sectores (Y2, DEC-08): pestaña propia con `manage_sectors`; la vista queda en la URL (`?vista=sectores`).
 */
export const AdminCatalogPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as EstadoFiltro;
  const tab: CatalogTab =
    url.get('vista') === 'sectores' && puede('manage_sectors') ? 'sectores' : url.get('vista') === 'adicionales' ? 'adicionales' : 'categorias';
  // Cada pestaña tiene sus filtros: al cambiar se limpian los de la anterior.
  const setTab = (t: CatalogTab) =>
    url.set({ vista: t === 'categorias' ? undefined : t, estado: undefined, q: undefined, provincia: undefined, activo: undefined, id: undefined });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [addons, setAddons] = useState<CatalogAddon[]>([]);

  const [editingCat, setEditingCat] = useState<CatalogCategory | null>(null);
  const [catNombre, setCatNombre] = useState('');
  const [catCodigo, setCatCodigo] = useState('');
  const [catActiva, setCatActiva] = useState(true);
  const [catOrden, setCatOrden] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catPrecio, setCatPrecio] = useState('');
  const [catMinutos, setCatMinutos] = useState('');
  const [catError, setCatError] = useState<{ campo: 'nombre' | 'codigo' | null; mensaje: string } | null>(null);

  const [editingAdd, setEditingAdd] = useState<CatalogAddon | null>(null);
  const [addNombre, setAddNombre] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const canManage = puede('manage_catalog');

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
    setCatActiva(true);
    setCatOrden('');
    setCatDesc('');
    setCatPrecio('');
    setCatMinutos('');
    setCatError(null);
  };

  const editCat = (c: CatalogCategory) => {
    setEditingCat(c);
    setCatNombre(c.name);
    setCatCodigo(c.code ?? '');
    setCatActiva(c.active);
    setCatOrden(c.order === null ? '' : String(c.order));
    setCatDesc(c.description ?? '');
    setCatPrecio(c.referencePriceRD === null ? '' : String(c.referencePriceRD));
    setCatMinutos(c.referenceMinutes === null ? '' : String(c.referenceMinutes));
    setCatError(null);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNombre.trim()) return setCatError({ campo: 'nombre', mensaje: 'Escribe el nombre de la categoría.' });
    if (!editingCat && !CODIGO_VALIDO.test(catCodigo.trim())) {
      return setCatError({ campo: 'codigo', mensaje: 'El código debe tener de 2 a 40 caracteres: minúsculas, números o guion bajo.' });
    }
    const orden = catOrden.trim() === '' ? undefined : Number(catOrden);
    if (orden !== undefined && (!Number.isInteger(orden) || orden < 0 || orden > ORDEN_MAXIMO)) {
      return setCatError({ campo: null, mensaje: `El orden debe ser un número entero entre 0 y ${ORDEN_MAXIMO}.` });
    }
    const precio = catPrecio.trim() === '' ? null : Number(catPrecio);
    if (precio !== null && (!Number.isFinite(precio) || precio < 0)) {
      return setCatError({ campo: null, mensaje: 'El precio de referencia no es válido.' });
    }
    const minutos = catMinutos.trim() === '' ? null : Number(catMinutos);
    if (minutos !== null && (!Number.isInteger(minutos) || minutos < 1)) {
      return setCatError({ campo: null, mensaje: 'La duración de referencia debe ser un número entero de minutos (mínimo 1).' });
    }
    const input: CategoryInput = {
      name: catNombre,
      description: catDesc.trim() || null,
      referencePriceRD: precio,
      referenceMinutes: minutos,
      ...(orden !== undefined ? { order: orden } : {}),
    };
    setSaving(true);
    setCatError(null);
    try {
      // El código no viaja al editar: el backend no lo acepta en PATCH.
      if (editingCat) await adminCatalogRepo.updateCategory(editingCat.id, input);
      else await adminCatalogRepo.createCategory({ ...input, code: catCodigo, active: catActiva });
      showToast(editingCat ? 'Categoría actualizada.' : 'Categoría creada.', 'success');
      resetCat();
      await load();
    } catch (err) {
      const deCampo = errorDeCampo(err);
      setCatError(deCampo ?? { campo: null, mensaje: getErrorMessage(err, 'No se pudo guardar la categoría.') });
    } finally {
      setSaving(false);
    }
  };

  const pedirCambioEstado = (cat: CatalogCategory) =>
    setConfirmacion(
      cat.active
        ? {
            titulo: `¿Retirar "${cat.name}" del catálogo?`,
            descripcion:
              'Los hogares dejarán de verla y las empresas no podrán ofrecerla ni editar su oferta. Las reservas existentes conservan su nombre. Puedes reactivarla después.',
            boton: 'Sí, retirar',
            peligro: true,
            accion: async () => {
              await adminCatalogRepo.updateCategory(cat.id, { active: false });
              showToast('Categoría retirada del catálogo.', 'success');
            },
          }
        : {
            titulo: `¿Reactivar "${cat.name}"?`,
            descripcion: 'Vuelve al catálogo: los hogares la verán y las empresas podrán ofrecerla otra vez.',
            boton: 'Sí, reactivar',
            peligro: false,
            accion: async () => {
              await adminCatalogRepo.updateCategory(cat.id, { active: true });
              showToast('Categoría reactivada.', 'success');
            },
          }
    );

  const pedirBorrarCategoria = (cat: CatalogCategory) =>
    setConfirmacion({
      titulo: `¿Eliminar la categoría "${cat.name}"?`,
      descripcion:
        'Se borra para siempre. Solo se puede si ninguna empresa, reserva o personal la usó; si no, retírala del catálogo.',
      boton: 'Sí, eliminar',
      peligro: true,
      accion: async () => {
        await adminCatalogRepo.deleteCategory(cat.id);
        showToast('Categoría eliminada.', 'success');
      },
    });

  const pedirBorrarAdicional = (addon: CatalogAddon) =>
    setConfirmacion({
      titulo: `¿Eliminar "${addon.name}"?`,
      descripcion: 'Se borra para siempre. Solo se puede si ninguna empresa ni reserva lo usó.',
      boton: 'Sí, eliminar',
      peligro: true,
      accion: async () => {
        await adminCatalogRepo.deleteAddon(addon.id);
        showToast('Servicio adicional eliminado.', 'success');
      },
    });

  const confirmar = async () => {
    if (!confirmacion) return;
    setConfirmando(true);
    try {
      await confirmacion.accion();
      setConfirmacion(null);
      await load();
    } catch (err) {
      const enUso = err instanceof ApiError && err.codigo === 'in_use';
      showToast(
        enUso ? 'Está en uso y no se puede eliminar. Retírala del catálogo en su lugar.' : getErrorMessage(err, 'No se pudo completar la acción.'),
        'error'
      );
      setConfirmacion(null);
    } finally {
      setConfirmando(false);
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

  if (loading && categories.length === 0 && addons.length === 0) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={mensajeError(error, 'No se pudo cargar el catálogo general.')} onRetry={load} />;

  const visibles = categories.filter((c) => (estado === 'activa' ? c.active : estado === 'retirada' ? !c.active : true));
  const retiradas = categories.filter((c) => !c.active).length;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${tab === 'categorias' ? 'on' : ''}`} onClick={() => setTab('categorias')} role="button" tabIndex={0}>
          Categorías ({categories.length})
        </div>
        <div className={`fchip ${tab === 'adicionales' ? 'on' : ''}`} onClick={() => setTab('adicionales')} role="button" tabIndex={0}>
          Servicios adicionales ({addons.length})
        </div>
        {puede('manage_sectors') && (
          <div className={`fchip ${tab === 'sectores' ? 'on' : ''}`} onClick={() => setTab('sectores')} role="button" tabIndex={0}>
            Sectores
          </div>
        )}
      </div>

      {tab === 'sectores' && <AdminSectores />}

      {tab === 'categorias' && (
        <>
          <div className="filterbar" style={{ alignItems: 'center' }}>
            <FiltroSelect
              etiqueta="Estado"
              valor={estado}
              todos="Todas"
              opciones={[
                { valor: 'activa', etiqueta: 'Activas' },
                { valor: 'retirada', etiqueta: `Retiradas (${retiradas})` },
              ]}
              onCambiar={(v) => url.set({ estado: v })}
            />
          </div>
          <div className="proto-grid2">
            <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
              {visibles.length === 0 ? (
                <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                  {categories.length === 0 ? 'Aún no hay categorías en el catálogo.' : 'Ninguna categoría con ese estado.'}
                </p>
              ) : (
                <table className="proto-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Categoría</th>
                      <th>Estado</th>
                      <th>Precio de referencia</th>
                      <th>Duración de referencia</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((c) => (
                      <tr key={c.id}>
                        <td>{c.order ?? '—'}</td>
                        <td>
                          <b>{c.name}</b>
                          {c.code && (
                            <div style={{ fontFamily: 'monospace', fontSize: 11 }} title="Código de la categoría">
                              {c.code}
                            </div>
                          )}
                          <div className="proto-muted" style={{ fontSize: 11 }}>
                            {c.description}
                          </div>
                        </td>
                        <td>
                          {c.active ? <span className="proto-badge b-ok">Activa</span> : <span className="proto-badge b-gray">Retirada</span>}
                        </td>
                        <td>{formatCurrencyRD(c.referencePriceRD)}</td>
                        <td>{c.referenceMinutes === null ? '—' : `${c.referenceMinutes} min`}</td>
                        <td>
                          {canManage && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button className="tbtn" onClick={() => editCat(c)} aria-label={`Editar: ${c.name}`}>
                                Editar
                              </button>
                              <button className="tbtn" onClick={() => pedirCambioEstado(c)} aria-label={`${c.active ? 'Retirar' : 'Reactivar'}: ${c.name}`}>
                                {c.active ? 'Retirar' : 'Reactivar'}
                              </button>
                              <button className="tbtn dg" onClick={() => pedirBorrarCategoria(c)} aria-label={`Eliminar: ${c.name}`}>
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
                <form onSubmit={handleSaveCategory} aria-label="Categoría" noValidate style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {catError && (
                    <div role="alert" style={{ padding: '8px 10px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, fontSize: 12 }}>
                      {catError.mensaje}
                    </div>
                  )}
                  <input
                    type="text"
                    aria-label="Nombre visible"
                    placeholder="Nombre visible"
                    value={catNombre}
                    onChange={(e) => setCatNombre(e.target.value)}
                    aria-invalid={catError?.campo === 'nombre'}
                    style={estiloCampo}
                  />
                  {editingCat ? (
                    <div className="proto-muted" style={{ fontSize: 12 }}>
                      Código: <span style={{ fontFamily: 'monospace' }}>{editingCat.code ?? '—'}</span> · no se puede cambiar
                    </div>
                  ) : (
                    <input
                      type="text"
                      aria-label="Código"
                      placeholder="Código (ej. limpieza_profunda); no se puede cambiar después"
                      value={catCodigo}
                      onChange={(e) => setCatCodigo(e.target.value)}
                      aria-invalid={catError?.campo === 'codigo'}
                      title="De 2 a 40 caracteres: minúsculas, números o guion bajo"
                      style={estiloCampo}
                    />
                  )}
                  {!editingCat && (
                    <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                      Estado al crearla
                      <select aria-label="Estado al crearla" value={catActiva ? 'activa' : 'retirada'} onChange={(e) => setCatActiva(e.target.value === 'activa')} style={{ ...estiloCampo, width: 'auto' }}>
                        <option value="activa">Activa</option>
                        <option value="retirada">Retirada (todavía no visible)</option>
                      </select>
                    </label>
                  )}
                  <input
                    type="number"
                    aria-label="Orden"
                    min={0}
                    max={ORDEN_MAXIMO}
                    step={1}
                    placeholder="Orden en el catálogo (opcional; menor primero)"
                    value={catOrden}
                    onChange={(e) => setCatOrden(e.target.value)}
                    style={estiloCampo}
                  />
                  <textarea rows={2} aria-label="Descripción" placeholder="Descripción" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} style={estiloCampo} />
                  <input
                    type="number"
                    aria-label="Precio de referencia"
                    min={0}
                    step={50}
                    placeholder="Precio de referencia en RD$ (opcional)"
                    value={catPrecio}
                    onChange={(e) => setCatPrecio(e.target.value)}
                    style={estiloCampo}
                  />
                  <input
                    type="number"
                    aria-label="Duración de referencia"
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
        </>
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
                            <button className="tbtn dg" onClick={() => pedirBorrarAdicional(a)}>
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

      <ConfirmDialog
        isOpen={confirmacion !== null}
        title={confirmacion?.titulo ?? ''}
        description={confirmacion?.descripcion ?? ''}
        confirmLabel={confirmacion?.boton}
        cancelLabel="Volver"
        variant={confirmacion?.peligro ? 'danger' : 'primary'}
        isLoading={confirmando}
        onConfirm={() => void confirmar()}
        onCancel={() => setConfirmacion(null)}
      />
    </div>
  );
};

export default AdminCatalogPage;
