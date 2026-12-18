import { Building2, CalendarRange, Sparkles, UserCog, Users } from 'lucide-react';
import type { TonoInsignia } from '@/components/ui/estadosInsignia';

/** M08 · Textos y reglas que comparten la lista, el perfil y la gestión de empresas. */

/** RNC: 9 u 11 dígitos, sin guiones (`restricciones.ts`: `POST /admin/empresas`). */
export const PATRON_RNC = '^(\\d{9}|\\d{11})$';
/** Teléfono de contacto (`^\+?[0-9 ()-]{7,20}$` del contrato). */
export const PATRON_TELEFONO_EMPRESA = '^\\+?[0-9 ()-]{7,20}$';
export const LARGO_DESCRIPCION_EMPRESA = 500;

/** Colores de los cuadros de iniciales del prototipo; la API no manda color, se elige uno estable por empresa. */
const COLORES_EMPRESA = ['#720026', '#B9481B', '#2F5E8C', '#2E7D4F', '#6E5F5B', '#9A5B00'] as const;

export function colorEmpresa(id: string): string {
  let suma = 0;
  for (let i = 0; i < id.length; i += 1) suma = (suma + id.charCodeAt(i) * (i + 1)) % 9973;
  return COLORES_EMPRESA[suma % COLORES_EMPRESA.length];
}

/** Secciones de «Gestionar empresa» (`SECCIONES` del prototipo): clave de la ruta, texto y capacidad que pide la sección. */
export const SECCIONES_GESTION = [
  { clave: 'datos', etiqueta: 'Datos, logo y zonas', icono: Building2 },
  { clave: 'servicios', etiqueta: 'Servicios y adicionales', icono: Sparkles },
  { clave: 'cupos', etiqueta: 'Cupos', icono: CalendarRange },
  { clave: 'personal', etiqueta: 'Personal', icono: Users },
  { clave: 'responsables', etiqueta: 'Responsables', icono: UserCog },
] as const;

export type SeccionGestion = (typeof SECCIONES_GESTION)[number]['clave'];

export const esSeccionGestion = (valor: string): valor is SeccionGestion => SECCIONES_GESTION.some((s) => s.clave === valor);

/** Estado de la verificación del personal o de la empresa → insignia. */
export const TONO_RESPONSABLE: Record<string, readonly [string, TonoInsignia]> = {
  activo: ['Activo', 'ok'],
  invitado: ['Invitado', 'info'],
  suspendido: ['Suspendido', 'bad'],
};

/** Texto del diálogo de la suspensión y de sus avisos. */
export const AVISO_CORREO_RESPONSABLE = 'La empresa se creó, pero el correo al responsable no salió. Pídele que use «Olvidé mi contraseña»';
