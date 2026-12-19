import React, { useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { fechaHoraSD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { TICKET_PRIORITY_LABELS } from '@/utils/metrics';
import { usePuede } from '../capacidades';
import { adminBookingRepo, adminTicketRepo } from '../services';
import type { AdminBookingRow, SupportTicketDetail, TicketKind, TicketPriority } from '../types';
import { BuscarDestinatario, type Encontrado } from './BuscarDestinatario';
import { PRIORIDADES, tiposDeTicket } from './comun';

/**
 * M13-P02 · «Nuevo ticket» a nombre de un hogar o de un responsable (`POST /admin/tickets`, con motivo). La persona se busca
 * en el servidor; la reserva es opcional y sale de las de ese hogar o de su empresa.
 */
export const NuevoTicket: React.FC<{ onCerrar: () => void; onCreado: (ticket: SupportTicketDetail) => void }> = ({ onCerrar, onCreado }) => {
  const puede = usePuede();
  const [persona, setPersona] = useState<Encontrado | null>(null);
  const [reservas, setReservas] = useState<AdminBookingRow[] | null>(null);
  const [idReserva, setIdReserva] = useState('');
  const [tipo, setTipo] = useState<TicketKind>('otro');
  const [prioridad, setPrioridad] = useState<TicketPriority>('media');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const verReservas = puede('view_bookings');
  const deEmpresa = persona?.rol === 'responsable';

  useEffect(() => {
    setReservas(null);
    setIdReserva('');
    // Un hogar no abre «Solicitud de categoría».
    if (persona?.rol === 'hogar') setTipo((t) => (t === 'solicitud_categoria' ? 'otro' : t));
    if (!persona || !verReservas) return;
    let vigente = true;
    const filtro = persona.rol === 'hogar' ? { idUsuario: persona.id } : { idEmpresa: persona.idEmpresa ?? undefined };
    adminBookingRepo
      .list({ ...filtro, orden: 'fechaHora', direccion: 'desc', limite: 20 })
      .then((res) => vigente && setReservas(res.items))
      .catch(() => vigente && setReservas([]));
    return () => {
      vigente = false;
    };
  }, [persona, verReservas]);

  const problema = (): string | null => {
    if (!persona) return 'Escoge a nombre de quién se abre.';
    if (deEmpresa && !persona.idEmpresa) return 'Ese responsable no tiene empresa.';
    if (asunto.trim().length < 3) return 'El asunto debe tener al menos 3 caracteres.';
    if (!mensaje.trim()) return 'Escribe el mensaje del ticket.';
    return null;
  };

  const crear = async (motivo: string): Promise<boolean> => {
    const falla = problema();
    setError(falla);
    if (falla || !persona) return false;
    setEnviando(true);
    try {
      const creado = await adminTicketRepo.create(
        {
          onBehalf: deEmpresa ? { kind: 'responsable', managerId: persona.id } : { kind: 'hogar', householdId: persona.id },
          bookingId: idReserva || undefined,
          type: tipo,
          priority: prioridad,
          subject: asunto,
          message: mensaje,
        },
        motivo
      );
      showToast(`Creamos ${creado.code}.`, 'success');
      onCreado(creado);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el ticket.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onCerrar}
      title="Nuevo ticket"
      description="A nombre de un hogar o de un responsable de empresa"
      icon={<LifeBuoy />}
      confirmLabel="Crear ticket"
      motivo
      isLoading={enviando}
      onConfirm={crear}
    >
      <div className="field">
        <label htmlFor="nt-quien">A nombre de</label>
        <BuscarDestinatario id="nt-quien" tipo="hogar_o_responsable" valor={persona} onEscoger={setPersona} />
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="nt-tipo">Tipo</label>
          <select id="nt-tipo" className="inp" required value={tipo} onChange={(e) => setTipo(e.target.value as TicketKind)}>
            {tiposDeTicket(persona?.rol === 'hogar' ? 'hogar' : 'empresa').map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nt-prioridad">Prioridad</label>
          <select id="nt-prioridad" className="inp" required value={prioridad} onChange={(e) => setPrioridad(e.target.value as TicketPriority)}>
            {PRIORIDADES.map((p) => (
              <option key={p} value={p}>
                {TICKET_PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {verReservas && (
        <div className="field">
          <label htmlFor="nt-reserva">
            Reserva <span className="hint">opcional</span>
          </label>
          <select id="nt-reserva" className="inp" value={idReserva} onChange={(e) => setIdReserva(e.target.value)} disabled={Boolean(persona) && reservas === null}>
            <option value="">Sin reserva</option>
            {(reservas ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} · {r.category} · {fechaHoraSD(r.dateTime)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="nt-asunto">Asunto</label>
        <input id="nt-asunto" className="inp" required maxLength={150} value={asunto} onChange={(e) => setAsunto(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="nt-mensaje">Mensaje</label>
        <textarea id="nt-mensaje" className="inp" required maxLength={4000} value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
