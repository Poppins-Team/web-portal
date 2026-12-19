import React, { useCallback, useId, useRef, useState } from 'react';
import { BadgeCheck, CircleAlert, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { TICKET_PRIORITY_LABELS } from '@/utils/metrics';
import { CampoMotivo } from '../gestion/CampoMotivo';
import { MOTIVO_MIN } from '../gestion/motivo';
import { adminTicketRepo } from '../services';
import type { SupportTicketDetail, TicketKind, TicketPriority } from '../types';
import { PRIORIDADES, tiposDeTicket, useHorasSla } from './comun';

/** `resolucion` en el contrato: de 3 a 4000 caracteres. */
const RESOLUCION_MIN = 3;

interface Props {
  ticket: SupportTicketDetail;
  onCerrar: () => void;
  onHecho: (ticket: SupportTicketDetail) => void;
}

/** `ConfirmDialog` devuelve el foco cuando cambia `onCancel`: se le da siempre la misma función. */
function useEstable(funcion: () => void): () => void {
  const ref = useRef(funcion);
  ref.current = funcion;
  return useCallback(() => ref.current(), []);
}

/** M13-P04 · «Resolver …»: quien abrió el ticket recibe la resolución. */
export const DialogoResolver: React.FC<Props> = ({ ticket, onCerrar, onHecho }) => {
  const id = useId();
  const cerrar = useEstable(onCerrar);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const resolver = async () => {
    if (texto.trim().length < RESOLUCION_MIN) return setError(`Escribe la resolución: al menos ${RESOLUCION_MIN} caracteres.`);
    setEnviando(true);
    try {
      const resuelto = await adminTicketRepo.resolve(ticket.id, texto);
      showToast(`${ticket.code} quedó resuelto.`, 'success');
      onHecho(resuelto);
      cerrar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo resolver el ticket.'));
      setEnviando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<BadgeCheck />}
      title={`Resolver ${ticket.code}`}
      description="Quien abrió el ticket recibe la resolución."
      confirmLabel="Marcar resuelto"
      isLoading={enviando}
      onConfirm={() => void resolver()}
      onCancel={cerrar}
    >
      <div className="field">
        <label htmlFor={id}>
          Resolución <span className="req">*</span>
        </label>
        <textarea
          id={id}
          className={cn('inp', error && 'err')}
          maxLength={4000}
          placeholder="Qué se hizo y en qué quedó."
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setError(null);
          }}
        />
        {error && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            {error}
          </div>
        )}
      </div>
    </ConfirmDialog>
  );
};

/** M13-P07 · «Reabrir …». El contrato exige motivo, así que el diálogo lo pide. */
export const DialogoReabrir: React.FC<Props> = ({ ticket, onCerrar, onHecho }) => {
  const id = useId();
  const cerrar = useEstable(onCerrar);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const reabrir = async () => {
    if (motivo.trim().length < MOTIVO_MIN) return setError(`Escribe el motivo: al menos ${MOTIVO_MIN} caracteres.`);
    setEnviando(true);
    try {
      const abierto = await adminTicketRepo.reopen(ticket.id, motivo.trim());
      showToast(`Reabrimos ${ticket.code}.`, 'success');
      onHecho(abierto);
      cerrar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo reabrir el ticket.'));
      setEnviando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<RotateCcw />}
      title={`Reabrir ${ticket.code}`}
      description="Vuelve a abierto (o en proceso si tiene a alguien asignado) y se borra la resolución."
      confirmLabel="Reabrir"
      isLoading={enviando}
      onConfirm={() => void reabrir()}
      onCancel={cerrar}
    >
      <CampoMotivo
        id={id}
        valor={motivo}
        onCambiar={(v) => {
          setMotivo(v);
          setError(null);
        }}
        error={error}
      />
    </ConfirmDialog>
  );
};

/** M13-P03 · «Tipo y prioridad de …» (`PATCH /admin/tickets/{id}`, con motivo): solo se envía lo que cambió. */
export const PanelTipoPrioridad: React.FC<Props> = ({ ticket, onCerrar, onHecho }) => {
  const horas = useHorasSla();
  const [tipo, setTipo] = useState<TicketKind>(ticket.type);
  const [prioridad, setPrioridad] = useState<TicketPriority>(ticket.priority);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (motivo: string): Promise<boolean> => {
    const type = tipo === ticket.type ? undefined : tipo;
    const priority = prioridad === ticket.priority ? undefined : prioridad;
    if (!type && !priority) {
      setError('Cambia el tipo o la prioridad antes de guardar.');
      return false;
    }
    setError(null);
    setEnviando(true);
    try {
      onHecho(await adminTicketRepo.reclassify(ticket.id, { type, priority }, motivo));
      showToast('Guardamos el tipo y la prioridad.', 'success');
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cambiar el ticket.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  const etiquetaPrioridad = (p: TicketPriority) => {
    if (!horas) return TICKET_PRIORITY_LABELS[p];
    return `${TICKET_PRIORITY_LABELS[p]} · ${horas[p] === null ? 'sin SLA' : `${horas[p]} h`}`;
  };

  return (
    <Drawer
      isOpen
      onClose={onCerrar}
      title={`Tipo y prioridad de ${ticket.code}`}
      description="El vencimiento del SLA se recalcula desde la creación"
      icon={<SlidersHorizontal />}
      motivo
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="field">
        <label htmlFor="tk-tipo">Tipo</label>
        <select id="tk-tipo" className="inp" required value={tipo} onChange={(e) => setTipo(e.target.value as TicketKind)}>
          {tiposDeTicket(ticket.openedBy).map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="tk-prioridad">Prioridad</label>
        <select id="tk-prioridad" className="inp" required value={prioridad} onChange={(e) => setPrioridad(e.target.value as TicketPriority)}>
          {PRIORIDADES.map((p) => (
            <option key={p} value={p}>
              {etiquetaPrioridad(p)}
            </option>
          ))}
        </select>
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
