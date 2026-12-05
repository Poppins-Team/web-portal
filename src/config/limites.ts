/**
 * Límites de archivos y peticiones para compatibilidad con Vercel (ORDEN-ALAN-WEB-2, D-14).
 * - Cada archivo: máximo 5 MB (regla de la API).
 * - Petición completa: máximo 4 MB (Vercel corta en 4.5 MB con 413).
 */

export const LIMITE_ARCHIVO_BYTES = 5 * 1024 * 1024;
export const LIMITE_PETICION_BYTES = 4 * 1024 * 1024;

export const MENSAJE_LIMITE_ARCHIVO =
  'Uno de los archivos supera el máximo permitido (5 MB). Sube un archivo más liviano.';

export const MENSAJE_LIMITE_PETICION =
  'Los archivos pesan demasiado juntos (máximo 4 MB). Sube un PDF más liviano o una foto más pequeña.';

export function validarArchivosPeticion(archivos: Array<File | null | undefined>): string | null {
  let total = 0;
  for (const archivo of archivos) {
    if (!archivo) continue;
    if (archivo.size > LIMITE_ARCHIVO_BYTES) {
      return MENSAJE_LIMITE_ARCHIVO;
    }
    total += archivo.size;
  }
  if (total > LIMITE_PETICION_BYTES) {
    return MENSAJE_LIMITE_PETICION;
  }
  return null;
}
