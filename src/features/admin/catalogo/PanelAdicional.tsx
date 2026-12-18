import React, { useState } from 'react';
import { CirclePlus, Info } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { normalizar } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { adminCatalogRepo } from '../services';
import type { CatalogAddon } from '../types';

const NOMBRE_MAX: number = RESTRICCIONES['POST /admin/servicios-adicionales'].campos.nombre.maxLargo;

interface PanelAdicionalProps {
  /** Con adicional, lo renombra; sin él, crea uno. */
  adicional: CatalogAddon | null;
  /** Todos los adicionales del catálogo, para avisar de un nombre repetido antes de pedirlo. */
  existentes: CatalogAddon[];
  onClose: () => void;
  onGuardado: () => void | Promise<void>;
}

/** M05-P10 · «Nuevo adicional» y «Renombrar adicional» (`POST /admin/servicios-adicionales` y `PATCH …/{id}`). */
export const PanelAdicional: React.FC<PanelAdicionalProps> = ({ adicional, existentes, onClose, onGuardado }) => {
  const [nombre, setNombre] = useState(adicional?.name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (): Promise<boolean> => {
    const limpio = nombre.trim();
    if (!limpio) {
      setError('Escribe el nombre del adicional.');
      return false;
    }
    if (existentes.some((x) => x.id !== adicional?.id && normalizar(x.name) === normalizar(limpio))) {
      setError('Ya existe un adicional con ese nombre.');
      return false;
    }
    setError(null);
    setGuardando(true);
    try {
      if (adicional) await adminCatalogRepo.updateAddon(adicional.id, limpio);
      else await adminCatalogRepo.createAddon(limpio);
      showToast(adicional ? 'Renombramos el adicional.' : 'Creamos el adicional.', 'success');
      await onGuardado();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar el servicio adicional.'));
      return false;
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={adicional ? 'Renombrar adicional' : 'Nuevo adicional'}
      description={adicional ? `Hoy: ${adicional.name}` : 'Las empresas lo ofrecen con su propio precio'}
      icon={<CirclePlus />}
      confirmLabel={adicional ? 'Guardar nombre' : 'Crear adicional'}
      onConfirm={guardar}
      isLoading={guardando}
    >
      <div className="field">
        <label htmlFor="add-nombre">Nombre del adicional</label>
        <input
          id="add-nombre"
          aria-invalid={error ? true : undefined}
          className={cn('inp', error && 'err')}
          name="nom"
          type="text"
          required
          maxLength={NOMBRE_MAX}
          placeholder="Ej.: Limpieza de horno"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      {adicional && (
        <p className="note" style={{ margin: 0 }}>
          <Info />
          <span>El nombre nuevo se ve en todas las empresas que lo ofrecen.</span>
        </p>
      )}
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
