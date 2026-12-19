import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Archive, ArchiveRestore, CircleAlert, CirclePlus, Info, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminCatalogRepo } from '../services';
import { usePuede } from '../capacidades';
import { useParamsUrl } from '../hooks';
import type { CatalogAddon, CatalogCategory } from '../types';
import { mensajeError } from '../components/Lista';
import { PanelCategoria } from '../catalogo/PanelCategoria';
import { PanelAdicional } from '../catalogo/PanelAdicional';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Pestanas } from '@/components/ui/Pestanas';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Buscador } from '@/components/ui/Buscador';
import { Badge } from '@/components/ui/Badge';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ApiError, getErrorMessage } from '@/lib/api';
import { dineroRD, normalizar } from '@/utils/formato';
import { showToast } from '@/utils/toast';

type CatalogTab = 'categorias' | 'adicionales';
type EstadoFiltro = '' | 'activa' | 'retirada';

interface Confirmacion {
  titulo: string;
  descripcion: string;
  boton: string;
  peligro: boolean;
  icono: React.ReactNode;
  accion: () => Promise<void>;
  /** Si la acción falla con 409 `in_use`, se abre el diálogo «No se puede borrar» en vez del aviso de error. */
  avisoEnUso?: CatalogAddon;
}

type PanelAbierto = { tipo: 'categoria'; categoria: CatalogCategory | null } | { tipo: 'adicional'; adicional: CatalogAddon | null };

/** El texto con la búsqueda marcada (`hl` del prototipo); sin coincidencia, el texto tal cual. */
function resaltar(texto: string, consulta: string): React.ReactNode {
  const q = normalizar(consulta).trim();
  if (!q) return texto;
  const base = normalizar(texto);
  const i = base.length === texto.length ? base.indexOf(q) : -1;
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <mark>{texto.slice(i, i + q.length)}</mark>
      {texto.slice(i + q.length)}
    </>
  );
}

/**
 * M05-V01 y M05-V02 · Catálogo general (`/admin/servicios`): pestañas Categorías y Adicionales. Los sectores pasaron a Configuración
 * (M15-V02): `?tab=sectores` de antes lleva a `/admin/configuracion?tab=sectores`.
 *
 * Categorías (`/admin/categorias`): nombre, código (obligatorio al crear y fijo después), estado Activa o Retirada, orden,
 * descripción, y precio y duración de referencia. Retirar una categoría la saca del catálogo de los hogares y de las empresas
 * sin borrar su historia; borrarla solo se puede si nadie la usó (409 `in_use`). Servicios adicionales
 * (`/admin/servicios-adicionales`): solo nombre.
 *
 * La API devuelve todo el catálogo de una vez, sin paginar y ordenado por `orden`: los contadores de los filtros y de las
 * pestañas salen de esa lista completa, y el filtro por estado y el buscador se aplican sobre ella. La pestaña, el estado y
 * la búsqueda van en la URL (`?tab=adicionales&q=…`); el `?vista=` anterior sigue funcionando.
 */
