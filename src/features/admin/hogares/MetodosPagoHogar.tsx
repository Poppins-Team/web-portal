import React, { useCallback } from 'react';
import { adminHogarRepo } from '../services';
import type { HouseholdPaymentMethod } from '../types';
import { mensajeError } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { TIPO_METODO_PAGO, useListaHogar } from './comun';

/** Lo que manda el servidor, ya enmascarado: tipo, marca, últimos 4 dígitos y vencimiento. */
const texto = (m: HouseholdPaymentMethod) =>
  [TIPO_METODO_PAGO[m.type], m.brand, m.lastDigits ? `•••• ${m.lastDigits}` : null, m.expiry ? `vence ${m.expiry}` : null]
    .filter(Boolean)
    .join(' · ');

/**
 * Métodos de pago del hogar (Y3, G3.5): solo se listan y se borran. El backoffice no los crea (§8), así que no hay
 * botón de agregar.
 */
export const MetodosPagoHogar: React.FC<{ idHogar: string; version: number }> = ({ idHogar, version }) => {
  const cargar = useCallback(() => adminHogarRepo.listPaymentMethods(idHogar), [idHogar]);
  const lista = useListaHogar(cargar, version);

  return (
    <section aria-label="Métodos de pago" style={{ paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <b style={{ fontSize: 12.5 }}>Métodos de pago</b>
      {lista.error ? (
        <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los métodos de pago.')} onRetry={lista.recargar} />
      ) : !lista.datos ? (
        <LoadingSkeleton rows={2} />
      ) : lista.datos.length === 0 ? (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          Este hogar no tiene métodos de pago guardados.
        </p>
      ) : (
        <ul aria-label="Métodos de pago del hogar" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lista.datos.map((m) => (
            <li key={m.id} aria-label={texto(m)} style={{ fontSize: 12.5 }}>
              <div>
                {texto(m)}
                {m.isDefault && <span className="proto-badge b-ok" style={{ marginLeft: 6 }}>Predeterminado</span>}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <AccionAdministrativa
                  capacidad="manage_households"
                  etiqueta="Borrar"
                  peligrosa
                  titulo={`Borrar ${texto(m)}`}
                  consecuencias={[
                    'El método de pago se borra del hogar.',
                    'Para volver a usarlo, la persona tiene que agregarlo otra vez desde la app.',
                  ]}
                  ejecutar={(motivo) => adminHogarRepo.removePaymentMethod(idHogar, m.id, motivo)}
                  exito="Método de pago borrado."
                  onHecho={lista.recargar}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
