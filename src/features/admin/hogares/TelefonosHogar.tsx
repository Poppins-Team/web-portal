import React, { useCallback, useState } from 'react';
import { adminHogarRepo } from '../services';
import type { HouseholdPhone } from '../types';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { BotonNuevo } from '../gestion/BotonNuevo';
import { FormularioEntidad, type CampoFormulario } from '../gestion/FormularioEntidad';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';
import type { Peticion } from '@/lib/api/tipos';
import { MAX_TELEFONOS, TIPO_TELEFONO, useListaHogar } from './comun';

const OPCIONES_TIPO = Object.entries(TIPO_TELEFONO).map(([valor, etiqueta]) => ({ valor, etiqueta }));

const CAMPOS_NUEVO: CampoFormulario[] = [
  { nombre: 'numero', etiqueta: 'Número', placeholder: '809-555-0101' },
  { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: OPCIONES_TIPO },
  { nombre: 'principal', etiqueta: 'Teléfono principal', tipo: 'casilla' },
];

const CAMPOS_EDITAR = CAMPOS_NUEVO.filter((c) => c.nombre !== 'principal');

const LIMITE = {
  phone_limit: { campo: 'numero', mensaje: `El hogar ya tiene ${MAX_TELEFONOS} teléfonos. Borra uno antes de agregar otro.` },
};

const texto = (t: HouseholdPhone) => `${t.number} · ${TIPO_TELEFONO[t.type]}`;

/** Teléfonos del hogar (Y3, G3, DEC-12): listar, agregar (máximo 5), editar, marcar principal y borrar. */
export const TelefonosHogar: React.FC<{ idHogar: string; version: number; onCambio?: () => void }> = ({ idHogar, version, onCambio }) => {
  const puede = usePuede();
  const cargar = useCallback(() => adminHogarRepo.listPhones(idHogar), [idHogar]);
  const lista = useListaHogar(cargar, version);
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const lleno = (lista.datos?.length ?? 0) >= MAX_TELEFONOS;

  const despues = () => {
    lista.recargar();
    onCambio?.();
  };

  return (
    <section aria-label="Teléfonos" style={{ paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <b style={{ fontSize: 12.5 }}>
          Teléfonos{lista.datos ? ` (${lista.datos.length} de ${MAX_TELEFONOS})` : ''}
        </b>
        {!creando &&
          (lleno ? (
            puede('manage_households') && (
              <span className="proto-muted" style={{ fontSize: 11.5 }}>
                Llegó al máximo de {MAX_TELEFONOS}.
              </span>
            )
          ) : (
            <BotonNuevo capacidad="manage_households" etiqueta="Agregar teléfono" onClick={() => setCreando(true)} />
          ))}
      </div>

      {creando && (
        <FormularioEntidad
          titulo="Nuevo teléfono"
          operacion="POST /admin/cuentas/hogar/{id}/telefonos"
          modo="crear"
          campos={CAMPOS_NUEVO}
          valoresIniciales={{ numero: '', tipo: 'movil', principal: false }}
          erroresPorCodigo={LIMITE}
          etiquetaEnviar="Agregar teléfono"
          enviar={(cuerpo) => adminHogarRepo.createPhone(idHogar, cuerpo as Peticion<'/admin/cuentas/hogar/{id}/telefonos', 'post'>)}
          onHecho={() => {
            setCreando(false);
            showToast('Agregamos el teléfono.', 'success');
            despues();
          }}
          onCancelar={() => setCreando(false)}
        />
      )}

      {lista.error ? (
        <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los teléfonos.')} onRetry={lista.recargar} />
      ) : !lista.datos ? (
        <LoadingSkeleton rows={2} />
      ) : lista.datos.length === 0 ? (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          Este hogar no tiene teléfonos.
        </p>
      ) : (
        <ul aria-label="Teléfonos del hogar" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lista.datos.map((t) => (
            <li key={t.id} aria-label={texto(t)} style={{ fontSize: 12.5 }}>
              {editando === t.id ? (
                <FormularioEntidad
                  titulo={`Editar ${t.number}`}
                  operacion="PATCH /admin/cuentas/hogar/{id}/telefonos/{idTelefono}"
                  modo="editar"
                  campos={CAMPOS_EDITAR}
                  valoresIniciales={{ numero: t.number, tipo: t.type }}
                  enviar={(cuerpo) =>
                    adminHogarRepo.updatePhone(idHogar, t.id, cuerpo as Peticion<'/admin/cuentas/hogar/{id}/telefonos/{idTelefono}', 'patch'>)
                  }
                  onHecho={() => {
                    setEditando(null);
                    showToast('Guardamos el teléfono.', 'success');
                    despues();
                  }}
                  onCancelar={() => setEditando(null)}
                />
              ) : (
                <>
                  <div>
                    {texto(t)}
                    {t.main && <span className="proto-badge b-ok" style={{ marginLeft: 6 }}>Principal</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {puede('manage_households') && (
                      <button type="button" className="tbtn" onClick={() => setEditando(t.id)}>
                        Editar
                      </button>
                    )}
                    {!t.main && (
                      <AccionAdministrativa
                        capacidad="manage_households"
                        etiqueta="Hacer principal"
                        titulo={`Hacer principal: ${t.number}`}
                        consecuencias={['Este pasa a ser el teléfono principal del hogar; el que lo era deja de serlo.']}
                        ejecutar={(motivo) => adminHogarRepo.updatePhone(idHogar, t.id, { principal: true, motivo })}
                        exito="Teléfono principal cambiado."
                        onHecho={despues}
                      />
                    )}
                    <AccionAdministrativa
                      capacidad="manage_households"
                      etiqueta="Borrar"
                      peligrosa
                      titulo={`Borrar ${t.number}`}
                      consecuencias={['El teléfono se borra del hogar.']}
                      ejecutar={(motivo) => adminHogarRepo.removePhone(idHogar, t.id, motivo)}
                      exito="Teléfono borrado."
                      onHecho={despues}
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
