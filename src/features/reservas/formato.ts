import { BadgeCheck, CheckCheck, CirclePlus, CircleX, MapPinCheck, Navigation, Play, UserCheck, type LucideIcon } from 'lucide-react';
import { fechaSD, horaSD } from '@/utils/dates';
import { fechaCorta, fechaHora, fechaLarga, hora12 } from '@/utils/formato';

/** «18 dic 2026» de un instante, en hora de Santo Domingo. */
export const fechaDeReserva = (instante: string): string => fechaLarga(fechaSD(instante));

/** «10:00 a. m.» de un instante, en hora de Santo Domingo. */
export const horaDeReserva = (instante: string): string => hora12(horaSD(instante));

/** «18 dic 2026 · 10:00 a. m.» */
export const fechaYHoraDeReserva = (instante: string): string => `${fechaDeReserva(instante)} · ${horaDeReserva(instante)}`;

/** «18 dic» de un instante. */
export const fechaCortaDeReserva = (instante: string): string => fechaCorta(fechaSD(instante));

/** «8 dic 2026, 07:20 p. m.» de un instante (los hitos de la cronología). */
export const fechaHoraDeReserva = (instante: string): string => fechaHora(`${fechaSD(instante)}T${horaSD(instante)}`);

export interface Hito {
  clave: string;
  titulo: string;
  fecha: string;
  icono: LucideIcon;
}

export const ICONOS_HITO = {
  creada: CirclePlus,
  asignado: UserCheck,
  recepcion: CheckCheck,
  enCamino: Navigation,
  llegada: MapPinCheck,
  inicio: Play,
  completado: BadgeCheck,
  cancelada: CircleX,
};

/** El enlace a Google Maps con la dirección (la que el contrato entrega a la empresa). */
export const urlMapa = (partes: Array<string | null | undefined>): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(partes.filter(Boolean).join(', '))}`;
