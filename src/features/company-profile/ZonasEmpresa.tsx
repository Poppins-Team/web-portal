import React, { useCallback, useEffect, useState } from 'react';
import { esCancelado } from '@/repositories';
import type { CompanyZone, Sector } from '@/types';
import { SelectorSector } from '@/features/sectores/SelectorSector';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ApiError, getErrorMessage } from '@/lib/api';
import { useEnBackoffice, useRepositoriosEmpresa } from './repositoriosEmpresa';
import { showToast } from '@/utils/toast';

/**
 * X4 (WEB-009) · Zonas de cobertura: `GET`, `POST`, `PATCH` y `DELETE /empresa/zonas`. Borrar una zona con
 * personal asignado da 409 `zone_has_staff`: el diálogo muestra el mensaje de la API y no borra nada.
 *
 * Y2 (DEC-08): la zona se escoge de la lista de sectores y se envía solo `idSector`; ya no hay texto libre. Una
 * zona de antes de la lista (sin sector) se puede vincular con "Escoger sector".
 *
 * Y4: la misma pantalla sirve al backoffice (`/admin/empresas/{id}/zonas`) con el motivo; allí el diálogo del motivo
 * hace de confirmación. El 409 `zone_has_staff` se explica con palabras simples.
 */
export const ZONA_CON_PERSONAL =
  'No se puede borrar: esta zona tiene personal asignado. Pasa a esas personas a otra zona y vuelve a intentarlo.';

const mensajeBorrar = (err: unknown) =>
  err instanceof ApiError && err.codigo === 'zone_has_staff' ? ZONA_CON_PERSONAL : getErrorMessage(err, 'No se pudo borrar la zona.');

export const ZonasEmpresa: React.FC<{ soloLectura: boolean }> = ({ soloLectura }) => {
  const { empresa: companyRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const [zonas, setZonas] = useState<CompanyZone[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  const [sectorNuevo, setSectorNuevo] = useState<Sector | null>(null);
  const [editando, setEditando] = useState<string | null>(null);

  const [aBorrar, setABorrar] = useState<CompanyZone | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setZonas(await companyRepository.listZones());
    } catch (err) {
      setError(err);
    }
  }, [companyRepository]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectorNuevo) {
      showToast('Escoge un sector de la lista.', 'warning');
      return;
    }
    setOcupado(true);
    try {
      const creada = await companyRepository.createZone({ sectorId: sectorNuevo.id, sectorName: sectorNuevo.name });
      setSectorNuevo(null);
      showToast(`Agregamos la zona ${creada.zone}.`, 'success');
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      showToast(getErrorMessage(err, 'No se pudo agregar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const cambiarSector = async (z: CompanyZone, sector: Sector | null) => {
    if (!sector) return;
    if (sector.id === z.sectorId) {
      setEditando(null);
      return;
    }
    setOcupado(true);
    try {
      await companyRepository.updateZone(z.id, { sectorId: sector.id, sectorName: sector.name });
      setEditando(null);
      showToast('Guardamos la zona.', 'success');
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      showToast(getErrorMessage(err, 'No se pudo guardar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const ocupados = (zonas ?? []).map((z) => z.sectorId).filter((id): id is string => id !== null);

  const borrar = async (zona: CompanyZone | null = aBorrar) => {
    if (!zona) return;
    setOcupado(true);
    setErrorBorrar(null);
    try {
      await companyRepository.deleteZone(zona.id, zona.zone);
      showToast(`Borramos la zona ${zona.zone}.`, 'success');
      setABorrar(null);
      await cargar();
    } catch (err) {
      if (!esCancelado(err)) setErrorBorrar(mensajeBorrar(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section aria-label="Zonas de cobertura" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="proto-muted" style={{ fontWeight: 600 }}>
        Zonas de cobertura
      </div>
      {error ? (
        <ErrorState message={getErrorMessage(error, 'No se pudieron cargar las zonas.')} onRetry={cargar} />
      ) : !zonas ? (
        <LoadingSkeleton rows={2} />
      ) : zonas.length === 0 ? (
        <div className="proto-muted">{enBackoffice ? 'La empresa' : 'Tu empresa'} aún no tiene zonas registradas.</div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {zonas.map((z) => (
            <li key={z.id} className="vitem" data-testid="zona" style={{ gap: 8, flexWrap: 'wrap' }}>
              {editando === z.id ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <SelectorSector
                    id={`zona-${z.id}`}
                    etiqueta={`Sector nuevo para ${z.zone}`}
                    valor={null}
                    ocupados={ocupados.filter((id) => id !== z.sectorId)}
                    onCambiar={(sector) => void cambiarSector(z, sector)}
                  />
                  <div>
                    <button type="button" className="tbtn" disabled={ocupado} onClick={() => setEditando(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="info" style={{ flex: 1 }}>
                    <div className="nm">{z.zone}</div>
                    <div className="proto-muted">
                      {z.province} · {z.staffCount} {z.staffCount === 1 ? 'persona asignada' : 'personas asignadas'}
                      {z.sectorId === null && ' · Escrita a mano: escoge su sector de la lista'}
                    </div>
                  </div>
                  {!soloLectura && (
                    <>
                      <button type="button" className="tbtn" disabled={ocupado} onClick={() => setEditando(z.id)}>
                        {z.sectorId === null ? 'Escoger sector' : 'Cambiar sector'}
                      </button>
                      <button
                        type="button"
                        className="tbtn dg"
                        disabled={ocupado}
                        onClick={() => {
                          setErrorBorrar(null);
                          // En el backoffice el diálogo del motivo ya muestra qué va a pasar.
                          if (enBackoffice) void borrar(z);
                          else setABorrar(z);
                        }}
                      >
                        Borrar
                      </button>
                    </>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {errorBorrar && !aBorrar && (
        <div role="alert" style={{ color: '#a8071a', fontSize: 12.5 }}>
          {errorBorrar}
        </div>
      )}

      {!soloLectura && (
        <form onSubmit={agregar} style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-label="Agregar zona">
          <SelectorSector id="zona-nueva" etiqueta="Zona nueva" valor={sectorNuevo} onCambiar={setSectorNuevo} ocupados={ocupados} />
          <div>
            <button type="submit" className="tbtn pri" disabled={ocupado || !sectorNuevo}>
              Agregar zona
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        isOpen={aBorrar !== null}
        title={aBorrar ? `Borrar la zona ${aBorrar.zone}` : 'Borrar zona'}
        description="La zona deja de aparecer en tu cobertura y los hogares de esa zona ya no verán tu empresa. Si tiene personal asignado, primero muévelo a otra zona."
        confirmLabel="Borrar zona"
        variant="danger"
        isLoading={ocupado}
        onConfirm={() => void borrar()}
        onCancel={() => setABorrar(null)}
      >
        {errorBorrar && (
          <div role="alert" style={{ color: '#a8071a', fontSize: 12.5, marginTop: 8 }}>
            {errorBorrar}
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
};
