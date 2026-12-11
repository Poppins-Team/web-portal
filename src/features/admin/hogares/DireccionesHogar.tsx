import React, { useCallback, useState } from 'react';
import { adminHogarRepo } from '../services';
import type { HouseholdAddress } from '../types';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { BotonNuevo } from '../gestion/BotonNuevo';
import { FormularioEntidad, type CampoFormulario, type PropsControl } from '../gestion/FormularioEntidad';
import { SelectorSector } from '@/features/sectores/SelectorSector';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';
import type { Sector } from '@/types';
import type { Peticion } from '@/lib/api/tipos';
import { useListaHogar } from './comun';

const controlSector = ({ id, valor, onCambiar, invalido, describedBy }: PropsControl) => (
  <SelectorSector id={id} valor={(valor as Sector | null) ?? null} onCambiar={onCambiar} invalido={invalido} describedBy={describedBy} />
);

const campoSector: CampoFormulario = {
  nombre: 'idSector',
  etiqueta: 'Sector',
  control: controlSector,
  aCuerpo: (v) => (v as Sector | null)?.id,
  obligatorio: true,
  ayuda: 'Escoge el sector de la lista del catálogo.',
};

const CAMPOS_NUEVA: CampoFormulario[] = [
  { nombre: 'alias', etiqueta: 'Alias (opcional)', placeholder: 'Casa, apartamento de mamá…' },
  { nombre: 'calle', etiqueta: 'Calle y número' },
  campoSector,
  { nombre: 'ciudad', etiqueta: 'Ciudad', placeholder: 'Santo Domingo' },
  { nombre: 'principal', etiqueta: 'Dirección principal', tipo: 'casilla' },
];

const CAMPOS_EDITAR: CampoFormulario[] = CAMPOS_NUEVA.filter((c) => c.nombre !== 'principal');

const texto = (d: HouseholdAddress) => `${d.alias ? `${d.alias}: ` : ''}${d.street}, ${d.sector}, ${d.city}`;

/** Direcciones del hogar (Y3, G3): listar, agregar, editar, marcar principal y borrar. Envían `idSector`. */
export const DireccionesHogar: React.FC<{ idHogar: string; version: number }> = ({ idHogar, version }) => {
  const puede = usePuede();
  const cargar = useCallback(() => adminHogarRepo.listAddresses(idHogar), [idHogar]);
  const lista = useListaHogar(cargar, version);
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  return (
    <section aria-label="Direcciones" style={{ paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <b style={{ fontSize: 12.5 }}>Direcciones</b>
        {!creando && <BotonNuevo capacidad="manage_households" etiqueta="Agregar dirección" onClick={() => setCreando(true)} />}
      </div>

      {creando && (
        <FormularioEntidad
          titulo="Nueva dirección"
          operacion="POST /admin/cuentas/hogar/{id}/direcciones"
          modo="crear"
          campos={CAMPOS_NUEVA}
          valoresIniciales={{ alias: '', calle: '', idSector: null, ciudad: '', principal: false }}
          etiquetaEnviar="Agregar dirección"
          enviar={(cuerpo) => adminHogarRepo.createAddress(idHogar, cuerpo as Peticion<'/admin/cuentas/hogar/{id}/direcciones', 'post'>)}
          onHecho={() => {
            setCreando(false);
            showToast('Agregamos la dirección.', 'success');
            lista.recargar();
          }}
          onCancelar={() => setCreando(false)}
        />
      )}

      {lista.error ? (
        <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las direcciones.')} onRetry={lista.recargar} />
      ) : !lista.datos ? (
        <LoadingSkeleton rows={2} />
      ) : lista.datos.length === 0 ? (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          Este hogar no tiene direcciones.
        </p>
      ) : (
        <ul aria-label="Direcciones del hogar" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lista.datos.map((d) => (
            <li key={d.id} aria-label={texto(d)} style={{ fontSize: 12.5 }}>
              {editando === d.id ? (
                <FormularioEntidad
                  titulo={`Editar ${d.alias ?? d.street}`}
                  operacion="PATCH /admin/cuentas/hogar/{id}/direcciones/{idDireccion}"
                  modo="editar"
                  campos={CAMPOS_EDITAR}
                  valoresIniciales={{
                    alias: d.alias ?? '',
                    calle: d.street,
                    idSector: d.sectorId ? { id: d.sectorId, name: d.sector, province: '' } : null,
                    ciudad: d.city,
                  }}
                  enviar={(cuerpo) =>
                    adminHogarRepo.updateAddress(idHogar, d.id, cuerpo as Peticion<'/admin/cuentas/hogar/{id}/direcciones/{idDireccion}', 'patch'>)
                  }
                  onHecho={() => {
                    setEditando(null);
                    showToast('Guardamos la dirección.', 'success');
                    lista.recargar();
                  }}
                  onCancelar={() => setEditando(null)}
                />
              ) : (
                <>
                  <div>
                    {texto(d)}
                    {d.main && <span className="proto-badge b-ok" style={{ marginLeft: 6 }}>Principal</span>}
                  </div>
                  {!d.sectorId && (
                    <div className="proto-muted" style={{ fontSize: 11 }}>
                      Sin sector del catálogo: edítala para escogerlo.
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {puede('manage_households') && (
                      <button type="button" className="tbtn" onClick={() => setEditando(d.id)}>
                        Editar
                      </button>
                    )}
                    {!d.main && (
                      <AccionAdministrativa
                        capacidad="manage_households"
                        etiqueta="Hacer principal"
                        titulo={`Hacer principal: ${texto(d)}`}
                        consecuencias={['Esta pasa a ser la dirección principal del hogar; la que lo era deja de serlo.']}
                        ejecutar={(motivo) => adminHogarRepo.updateAddress(idHogar, d.id, { principal: true, motivo })}
                        exito="Dirección principal cambiada."
                        onHecho={lista.recargar}
                      />
                    )}
                    <AccionAdministrativa
                      capacidad="manage_households"
                      etiqueta="Borrar"
                      peligrosa
                      titulo={`Borrar ${texto(d)}`}
                      consecuencias={[
                        'La dirección se borra para siempre; no se puede recuperar.',
                        'Las reservas que ya la usaron guardan su propia copia y no cambian.',
                      ]}
                      ejecutar={(motivo) => adminHogarRepo.removeAddress(idHogar, d.id, motivo)}
                      exito="Dirección borrada."
                      onHecho={lista.recargar}
                    />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
