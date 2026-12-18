import { ApiError, getErrorMessage } from '@/lib/api';

/** Los 409 y 400 de los cupos (BACKEND-3 G4), en palabras simples. */
const MENSAJES: Record<string, string> = {
  duplicate_slot: 'Ya hay un cupo en esa franja. Cambia la hora o edita el cupo que ya existe.',
  slot_has_bookings: 'Este cupo ya tiene reservas: no se puede borrar ni cambiar de horario. Sí puedes cambiar la capacidad.',
  slot_in_past: 'Esa fecha y hora ya pasaron. Escoge una franja que todavía no haya empezado.',
};

/** El mensaje de un error de cupos: el de arriba si la API mandó uno de esos códigos; si no, el que trae la API. */
export const mensajeCupo = (err: unknown, porDefecto: string): string =>
  (err instanceof ApiError && MENSAJES[err.codigo]) || getErrorMessage(err, porDefecto);
