/** Ayudas comunes de los mapeadores (solo formato; sin cálculos de negocio). */
import type { StaffRef } from '@/types';

export function nombreCompleto(p: { nombres: string; apellidos: string }): string {
  return `${p.nombres} ${p.apellidos}`.trim();
}

export function refPersonal(
  p: { idPersonal: string; nombres: string; apellidos: string } | null
): StaffRef | null {
  return p ? { id: p.idPersonal, name: nombreCompleto(p) } : null;
}
