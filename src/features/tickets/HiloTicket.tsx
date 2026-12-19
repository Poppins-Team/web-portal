import React from 'react';
import { cn } from '@/utils/cn';
import { fechaHoraSD } from '@/utils/formato';
import type { TicketMessage } from '@/types';

/** La conversación de un ticket (M13): los mensajes del lado que mira van a la derecha. */
export const MensajesTicket: React.FC<{
  mensajes: TicketMessage[];
  propio: TicketMessage['author'];
  autores: Record<TicketMessage['author'], string>;
}> = ({ mensajes, propio, autores }) => (
  <div className="msgs">
    {mensajes.map((m) => (
      <div key={m.id} className={cn('msg', m.author === propio && 'me')}>
        <div className="w">
          {autores[m.author]} · {fechaHoraSD(m.timestamp)}
        </div>
        <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</div>
      </div>
    ))}
  </div>
);
