import type { HouseholdPaymentMethod } from '../types';

/** Aviso del alta cuando la respuesta trae `correoEnviado: false` (texto exacto de la orden de Y3). */
export const AVISO_CORREO_NO_ENVIADO = 'La cuenta se creó, pero el correo no salió. Pídele que use «Olvidé mi contraseña»';

export const TIPO_METODO_PAGO: Record<HouseholdPaymentMethod['type'], string> = {
  tarjeta_credito: 'Tarjeta de crédito',
  tarjeta_debito: 'Tarjeta de débito',
  transferencia: 'Transferencia',
};
