import React, { useState } from 'react';
import { Info, Layers } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { ApiError, getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { adminCatalogRepo, type CategoryInput } from '../services';
import type { CatalogCategory } from '../types';

const LIMITES = RESTRICCIONES['POST /admin/categorias'].campos;
const PATRON_CODIGO = LIMITES.codigo.patron;
const NOMBRE_MAX: number = LIMITES.nombre.maxLargo;
const DESCRIPCION_MAX: number = LIMITES.descripcion.maxLargo;
const DURACION_MIN: number = LIMITES.duracionReferencialMinutos.minimo;
const DURACION_MAX: number = LIMITES.duracionReferencialMinutos.maximo;
const ORDEN_MIN: number = LIMITES.orden.minimo;
const ORDEN_MAX: number = LIMITES.orden.maximo;
const PRECIO_MAX_RD: number = LIMITES.precioReferencialCentavos.maximo / 100;

type Campo = 'nombre' | 'codigo' | 'precio' | 'duracion' | 'orden';

/** Errores de la API que pertenecen a un campo del formulario de categoría. */
function errorDeCampo(err: unknown): { campo: Campo; mensaje: string } | null {
  if (!(err instanceof ApiError)) return null;
  if (err.codigo === 'category_name_taken') return { campo: 'nombre', mensaje: 'Ya existe una categoría con ese nombre.' };
  if (err.codigo === 'category_code_taken') return { campo: 'codigo', mensaje: 'Ya existe una categoría con ese código.' };
  return null;
}

interface PanelCategoriaProps {
  /** Con categoría, edita (el código no se cambia); sin ella, crea. */
  categoria: CatalogCategory | null;
  /** «Orden» que se propone al crear: una más que las que hay. */
  ordenSugerido: number;
  onClose: () => void;
  /** Se escribió en el servidor: la pantalla vuelve a pedir el catálogo. */
  onGuardado: () => void | Promise<void>;
}

/**
 * M05-P07 y M05-P08 · «Nueva categoría» y «Editar {categoría}» (`POST /admin/categorias` y `PATCH /admin/categorias/{id}`).
 *
 * El HTML trae aquí el campo «Motivo del cambio», pero el contrato no lo acepta en estas operaciones: se muestra solo la nota
 * de que el cambio queda en la bitácora, que el backend registra con actor, acción y entidad (decisión de Randy).
 */
export const PanelCategoria: React.FC<PanelCategoriaProps> = ({ categoria, ordenSugerido, onClose, onGuardado }) => {
  const editando = categoria !== null;
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState(categoria?.name ?? '');
  const [precio, setPrecio] = useState(categoria?.referencePriceRD == null ? '' : String(categoria.referencePriceRD));
  const [minutos, setMinutos] = useState(categoria?.referenceMinutes == null ? '' : String(categoria.referenceMinutes));
  const [orden, setOrden] = useState(editando ? (categoria.order === null ? '' : String(categoria.order)) : String(ordenSugerido));
  const [estado, setEstado] = useState<'ret' | 'act'>('ret');
  const [descripcion, setDescripcion] = useState(categoria?.description ?? '');
  const [error, setError] = useState<{ campo: Campo | null; mensaje: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (): Promise<boolean> => {
    const falla = (campo: Campo | null, mensaje: string) => {
      setError({ campo, mensaje });
      return false;
    };
    if (!nombre.trim()) return falla('nombre', 'Escribe el nombre de la categoría.');
    if (!editando && !new RegExp(PATRON_CODIGO).test(codigo.trim())) {
      return falla('codigo', 'El código debe tener de 2 a 40 caracteres: minúsculas, números o guion bajo.');
    }
    const precioValor = precio.trim() === '' ? null : Number(precio);
    if (precioValor !== null && (!Number.isFinite(precioValor) || precioValor < 0 || precioValor > PRECIO_MAX_RD)) {
      return falla('precio', `El precio de referencia debe estar entre RD$0.00 y ${dineroRD(PRECIO_MAX_RD)}.`);
    }
    const minutosValor = minutos.trim() === '' ? null : Number(minutos);
    if (minutosValor !== null && (!Number.isInteger(minutosValor) || minutosValor < DURACION_MIN || minutosValor > DURACION_MAX)) {
      return falla('duracion', `La duración de referencia debe ser un número entero de minutos, de ${DURACION_MIN} a ${DURACION_MAX}.`);
    }
    const ordenValor = orden.trim() === '' ? undefined : Number(orden);
    if (ordenValor !== undefined && (!Number.isInteger(ordenValor) || ordenValor < ORDEN_MIN || ordenValor > ORDEN_MAX)) {
      return falla('orden', `El orden debe ser un número entero entre ${ORDEN_MIN} y ${ORDEN_MAX}.`);
    }
    const datos: CategoryInput = {
      name: nombre,
      description: descripcion.trim() || null,
      referencePriceRD: precioValor,
      referenceMinutes: minutosValor,
      ...(ordenValor !== undefined ? { order: ordenValor } : {}),
    };
    setError(null);
    setGuardando(true);
    try {
      // El código no viaja al editar: el backend no lo acepta en PATCH.
      if (categoria) await adminCatalogRepo.updateCategory(categoria.id, datos);
      else await adminCatalogRepo.createCategory({ ...datos, code: codigo.trim(), active: estado === 'act' });
      showToast(editando ? 'Guardamos la categoría.' : 'Creamos la categoría.', 'success');
      await onGuardado();
      return true;
    } catch (err) {
      const deCampo = errorDeCampo(err);
      setError(deCampo ?? { campo: null, mensaje: getErrorMessage(err, 'No se pudo guardar la categoría.') });
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const marca = (campo: Campo) => cn('inp', error?.campo === campo && 'err');
  const invalido = (campo: Campo) => (error?.campo === campo ? true : undefined);

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={categoria ? `Editar ${categoria.name}` : 'Nueva categoría'}
      description={categoria ? `Código ${categoria.code ?? '—'} · no se puede cambiar` : 'Puede nacer retirada hasta definir el precio de referencia'}
      icon={<Layers />}
      confirmLabel={editando ? 'Guardar' : 'Crear categoría'}
      onConfirm={guardar}
      isLoading={guardando}
    >
      {!editando && (
        <div className="field">
          <label htmlFor="cat-codigo">Código</label>
          <input
            id="cat-codigo"
            aria-invalid={invalido('codigo')}
            className={cn(marca('codigo'), 'mono')}
            name="code"
            type="text"
            required
            data-pattern={PATRON_CODIGO}
            placeholder="limpieza_profunda"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
          />
          <span className="help">De 2 a 40 caracteres: minúsculas, números o guion bajo. No se puede cambiar después.</span>
        </div>
      )}
      <div className="field">
        <label htmlFor="cat-nombre">Nombre visible</label>
        <input
          id="cat-nombre"
          aria-invalid={invalido('nombre')}
          className={marca('nombre')}
          name="nom"
          type="text"
          required
          maxLength={NOMBRE_MAX}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="cat-precio">Precio de referencia (RD$)</label>
          <input
            id="cat-precio"
            aria-invalid={invalido('precio')}
            className={marca('precio')}
            name="pr"
            type="number"
            min={0}
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="cat-duracion">
            Duración de referencia <span className="hint">minutos</span>
          </label>
          <input
            id="cat-duracion"
            aria-invalid={invalido('duracion')}
            className={marca('duracion')}
            name="du"
            type="number"
            min={DURACION_MIN}
            step={15}
            value={minutos}
            onChange={(e) => setMinutos(e.target.value)}
          />
        </div>
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="cat-orden">Orden</label>
          <input
            id="cat-orden"
            aria-invalid={invalido('orden')}
            className={marca('orden')}
            name="ord"
            type="number"
            min={ORDEN_MIN}
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
          />
        </div>
        {!editando && (
          <div className="field">
            <label htmlFor="cat-estado">Estado al crearla</label>
            <select id="cat-estado" className="inp" name="est" value={estado} onChange={(e) => setEstado(e.target.value as 'ret' | 'act')}>
              <option value="ret">Retirada (todavía no visible)</option>
              <option value="act">Activa</option>
            </select>
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor="cat-desc">Descripción</label>
        <textarea
          id="cat-desc"
          className="inp"
          name="desc"
          maxLength={DESCRIPCION_MAX}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Este cambio queda registrado en la bitácora.</span>
      </p>
      <FormError message={error?.mensaje} />
    </Drawer>
  );
};
