import React from 'react';
import { AlarmClock, AlarmClockOff } from 'lucide-react';
import { fechaHoraSD } from '@/utils/formato';
import type { TicketStatus } from '../types';

/** La misma ventana de «por vencer» que el filtro del servidor (`SLA_WARNING_HOURS`). */
const HORAS_POR_VENCER = 4;

/** Vencimiento del SLA: vencido, por vencer (menos de 4 horas) o con tiempo. Un ticket resuelto no vence. */
export const SlaTicket: React.FC<{ vence: string | null; estado: TicketStatus }> = ({ vence, estado }) => {
  if (!vence) return <span className="sla ok">Sin SLA</span>;
  const faltan = new Date(vence).getTime() - Date.now();
  const abierto = estado !== 'resuelto';
  const vencido = abierto && faltan < 0;
  const pronto = abierto && !vencido && faltan < HORAS_POR_VENCER * 3_600_000;
  const Icono = vencido ? AlarmClockOff : AlarmClock;
  return (
    <span className={`sla ${vencido ? 'v' : pronto ? 'p' : 'ok'}`}>
      <Icono className="i14" />
      {vencido ? 'Vencido' : 'Vence'} {fechaHoraSD(vence)}
    </span>
  );
};
