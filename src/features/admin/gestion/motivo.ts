import { RESTRICCIONES } from '@/lib/api/restricciones';

/**
 * Motivo de las escrituras del backoffice (ORDEN-CC-BACKEND-3, G1; §3.2 de la ORDEN-ALAN-WEB-5): de 5 a 500
 * caracteres y queda en la bitácora. Los límites salen del contrato (`MotivoAdministrador`).
 */
const REGLA = RESTRICCIONES['DELETE /admin/sectores/{id}'].campos.motivo;
export const MOTIVO_MIN: number = REGLA.minLargo;
export const MOTIVO_MAX: number = REGLA.maxLargo;

/** El error del motivo para la persona, o `null` si sirve. */
export function errorMotivo(texto: string): string | null {
  const largo = texto.trim().length;
  if (largo === 0) return 'Escribe el motivo: queda en la bitácora.';
  if (largo < MOTIVO_MIN) return `El motivo necesita al menos ${MOTIVO_MIN} caracteres.`;
  if (largo > MOTIVO_MAX) return `El motivo admite como máximo ${MOTIVO_MAX} caracteres.`;
  return null;
}
