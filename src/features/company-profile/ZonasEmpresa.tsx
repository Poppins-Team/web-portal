import React, { useCallback, useEffect, useState } from 'react';
import { companyRepository } from '@/repositories';
import type { CompanyZone } from '@/types';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const campo: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: '13px',
  color: 'var(--ink)',
  minWidth: 0,
};

const PROVINCIA_INICIAL = 'Distrito Nacional';

/**
 * X4 (WEB-009) · Zonas de cobertura: `GET`, `POST`, `PATCH` y `DELETE /empresa/zonas`. Borrar una zona con
 * personal asignado da 409 `zone_has_staff`: el diálogo muestra el mensaje de la API y no borra nada.
 */
export const ZonasEmpresa: React.FC<{ soloLectura: boolean }> = ({ soloLectura }) => {
  const [zonas, setZonas] = useState<CompanyZone[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  const [zonaNueva, setZonaNueva] = useState('');
  const [provinciaNueva, setProvinciaNueva] = useState(PROVINCIA_INICIAL);

  const [editando, setEditando] = useState<string | null>(null);
  const [zonaEditada, setZonaEditada] = useState('');
  const [provinciaEditada, setProvinciaEditada] = useState('');

  const [aBorrar, setABorrar] = useState<CompanyZone | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setZonas(await companyRepository.listZones());
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (zonaNueva.trim().length < 2 || provinciaNueva.trim().length < 2) {
      showToast('Escribe la zona y la provincia (al menos 2 letras cada una).', 'warning');
      return;
    }
    setOcupado(true);
    try {
      const creada = await companyRepository.createZone({ zone: zonaNueva, province: provinciaNueva });
      setZonaNueva('');
      setProvinciaNueva(PROVINCIA_INICIAL);
      showToast(`Agregamos la zona ${creada.zone}.`, 'success');
      await cargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo agregar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const empezarEdicion = (z: CompanyZone) => {
    setEditando(z.id);
    setZonaEditada(z.zone);
    setProvinciaEditada(z.province);
  };

  const guardarEdicion = async (z: CompanyZone) => {
    if (zonaEditada.trim().length < 2 || provinciaEditada.trim().length < 2) {
      showToast('Escribe la zona y la provincia (al menos 2 letras cada una).', 'warning');
      return;
    }
    const cambios: { zone?: string; province?: string } = {};
    if (zonaEditada.trim() !== z.zone) cambios.zone = zonaEditada;
    if (provinciaEditada.trim() !== z.province) cambios.province = provinciaEditada;
    if (!cambios.zone && !cambios.province) {
      setEditando(null);
      return;
    }
    setOcupado(true);
    try {
      await companyRepository.updateZone(z.id, cambios);
      setEditando(null);
      showToast('Guardamos la zona.', 'success');
      await cargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar la zona.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const borrar = async () => {
    if (!aBorrar) return;
    setOcupado(true);
    setErrorBorrar(null);
    try {
      await companyRepository.deleteZone(aBorrar.id);
      showToast(`Borramos la zona ${aBorrar.zone}.`, 'success');
      setABorrar(null);
      await cargar();
    } catch (err) {
      setErrorBorrar(getErrorMessage(err, 'No se pudo borrar la zona.'));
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
        <div className="proto-muted">Tu empresa aún no tiene zonas registradas.</div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {zonas.map((z) => (
            <li key={z.id} className="vitem" data-testid="zona" style={{ gap: 8, flexWrap: 'wrap' }}>
              {editando === z.id ? (
                <>
                  <input aria-label="Nombre de la zona" value={zonaEditada} maxLength={100} onChange={(e) => setZonaEditada(e.target.value)} style={{ ...campo, flex: 1 }} />
                  <input aria-label="Provincia de la zona" value={provinciaEditada} maxLength={100} onChange={(e) => setProvinciaEditada(e.target.value)} style={{ ...campo, flex: 1 }} />
                  <button type="button" className="tbtn pri" disabled={ocupado} onClick={() => guardarEdicion(z)}>
                    Guardar
                  </button>
                  <button type="button" className="tbtn" disabled={ocupado} onClick={() => setEditando(null)}>
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <div className="info" style={{ flex: 1 }}>
                    <div className="nm">{z.zone}</div>
                    <div className="proto-muted">
                      {z.province} · {z.staffCount} {z.staffCount === 1 ? 'persona asignada' : 'personas asignadas'}
                    </div>
                  </div>
                  {!soloLectura && (
                    <>
                      <button type="button" className="tbtn" disabled={ocupado} onClick={() => empezarEdicion(z)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="tbtn dg"
                        disabled={ocupado}
                        onClick={() => {
                          setErrorBorrar(null);
                          setABorrar(z);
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

      {!soloLectura && (
        <form onSubmit={agregar} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }} aria-label="Agregar zona">
          <input aria-label="Zona nueva" placeholder="Zona o sector (p. ej. Naco)" value={zonaNueva} maxLength={100} onChange={(e) => setZonaNueva(e.target.value)} style={{ ...campo, flex: 2 }} />
          <input aria-label="Provincia" value={provinciaNueva} maxLength={100} onChange={(e) => setProvinciaNueva(e.target.value)} style={{ ...campo, flex: 1 }} />
          <button type="submit" className="tbtn pri" disabled={ocupado}>
            Agregar zona
          </button>
        </form>
      )}

      <ConfirmDialog
        isOpen={aBorrar !== null}
        title={aBorrar ? `Borrar la zona ${aBorrar.zone}` : 'Borrar zona'}
        description="La zona deja de aparecer en tu cobertura y los hogares de esa zona ya no verán tu empresa. Si tiene personal asignado, primero muévelo a otra zona."
        confirmLabel="Borrar zona"
        variant="danger"
        isLoading={ocupado}
        onConfirm={borrar}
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
