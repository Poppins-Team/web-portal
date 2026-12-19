/** M15 · Reglas del contrato y textos que comparten las pestañas de «Configuración» de la empresa. */

/** Tamaño máximo del logo (el prototipo dice «hasta 2 MB»). */
export const MAX_LOGO = 2 * 1024 * 1024;

/** Bancos del selector del prototipo (M15-P03). Si el de la empresa no está en la lista, se agrega para no perderlo. */
export const BANCOS = ['Banco Popular Dominicano', 'Banreservas', 'Banco BHD', 'Scotiabank', 'Asociación Popular de Ahorros y Préstamos'];

/** `PATCH /empresa/perfil` (`restricciones.ts`): el contrato manda sobre el prototipo (que dice 500 caracteres y `^\d{6,20}$`). */
export const MAX_DESCRIPCION = 2000;
export const MIN_NOMBRE = 2;
export const MAX_NOMBRE = 200;
export const PATRON_TELEFONO = /^\+?[0-9 ()-]{7,20}$/;
export const PATRON_CUENTA = /^[0-9-]{4,34}$/;
