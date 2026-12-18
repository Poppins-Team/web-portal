import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { ApiError, getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminSectorRepo } from '../services';
import type { AdminSector } from '../types';

/** Largo del nombre y de la provincia (`POST /admin/sectores`, `restricciones.ts`). */
const MIN_TEXTO = 2;
const MAX_TEXTO = 100;

/**
 * M15-P06 «Nuevo sector» y M15-P07 «Editar {sector}» (A09 y A10, `POST /admin/sectores` y `PATCH /admin/sectores/{id}`, `manage_sectors`).
 * Nombre y provincia (con la lista de provincias que ya existen), el interruptor «Activo» solo al editar, y el motivo (5 a 500) que queda
 * en la bitácora. Si ya hay un sector con ese nombre en esa provincia (409 `sector_name_taken`) se marca el nombre.
 */
export const PanelSector: React.FC<{
  sector: AdminSector | null;
  provincias: string[];
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ sector, provincias, alCerrar, alGuardar }) => {
  const [nombre, setNombre] = useState(sector?.name ?? '');
  const [provincia, setProvincia] = useState(sector?.province ?? '');
  const [activo, setActivo] = useState(sector?.active ?? true);
  const [nombreRepetido, setNombreRepetido] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const idLista = React.useId();

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    setNombreRepetido(false);
    const n = nombre.trim();
    const p = provincia.trim();
    if (n.length < MIN_TEXTO || p.length < MIN_TEXTO) {
      setError(`El nombre y la provincia llevan entre ${MIN_TEXTO} y ${MAX_TEXTO} caracteres.`);
      return false;
    }
    setEnviando(true);
    try {
      if (sector) {
        const cambios: { nombre?: string; provincia?: string; activo?: boolean } = {};
        if (n !== sector.name) cambios.nombre = n;
        if (p !== sector.province) cambios.provincia = p;
        if (activo !== sector.active) cambios.activo = activo;
        if (Object.keys(cambios).length === 0) {
          setError('No cambiaste nada: modifica algún dato para guardar.');
          return false;
        }
        await adminSectorRepo.update(sector.id, { ...cambios, motivo });
        showToast('Guardamos el sector.', 'success');
      } else {
        await adminSectorRepo.create({ nombre: n, provincia: p, motivo });
        showToast('Creamos el sector.', 'success');
      }
      alGuardar();
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.codigo === 'sector_name_taken') {
        setNombreRepetido(true);
        showToast('Ese sector ya existe en esa provincia.', 'error');
      } else {
        setError(getErrorMessage(err, 'No se pudo guardar el sector.'));
      }
      return false;
    } finally {
      setEnviando(false);
    }
  };

  const lista = provincias.includes(provincia) || !sector ? provincias : [sector.province, ...provincias];

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title={sector ? `Editar ${sector.name}` : 'Nuevo sector'}
      description="Las empresas y los hogares solo escogen sectores de esta lista"
      icon={<MapPin />}
      confirmLabel={sector ? 'Guardar sector' : 'Crear sector'}
      motivo
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="field">
        <label htmlFor="sec-nombre">Nombre del sector</label>
        <input
          className={cn('inp', nombreRepetido && 'err')}
          id="sec-nombre"
          name="nom"
          type="text"
          required
          maxLength={MAX_TEXTO}
          placeholder="Naco"
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setNombreRepetido(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="sec-provincia">Provincia</label>
        <input
          className="inp"
          id="sec-provincia"
          name="prov"
          list={idLista}
          required
          maxLength={MAX_TEXTO}
          placeholder="Distrito Nacional"
          value={provincia}
          onChange={(e) => {
            setProvincia(e.target.value);
            setNombreRepetido(false);
          }}
        />
        <datalist id={idLista}>
          {lista.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </div>
      {sector && (
        <label className="switch">
          <input type="checkbox" name="act" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          Activo: aparece en la lista pública
        </label>
      )}
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