const CatalogoGeneral: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as EstadoFiltro;
  const busqueda = url.get('q');
  const pedida = url.get('tab') || url.get('vista');
  const tab: CatalogTab = pedida === 'adicionales' ? 'adicionales' : 'categorias';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [addons, setAddons] = useState<CatalogAddon[]>([]);
  const [panel, setPanel] = useState<PanelAbierto | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [enUso, setEnUso] = useState<CatalogAddon | null>(null);

  const canManage = puede('manage_catalog');

  const load = useCallback(async () => {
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

  const reintentar = () => {
    setLoading(true);
    void load();
  };

  const pedirCambioEstado = (cat: CatalogCategory) =>
    setConfirmacion(
      cat.active
        ? {
            titulo: `Retirar ${cat.name}`,
            descripcion: 'Los hogares dejan de verla y las empresas no pueden ofrecerla. Las reservas hechas se mantienen.',
            boton: 'Retirar del catálogo',
            peligro: false,
            icono: <Archive />,
            accion: async () => {
              await adminCatalogRepo.updateCategory(cat.id, { active: false });
              showToast(`${cat.name} quedó retirada.`, 'success');
            },
          }
        : {
            titulo: `Reactivar ${cat.name}`,
            descripcion: 'Vuelve al catálogo: los hogares la verán y las empresas podrán ofrecerla otra vez.',
            boton: 'Reactivar',
            peligro: false,
            icono: <ArchiveRestore />,
            accion: async () => {
              await adminCatalogRepo.updateCategory(cat.id, { active: true });
              showToast(`${cat.name} vuelve al catálogo.`, 'success');
            },
          }
    );

  const pedirBorrarCategoria = (cat: CatalogCategory) =>
    setConfirmacion({
      titulo: `Eliminar ${cat.name}`,
      descripcion: 'Solo se borra si ninguna empresa, reserva ni personal la usa. No se puede deshacer.',
      boton: 'Eliminar',
      peligro: true,
      icono: <Trash2 />,
      accion: async () => {
        await adminCatalogRepo.deleteCategory(cat.id);
        showToast('Eliminamos la categoría.', 'success');
      },
    });

  const pedirBorrarAdicional = (addon: CatalogAddon) =>
    setConfirmacion({
      titulo: `Eliminar ${addon.name}`,
      descripcion: 'Se borra para siempre. Solo se puede si ninguna empresa ni reserva lo usó.',
      boton: 'Eliminar',
      peligro: true,
      icono: <Trash2 />,
      avisoEnUso: addon,
      accion: async () => {
        await adminCatalogRepo.deleteAddon(addon.id);
        showToast('Eliminamos el adicional.', 'success');
      },
    });

  const confirmar = async () => {
    if (!confirmacion) return;
    const actual = confirmacion;
    setConfirmando(true);
    try {
      await actual.accion();
      setConfirmacion(null);
      await load();
    } catch (err) {
      setConfirmacion(null);
      if (err instanceof ApiError && err.codigo === 'in_use') {
        // Un adicional en uso: el diálogo de M05-P11. Una categoría en uso: el aviso, con la salida de retirarla.
        if (actual.avisoEnUso) setEnUso(actual.avisoEnUso);
        else showToast('Está en uso y no se puede eliminar. Retírala del catálogo en su lugar.', 'error');
      } else {
        showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
      }
    } finally {
      setConfirmando(false);
    }
  };

  const cabecera = <PageHead titulo="Servicios" subtitulo="Catálogo de categorías y adicionales que ven hogares y empresas" />;

  if (loading && categories.length === 0 && addons.length === 0) return <EsqueletoPagina tipo="tabla" />;
  if (error) {
    return (
      <>
        {cabecera}
        <ErrorState message={mensajeError(error, 'No se pudo cargar el catálogo general.')} onRetry={reintentar} />
      </>
    );
  }

  const activas = categories.filter((c) => c.active).length;
  const retiradas = categories.length - activas;
  const visibles = categories.filter((c) => (estado === 'activa' ? c.active : estado === 'retirada' ? !c.active : true));
  const adicionalesVisibles = busqueda ? addons.filter((a) => normalizar(a.name).includes(normalizar(busqueda))) : addons;

  const columnasCategorias: ColumnaTabla<CatalogCategory>[] = [
    { clave: 'orden', titulo: 'Orden', num: true, celda: (c) => c.order ?? '—' },
    {
      clave: 'categoria',
      titulo: 'Categoría',
      sinEtiqueta: true,
      celda: (c) => (
        <div>
          <b>{c.name}</b>
          <div className="muted mono" style={{ fontSize: 11 }}>
            {c.code}
          </div>
        </div>
      ),
    },
    { clave: 'estado', titulo: 'Estado', celda: (c) => (c.active ? <Badge tono="ok">Activa</Badge> : <Badge tono="neu">Retirada</Badge>) },
    {
      clave: 'precio',
      titulo: 'Precio de referencia',
      num: true,
      celda: (c) => (c.referencePriceRD === null ? <span className="faint">—</span> : dineroRD(c.referencePriceRD)),
    },
    {
      clave: 'duracion',
      titulo: 'Duración de referencia',
      num: true,
      celda: (c) => (c.referenceMinutes === null ? <span className="faint">—</span> : `${c.referenceMinutes} min`),
    },
    ...(canManage
      ? [
          {
            clave: 'acciones',
            titulo: 'Acciones',
            num: true,
            celda: (c: CatalogCategory) => (
              <div className="rowacts">
                <button type="button" className="btn sm" onClick={() => setPanel({ tipo: 'categoria', categoria: c })} aria-label={`Editar: ${c.name}`}>
                  <Pencil className="i14" />
                  Editar
                </button>
                <button type="button" className="btn sm" onClick={() => pedirCambioEstado(c)} aria-label={`${c.active ? 'Retirar' : 'Reactivar'}: ${c.name}`}>
                  {c.active ? <Archive className="i14" /> : <ArchiveRestore className="i14" />}
                  {c.active ? 'Retirar' : 'Reactivar'}
                </button>
                <button
                  type="button"
                  className="btn sm dg"
                  disabled={c.active}
                  title={c.active ? 'Retírala primero. Solo se borra si ninguna empresa ni reserva la usó.' : undefined}
                  onClick={() => pedirBorrarCategoria(c)}
                  aria-label={`Eliminar: ${c.name}`}
                >
                  <Trash2 className="i14" />
                  Eliminar
                </button>
              </div>
            ),
          } satisfies ColumnaTabla<CatalogCategory>,
        ]
      : []),
  ];

  const columnasAdicionales: ColumnaTabla<CatalogAddon>[] = [
    { clave: 'nombre', titulo: 'Servicio adicional', celda: (a) => <b>{resaltar(a.name, busqueda)}</b> },
    {
      clave: 'acciones',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (a) =>
        canManage ? (
          <div className="rowacts">
            <button type="button" className="btn sm" onClick={() => setPanel({ tipo: 'adicional', adicional: a })} aria-label={`Renombrar: ${a.name}`}>
              <Pencil className="i14" />
              Renombrar
            </button>
            <button type="button" className="btn sm dg" onClick={() => pedirBorrarAdicional(a)} aria-label={`Eliminar: ${a.name}`}>
              <Trash2 className="i14" />
              Eliminar
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      {cabecera}
      <Conteos
        items={[
          { valor: activas, etiqueta: 'Categorías activas', tono: 'ok' },
          { valor: retiradas, etiqueta: 'Retiradas', tono: 'neu' },
          { valor: addons.length, etiqueta: 'Adicionales', tono: 'tang' },
        ]}
      />
      <Pestanas
        activa={tab}
        items={[
          { clave: 'categorias', etiqueta: 'Categorías', icono: <Layers />, contador: categories.length },
          { clave: 'adicionales', etiqueta: 'Adicionales', icono: <CirclePlus />, contador: addons.length },
        ]}
      />

      {tab === 'categorias' && (
        <>
          <div className="toolbar">
            <FiltrosEstado
              opciones={[
                { valor: '', etiqueta: 'Todas', contador: categories.length },
                { valor: 'activa', etiqueta: 'Activas', contador: activas },
                { valor: 'retirada', etiqueta: 'Retiradas', contador: retiradas },
              ]}
              valor={estado}
              onCambiar={(v) => url.set({ estado: v || undefined })}
            />
            <span className="sp" />
            {canManage && (
              <button type="button" className="btn pri" onClick={() => setPanel({ tipo: 'categoria', categoria: null })}>
                <Plus className="i14" />
                Nueva categoría
              </button>
            )}
          </div>
          <section className="card">
            {visibles.length === 0 ? (
              <EmptyState
                title="Sin categorías"
                description={categories.length === 0 ? 'Aún no hay categorías en el catálogo.' : 'Ninguna categoría con ese estado.'}
              />
            ) : (
              <Tabla columnas={columnasCategorias} filas={visibles} idFila={(c) => c.id} />
            )}
          </section>
        </>
      )}

      {tab === 'adicionales' && (
        <>
          <div className="toolbar">
            <Buscador valor={busqueda} onBuscar={(t) => url.set({ q: t || undefined })} etiqueta="Buscar adicionales" placeholder="Nombre del adicional…" />
            <span className="sp" />
            {canManage && (
              <button type="button" className="btn pri" onClick={() => setPanel({ tipo: 'adicional', adicional: null })}>
                <Plus className="i14" />
                Nuevo adicional
              </button>
            )}
          </div>
          <section className="card">
            {adicionalesVisibles.length === 0 ? (
              <EmptyState
                title="Sin adicionales"
                description={addons.length === 0 ? 'Aún no hay servicios adicionales.' : 'Ningún adicional coincide con la búsqueda.'}
              />
            ) : (
              <Tabla columnas={columnasAdicionales} filas={adicionalesVisibles} idFila={(a) => a.id} />
            )}
          </section>
          <p className="note" style={{ marginTop: 12 }}>
            <Info />
            Un adicional se borra para siempre; solo se puede si ninguna empresa ni reserva lo usó.
          </p>
        </>
      )}

      {panel?.tipo === 'categoria' && (
        <PanelCategoria categoria={panel.categoria} ordenSugerido={categories.length + 1} onClose={() => setPanel(null)} onGuardado={load} />
      )}
      {panel?.tipo === 'adicional' && (
        <PanelAdicional adicional={panel.adicional} existentes={addons} onClose={() => setPanel(null)} onGuardado={load} />
      )}

      <ConfirmDialog
        isOpen={confirmacion !== null}
        title={confirmacion?.titulo ?? ''}
        description={confirmacion?.descripcion ?? ''}
        confirmLabel={confirmacion?.boton}
        variant={confirmacion?.peligro ? 'danger' : 'primary'}
        icon={confirmacion?.icono}
        isLoading={confirmando}
        onConfirm={() => void confirmar()}
        onCancel={() => setConfirmacion(null)}
      />
      <ConfirmDialog
        isOpen={enUso !== null}
        title={`No se puede borrar ${enUso?.name ?? ''}`}
        description="Hay empresas que lo ofrecen o reservas que lo incluyen. Un adicional solo se borra si nadie lo usó."
        confirmLabel="Entendido"
        variant="primary"
        icon={<CircleAlert />}
        onConfirm={() => setEnUso(null)}
        onCancel={() => setEnUso(null)}
      />
    </>
  );
};

/** Catálogo general; el enlace viejo a la pestaña Sectores va a su nueva casa en Configuración. */
export const AdminCatalogPage: React.FC = () => {
  const [params] = useSearchParams();
  if ((params.get('tab') || params.get('vista')) === 'sectores') return <Navigate to="/admin/configuracion?tab=sectores" replace />;
  return <CatalogoGeneral />;
};

export default AdminCatalogPage;
