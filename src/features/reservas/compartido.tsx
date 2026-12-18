import React from 'react';
import { Flag } from 'lucide-react';
import type { BookingStatus } from '@/types';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { PastillaHero } from '@/components/ui/Hero';
import type { Hito } from './formato';

type TonoPastilla = 'ok' | 'warn' | 'bad' | 'neu';

const TONO_PASTILLA: Record<BookingStatus, TonoPastilla> = {
  agendada: 'neu',
  confirmada: 'neu',
  en_camino: 'warn',
  en_ejecucion: 'warn',
  completada: 'ok',
  cancelada: 'bad',
};

/** Las pastillas del encabezado de la reserva: su estado y, si el servidor la marcó, «Requiere revisión». */
export const PastillasReserva: React.FC<{ estado: BookingStatus; requiereRevision: boolean }> = ({ estado, requiereRevision }) => (
  <>
    <PastillaHero tono={TONO_PASTILLA[estado]}>{ESTADO_RESERVA[estado][0]}</PastillaHero>
    {requiereRevision && (
      <PastillaHero tono="bad" icono={<Flag className="i14" />}>
        Requiere revisión
      </PastillaHero>
    )}
  </>
);

/** La cronología de la reserva (`ul.tl`). */
export const Cronologia: React.FC<{ hitos: Array<Omit<Hito, 'titulo'> & { titulo: React.ReactNode }> }> = ({ hitos }) => (
  <ul className="tl">
    {hitos.map(({ clave, titulo, fecha, icono: Icono }) => (
      <li key={clave}>
        <span className="dotc">
          <Icono />
        </span>
        <div>
          <div className="t">{titulo}</div>
          <div className="s">{fecha}</div>
        </div>
      </li>
    ))}
  </ul>
);
