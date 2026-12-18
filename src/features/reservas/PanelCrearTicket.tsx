import React, { useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { bookingRepository, companyTicketRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { fechaCorta } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import type { CompanyTicket, TicketType } from '@/types';

const TIPOS: TicketType[] = ['problema_servicio', 'cobro_incorrecto', 'cancelacion', 'calidad', 'otro', 'solicitud_categoria'];
const DESCRIPCION_MAX: number = RESTRICCIONES['POST /empresa/tickets'].campos.descripcion.maxLargo;

interface OpcionReserva {
  id: string;
  etiqueta: string;
}

interface Props {
  /** La reserva desde la que se abre el panel: llega elegida y el tipo parte en «Problema con el servicio». */
  reserva?: { id: string; codigo: string };
  onClose: () => void;
  onCreado: (ticket: CompanyTicket) => void;
}

/**
 * M03-P02 · «Crear ticket de soporte» de la empresa (`POST /empresa/tickets`). La prioridad la calcula el sistema según
 * el tipo; la reserva es opcional y se escoge entre las de la empresa. Se monta solo mientras está abierto.
 */
export const PanelCrearTicket: React.FC<Props> = ({ reserva, onClose, onCreado }) => {
  const [tipo, setTipo] = useState<TicketType>(reserva ? 'problema_servicio' : 'otro');
  const [idReserva, setIdReserva] = useState(reserva?.id ?? '');
  const [descripcion, setDescripcion] = useState('');
  const [reservas, setReservas] = useState<OpcionReserva[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    bookingRepository
      .list({ status: 'todas', limite: 50 })
      .then((res) => {
        if (!vigente) return;
        setReservas(res.items.map((b) => ({ id: b.id, etiqueta: `${b.code} · ${b.serviceName} · ${fechaCorta(fechaSD(b.startsAt))}` })));
      })
      .catch(() => vigente && setReservas([]));
    return () => {
      vigente = false;
    };
  }, []);

  // La reserva de la que se viene siempre es escogible, aunque no entre en las 50 más recientes.
  const opciones = reserva && !reservas.some((r) => r.id === reserva.id) ? [{ id: reserva.id, etiqueta: reserva.codigo }, ...reservas] : reservas;

  const crear = async (): Promise<boolean> => {
    setError(null);
    try {
      const ticket = await companyTicketRepository.create({ tipo, descripcion, idReserva: idReserva || undefined });
      onCreado(ticket);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el ticket.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Crear ticket de soporte"
      description="La prioridad la calcula el sistema según el tipo de solicitud"
      icon={<LifeBuoy />}
      confirmLabel="Crear ticket"
      onConfirm={crear}
    >
      <div className="field">
        <label>Tipo de solicitud</label>
        <select className="inp" name="tipo" required value={tipo} onChange={(e) => setTipo(e.target.value as TicketType)}>
          {TIPOS.map((t) => (
            <option key={t} value={t}>
              {TICKET_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>
          Reserva <span className="hint">opcional</span>
        </label>
        <select className="inp" name="res" value={idReserva} onChange={(e) => setIdReserva(e.target.value)}>
          <option value="">Sin reserva</option>
          {opciones.map((r) => (
            <option key={r.id} value={r.id}>
              {r.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Descripción</label>
        <textarea
          className="inp"
          name="desc"
          required
          maxLength={DESCRIPCION_MAX}
          placeholder="Describe el inconveniente o la consulta…"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
