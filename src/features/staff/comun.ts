import type { BookingStatus, StaffAvailability, StaffVerificationStatus } from '@/types';
import type { TonoInsignia } from '@/components/ui/estadosInsignia';

/** Disponibilidad del personal tal como la nombra el fragmento (M06). */
export const DISPONIBILIDAD: Record<StaffAvailability, string> = {
  disponible: 'Disponible',
  no_disponible: 'No disponible',
  vacaciones: 'De vacaciones',
};

/** Verificación: texto y color de la insignia (`VER` del prototipo). */
export const VERIFICACION: Record<StaffVerificationStatus, readonly [string, TonoInsignia]> = {
  aprobada: ['Aprobada', 'ok'],
  pendiente: ['Pendiente', 'warn'],
  rechazada: ['Rechazada', 'bad'],
};

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Reservas que impiden suspender o eliminar al personal (DEC-05): las que siguen vivas. */
export const ESTADOS_VIVOS: BookingStatus[] = ['confirmada', 'en_camino', 'en_ejecucion'];

export const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
/** Al menos 8 caracteres, con letras y números (el mismo patrón del fragmento y de `restricciones.ts`). */
export const PATRON_CLAVE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
/** Texto de ayuda de cada selector de documento (la API rechaza lo que pase de 5 MB). */
export const AYUDA_ARCHIVO = 'PDF, JPG o PNG · hasta 5 MB';

/** «Los Frailes · Santo Domingo Este». */
export const zonaTexto = (zona: { zone: string; province: string }): string => `${zona.zone} · ${zona.province}`;
