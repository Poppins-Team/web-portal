import { useEffect, useState } from 'react';
import type { HouseholdPaymentMethod, PhoneType } from '../types';

/** Aviso del alta cuando la respuesta trae `correoEnviado: false` (texto exacto de la orden de Y3). */
export const AVISO_CORREO_NO_ENVIADO = 'La cuenta se creó, pero el correo no salió. Pídele que use «Olvidé mi contraseña»';

/** Tope de teléfonos por hogar (DEC-12); el servidor responde `409 phone_limit` al pasarse. */
export const MAX_TELEFONOS = 5;

export const TIPO_TELEFONO: Record<PhoneType, string> = { movil: 'Móvil', casa: 'Casa', trabajo: 'Trabajo' };

export const TIPO_METODO_PAGO: Record<HouseholdPaymentMethod['type'], string> = {
  tarjeta_credito: 'Tarjeta de crédito',
  tarjeta_debito: 'Tarjeta de débito',
  transferencia: 'Transferencia',
};

/** Carga una lista del hogar y la vuelve a pedir con `recargar` o cuando cambia `version`. `cargar` debe ser estable (useCallback). */
export function useListaHogar<T>(cargar: () => Promise<T[]>, version: number) {
  const [datos, setDatos] = useState<T[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError(null);
    cargar()
      .then((d) => vigente && setDatos(d))
      .catch((err) => vigente && setError(err));
    return () => {
      vigente = false;
    };
  }, [cargar, version, intento]);

  return { datos, error, recargar: () => setIntento((n) => n + 1) };
}
