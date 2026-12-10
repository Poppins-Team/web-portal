import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { staffRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/utils/format';
import { STATUS_LABELS } from '@/utils/metrics';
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

interface Props {
  accion: AccionCuenta | null;
  persona: { id: string; name: string } | null;
  /** Se llama tras el cambio, con el texto para el aviso. */
  alTerminar: (mensaje: string) => void;
  alCancelar: () => void;
}

/**
 * Suspender, reactivar o eliminar al personal con confirmación (regla 2 de la orden). DEC-05: si tiene
 * reservas vivas, la API responde 409 `staff_has_assignments` con la lista; el diálogo la muestra y pide
 * reasignarlas o cancelarlas primero (la empresa no puede forzar).
 */
export const DialogoCuentaPersonal: React.FC<Props> = ({ accion, persona, alTerminar, alCancelar }) => {
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reservas, setReservas] = useState<ReservaAsignada[] | null>(null);

  const cerrar = () => {
    setError(null);
    setReservas(null);
    alCancelar();
  };

  const confirmar = async () => {
    if (!accion || !persona) return;
    setOcupado(true);
    setError(null);
    setReservas(null);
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
      if (lista) setReservas(lista);
      else setError(getErrorMessage(err, 'No se pudo completar la acción.'));
    } finally {
      setOcupado(false);
    }
  };

  if (!accion || !persona) return null;
  const textos = TEXTOS[accion];

  return (
    <ConfirmDialog
      isOpen
      title={`${textos.titulo} ${persona.name}`}
      description={textos.efecto}
      confirmLabel={reservas ? 'Intentar de nuevo' : textos.boton}
      variant={accion === 'reactivar' ? 'primary' : 'danger'}
      isLoading={ocupado}
      onConfirm={confirmar}
      onCancel={cerrar}
    >
      {reservas && (
        <div role="alert" style={{ marginTop: 10, fontSize: 12.5 }} data-testid="reservas-asignadas">
          <strong>Tiene {reservas.length === 1 ? '1 reserva asignada' : `${reservas.length} reservas asignadas`}.</strong>{' '}
          Reasígnalas a otra persona o cancélalas antes de {accion === 'eliminar' ? 'eliminarla' : 'suspenderla'}.
          <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
            {reservas.map((r) => (
              <li key={r.codigo}>
                {r.codigo} · {STATUS_LABELS[r.estado as BookingStatus] ?? r.estado} · {formatDateTime(r.fecha)}
              </li>
            ))}
          </ul>
          <button type="button" className="tbtn" onClick={() => navigate('/empresa/reservas')}>
            Ir a Reservas
          </button>
        </div>
      )}
      {error && (
        <div role="alert" style={{ marginTop: 10, color: '#a8071a', fontSize: 12.5 }}>
          {error}
        </div>
      )}
    </ConfirmDialog>
  );
};
