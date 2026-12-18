import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Play, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { staffRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import type { BookingStatus } from '@/types';
import { reservasDelConflicto, type ReservaAsignada } from './conflictos';

export type AccionCuenta = 'suspender' | 'reactivar' | 'eliminar';

const TEXTOS: Record<AccionCuenta, { titulo: string; efecto: string; boton: string }> = {
  suspender: {
    titulo: 'Suspender a',
    efecto: 'No podrá entrar a la app ni recibir reservas hasta que la reactives.',
    boton: 'Suspender',
  },
  reactivar: {
    titulo: 'Reactivar a',
    efecto: 'Vuelve a entrar a la app y, si está verificada y disponible, a recibir reservas.',
    boton: 'Reactivar',
  },
  eliminar: {
    titulo: 'Eliminar a',
    efecto:
      'Se borra su cuenta. Si ya hizo servicios, sus datos personales se anonimizan y el historial de reservas se conserva. No se puede deshacer.',
    boton: 'Eliminar',
  },
};

const nombreEstado = (estado: string): string => ESTADO_RESERVA[estado as BookingStatus]?.[0] ?? estado;

interface Props {
  accion: AccionCuenta | null;
  persona: { id: string; name: string } | null;
  /**
   * Reservas vivas que la ficha ya conoce. Si las hay, «Suspender» las muestra desde el principio (M06-P03) y manda a
   * sus reservas sin llamar a la API; si no, la API decide y, con 409, el diálogo muestra la lista que ella entrega.
   */
  vivas?: ReservaAsignada[];
  /** Se llama tras el cambio, con el texto para el aviso. */
  alTerminar: (mensaje: string) => void;
  alCancelar: () => void;
  /** «Ir a sus reservas»; por defecto, la bandeja de Reservas. */
  alIrAReservas?: () => void;
}

/**
 * M06-P03 y M06-P04 · Suspender, reactivar o eliminar al personal con confirmación. DEC-05: con reservas vivas la
 * empresa no puede forzar; el diálogo pide reasignarlas o cancelarlas primero y lleva a las reservas de la persona.
 */
export const DialogoCuentaPersonal: React.FC<Props> = ({ accion, persona, vivas, alTerminar, alCancelar, alIrAReservas }) => {
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [delServidor, setDelServidor] = useState<ReservaAsignada[] | null>(null);

  const cerrar = () => {
    setError(null);
    setDelServidor(null);
    alCancelar();
  };

  if (!accion || !persona) return null;
  const textos = TEXTOS[accion];
  const conocidas = accion === 'suspender' && vivas && vivas.length > 0 ? vivas : null;
  const reservas = delServidor ?? conocidas;

  const confirmar = async () => {
    if (reservas) {
      cerrar();
      (alIrAReservas ?? (() => navigate('/empresa/reservas')))();
      return;
    }
    setOcupado(true);
    setError(null);
    try {
      if (accion === 'suspender') {
        await staffRepository.suspend(persona.id);
        alTerminar(`${persona.name} quedó suspendida.`);
      } else if (accion === 'reactivar') {
        await staffRepository.reactivate(persona.id);
        alTerminar(`${persona.name} vuelve a estar activa.`);
      } else {
        const resultado = await staffRepository.remove(persona.id);
        alTerminar(
          resultado === 'anonimizado'
            ? `Eliminamos la cuenta de ${persona.name}; sus datos quedaron anonimizados en el historial.`
            : `Eliminamos la cuenta de ${persona.name}.`
        );
      }
    } catch (err) {
      const lista = reservasDelConflicto(err);
      if (lista) setDelServidor(lista);
      else setError(getErrorMessage(err, 'No se pudo completar la acción.'));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      title={`${textos.titulo} ${persona.name}`}
      description={
        reservas ? (
          <>
            <b style={{ color: 'var(--ink)' }}>Tiene {reservas.length === 1 ? '1 reserva asignada' : `${reservas.length} reservas asignadas`}.</b>{' '}
            Reasígnalas a otra persona o cancélalas antes de {accion === 'eliminar' ? 'eliminarla' : 'suspenderla'}.
          </>
        ) : (
          textos.efecto
        )
      }
      confirmLabel={reservas ? 'Ir a sus reservas' : textos.boton}
      variant={accion === 'reactivar' ? 'primary' : 'danger'}
      icon={accion === 'reactivar' ? <Play /> : accion === 'eliminar' ? <Trash2 /> : undefined}
      isLoading={ocupado}
      onConfirm={() => void confirmar()}
      onCancel={cerrar}
    >
      {reservas || error ? (
        <>
          {reservas && (
            <ul className="rules" style={{ color: 'var(--ink)' }} data-testid="reservas-asignadas">
              {reservas.map((r) => (
                <li key={r.codigo}>
                  <CalendarDays className="i14" />
                  <b className="mono">{r.codigo}</b> · {nombreEstado(r.estado)} · {fechaHoraDeReserva(r.fecha)}
                </li>
              ))}
            </ul>
          )}
          {error && (
            <div className="ferr" role="alert">
              {error}
            </div>
          )}
        </>
      ) : null}
    </ConfirmDialog>
  );
};
