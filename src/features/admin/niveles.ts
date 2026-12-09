import type { AdminRole } from './types';

/** Nombre de cada nivel de administrador para la persona (no dice qué puede hacer: eso viene de `GET /yo`). */
export const NIVEL_ETIQUETA: Record<AdminRole, string> = {
  superadmin: 'Superadmin',
  operaciones: 'Operaciones',
  soporte: 'Soporte',
  finanzas: 'Finanzas',
};
