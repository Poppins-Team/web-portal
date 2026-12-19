import React, { useState } from 'react';
import { Info, MapPin, MapPinOff, MapPinPlus, Plus, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { companyRepository, esCancelado } from '@/repositories';
import { ApiError, getErrorMessage } from '@/lib/api';
import type { CompanyZone, Sector } from '@/types';
import { showToast } from '@/utils/toast';
import { PickerSectorUnico } from './PickerSectorUnico';

/** `DELETE /empresa/zonas/{id}` da 409 `zone_has_staff` si la zona tiene personal asignado. */
const esZonaConPersonal = (err: unknown) => err instanceof ApiError && err.status === 409 && err.codigo === 'zone_has_staff';

const personas = (n: number) => (n === 0 ? 'Sin personal asignado' : `${n} ${n === 1 ? 'persona asignada' : 'personas asignadas'}`);

/**
 * M15-V07 · «Zonas de cobertura» (`/empresa/configuracion?tab=zonas`). Cada zona sale de la lista de sectores (`GET/POST/DELETE /empresa/zonas`;
 * se envía solo `idSector`). «Borrar» una zona con personal asignado no llama a la API: abre «No se puede borrar …» (P02, A04). «Agregar zona»
 * (A05) pide escoger un sector de la lista y avisa si la zona ya está. De antes se conservan «Cambiar sector» y «Escoger sector» (zona escrita a
 * mano antes de la lista de sectores): `PATCH /empresa/zonas/{id}`.
 */
export const PestanaZonas: React.FC<{
  zonas: CompanyZone[] | null;
  error: unknown;
  soloLectura: boolean;
  alReintentar: () => void;
  alCambiar: () => void;
}> = ({ zonas, error, soloLectura, alReintentar, alCambiar }) => {
  const [sector, setSector] = useState<Sector | null>(null);
  const [reinicio, setReinicio] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [aBorrar, setABorrar] = useState<CompanyZone | null>(null);
  const [conPersonal, setConPersonal] = useState<CompanyZone | null>(null);
  const [editando, setEditando] = useState<string | null>(null);

  const agregar = async () => {
    if (!sector) {
      showToast('Escoge un sector de la lista.', 'warning');
      return;
    }
    if ((zonas ?? []).some((z) => z.sectorId === sector.id)) {
      showToast('Esa zona ya está en tu lista.', 'warning');
      return;
    }
    setOcupado(true);
    try {
      await companyRepository.createZone({ sectorId: sector.id, sectorName: sector.name });
      showToast(`Agregamos la zona ${sector.name}.`, 'success');
      setSector(null);
      setReinicio((n) => n + 1);
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) showToast(getErrorMessage(err, 'No se pudo agregar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const borrar = async () => {
    const zona = aBorrar;
    if (!zona) return;
    setOcupado(true);
    try {
      await companyRepository.deleteZone(zona.id, zona.zone);
      setABorrar(null);
      showToast('Borramos la zona.', 'success');
      alCambiar();
    } catch (err) {
      setABorrar(null);
      if (esZonaConPersonal(err)) setConPersonal(zona);
      else if (!esCancelado(err)) showToast(getErrorMessage(err, 'No se pudo borrar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const cambiarSector = async (z: CompanyZone, nuevo: Sector | null) => {
    if (!nuevo) return;
    if (nuevo.id === z.sectorId) {
      setEditando(null);
      return;
    }
    setOcupado(true);
    try {
      await companyRepository.updateZone(z.id, { sectorId: nuevo.id, sectorName: nuevo.name });
      setEditando(null);
      showToast('Guardamos la zona.', 'success');
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) showToast(getErrorMessage(err, 'No se pudo guardar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const pedirBorrar = (z: CompanyZone) => {
    if (z.staffCount > 0) setConPersonal(z);
    else setABorrar(z);
  };
  const nombreZona = (z: CompanyZone) => `${z.zone} · ${z.province}`;

  return (
    <div className="cfgcard">
      <div className="cfgsec">
        <MapPin className="i14" />
        Zonas donde trabajas
      </div>
      {error ? (
        <ErrorState message={getErrorMessage(error, 'No se pudieron cargar las zonas.')} onRetry={alReintentar} />
      ) : !zonas ? (
        <LoadingSkeleton rows={2} />
      ) : zonas.length === 0 ? (
        <div className="muted" style={{ fontSize: 12.5 }}>
          Tu empresa aún no tiene zonas registradas.
        </div>
      ) : (
        <div className="grid3" style={{ gap: 12 }}>
          {zonas.map((z) => (
            <div className="item" key={z.id} data-testid="zona">
              {editando === z.id ? (
                <>
                  <div className="it">
                    <MapPin className="i14" />
                    {z.zone}
                  </div>
                  <PickerSectorUnico id={`zona-${z.id}`} valor={null} onCambiar={(s) => void cambiarSector(z, s)} />
                  <button type="button" className="llink" disabled={ocupado} onClick={() => setEditando(null)}>
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <div className="it">
                    <MapPin className="i14" />
                    {z.zone}
                    {!soloLectura && (
                      <span className="r">
                        <button type="button" className="xbtn" disabled={ocupado} onClick={() => pedirBorrar(z)} aria-label={`Borrar ${z.zone}`}>
                          <X />
                          Borrar
                        </button>
                      </span>
                    )}
                  </div>
                  <div className="help">
                    {z.province} · {personas(z.staffCount)}
                    {z.sectorId === null && ' · Escrita a mano: escoge su sector de la lista'}
                  </div>
                  {!soloLectura && (
                    <button type="button" className="llink" disabled={ocupado} onClick={() => setEditando(z.id)}>
                      {z.sectorId === null ? 'Escoger sector' : 'Cambiar sector'}
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {!soloLectura && (
        <>
          <div className="cfgsec">
            <MapPinPlus className="i14" />
            Agregar zona
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="field" style={{ flex: 1, minWidth: 240 }}>
              <label htmlFor="zona-nueva">Sector</label>
              <PickerSectorUnico key={reinicio} id="zona-nueva" valor={sector} onCambiar={setSector} />
            </div>
            <button type="button" className="btn pri" disabled={ocupado} onClick={() => void agregar()}>
              <Plus className="i14" />
              Agregar zona
            </button>
          </div>
        </>
      )}
      <p className="note" style={{ margin: '12px 0 0' }}>
        <Info />
        Solo verás reservas de hogares ubicados en tus zonas. Una zona con personal asignado no se puede borrar.
      </p>

      <ConfirmDialog
        isOpen={conPersonal !== null}
        icon={<MapPinOff />}
        title={conPersonal ? `No se puede borrar ${nombreZona(conPersonal)}` : ''}
        description="Esta zona tiene personal asignado. Pasa a esas personas a otra zona y vuelve a intentarlo."
        confirmLabel="Entendido"
        onConfirm={() => setConPersonal(null)}
        onCancel={() => setConPersonal(null)}
      />
      <ConfirmDialog
        isOpen={aBorrar !== null}
        title={aBorrar ? `Borrar ${nombreZona(aBorrar)}` : ''}
        description="Dejarás de recibir reservas de hogares en este sector."
        confirmLabel="Borrar zona"
        variant="danger"
        isLoading={ocupado}
        onConfirm={() => void borrar()}
        onCancel={() => setABorrar(null)}
      />
    </div>
  );
};
