import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CalendarRange, CircleAlert, Clock, Trash2, Users } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { availabilityRepository } from '@/repositories';
import type { AgendaSlot } from '@/types';
import { cn } from '@/utils/cn';
import { hora12, fechaLarga } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { DIAS, indiceSemana } from './calendarioCupos';
import { mensajeCupo } from './mensajesCupo';

interface PanelEditarCupoProps {
  cupo: AgendaSlot;
  /** Empresa suspendida: se ve el cupo, pero no se cambia ni se borra. */
  soloLectura: boolean;
  onClose: () => void;
  /** Después de guardar o borrar: recargar la agenda. */
  onCambio: () => void | Promise<void>;
}

/**
 * M04-P03 · «Editar cupo»: fecha, horario y capacidad de una franja (`PATCH /empresa/cupos/{id}`), las reservas que ya
 * tiene y «Eliminar cupo» (`DELETE /empresa/cupos/{id}`) solo si no tiene ninguna. La capacidad no puede bajar de las
 * reservas que ya hay.
 */
export const PanelEditarCupo: React.FC<PanelEditarCupoProps> = ({ cupo, soloLectura, onClose, onCambio }) => {
  const idFecha = useId();
  const idInicio = useId();
  const idFin = useId();
  const idCap = useId();
  const ocupados = cupo.occupied;
  const minimo = Math.max(ocupados, 1);
  const sinReservas = ocupados === 0 && cupo.bookings.length === 0;

  const [fecha, setFecha] = useState(cupo.date);
  const [ini, setIni] = useState(cupo.startTime);
  const [fin, setFin] = useState(cupo.endTime);
  const [cap, setCap] = useState(String(cupo.capacity));
  const [errFin, setErrFin] = useState(false);
  const [errCap, setErrCap] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [pidiendoBorrar, setPidiendoBorrar] = useState(false);

  const guardar = async (): Promise<boolean> => {
    setError(null);
    const capNum = Number(cap);
    if (fin <= ini) {
      setErrFin(true);
      showToast('La hora de fin debe ser posterior a la de inicio.', 'error');
      return false;
    }
    if (!(Number.isInteger(capNum) && capNum >= minimo && capNum <= 50)) {
      setErrCap(true);
      showToast(`La capacidad va de ${minimo} a 50.`, 'error');
      return false;
    }
    const cambioHorario = fecha !== cupo.date || ini !== cupo.startTime || fin !== cupo.endTime;
    const cambioCapacidad = capNum !== cupo.capacity;
    if (!cambioHorario && !cambioCapacidad) {
      showToast('No hay cambios que guardar.', 'info');
      return true;
    }
    try {
      // Si solo cambia la capacidad no se manda el horario: un cupo con reservas no admite cambiarlo.
      const res = await availabilityRepository.updateSlot(
        cupo.id,
        cambioHorario ? { date: fecha, startTime: ini, endTime: fin, capacity: capNum } : { capacity: capNum }
      );
      showToast('Guardamos el cupo.', 'success');
      if (res.advertencia) showToast(res.advertencia, 'warning');
      await onCambio();
      return true;
    } catch (err) {
      setError(mensajeCupo(err, 'No se pudo guardar el cupo.'));
      return false;
    }
  };

  const eliminar = async () => {
    setBorrando(true);
    try {
      await availabilityRepository.deleteSlot(cupo.id);
      showToast('Eliminamos el cupo.', 'success');
      setPidiendoBorrar(false);
      await onCambio();
      onClose();
    } catch (err) {
      setPidiendoBorrar(false);
      setError(mensajeCupo(err, 'No se pudo eliminar el cupo.'));
    } finally {
      setBorrando(false);
    }
  };

  return (
    <>
      <Drawer
        isOpen
        onClose={onClose}
        title="Editar cupo"
        description={`${DIAS[indiceSemana(cupo.date)]} ${fechaLarga(cupo.date)} · ${ocupados} de ${cupo.capacity} ocupados`}
        icon={<CalendarRange />}
        confirmLabel="Guardar cupo"
        onConfirm={guardar}
        readOnly={soloLectura}
        footLeft={
          !soloLectura && sinReservas ? (
            <button type="button" className="btn dg" onClick={() => setPidiendoBorrar(true)}>
              <Trash2 className="i14" />
              Eliminar cupo
            </button>
          ) : undefined
        }
      >
        <div className="dsec">
          <Clock className="i14" />
          Franja
        </div>
        <div className="field">
          <label htmlFor={idFecha}>Fecha</label>
          <input
            id={idFecha}
            className="inp"
            name="fecha"
            type="date"
            value={fecha}
            required
            disabled={soloLectura}
            onChange={(e) => setFecha(e.target.value)}
          />
        </div>
        <div className="frow">
          <div className="field">
            <label htmlFor={idInicio}>Inicio</label>
            <input
              id={idInicio}
              className="inp"
              name="ini"
              type="time"
              value={ini}
              required
              disabled={soloLectura}
              onChange={(e) => {
                setIni(e.target.value);
                setErrFin(false);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor={idFin}>Fin</label>
            <input
              id={idFin}
              className={cn('inp', errFin && 'err')}
              name="fin"
              type="time"
              value={fin}
              required
              disabled={soloLectura}
              onChange={(e) => {
                setFin(e.target.value);
                setErrFin(false);
              }}
            />
          </div>
        </div>

        <div className="dsec">
          <Users className="i14" />
          Capacidad
        </div>
        <div className="field">
          <label htmlFor={idCap}>
            Servicios a la vez <span className="hint">de {minimo} a 50</span>
          </label>
          <input
            id={idCap}
            className={cn('inp', errCap && 'err')}
            name="cap"
            type="number"
            value={cap}
            min={minimo}
            max={50}
            required
            disabled={soloLectura}
            onChange={(e) => {
              setCap(e.target.value);
              setErrCap(false);
            }}
          />
          <span className="help">
            {ocupados
              ? `Ya hay ${ocupados} ${ocupados === 1 ? 'reserva' : 'reservas'} en este cupo: la capacidad no puede bajar de ahí.`
              : 'Si la capacidad supera al personal disponible, el sistema te avisa.'}
          </span>
        </div>

        {cupo.bookings.length > 0 && (
          <div className="sumbox">
            <b>Reservas en este cupo</b>
            <ul className="rules" style={{ margin: '6px 0 0' }}>
              {cupo.bookings.map((r) => (
                <li key={r.id}>
                  <CalendarDays className="i14" />
                  <Link className="mono" to={`/empresa/reservas/${r.id}`} title="Ver la reserva" style={{ color: 'var(--tang)', fontWeight: 600 }}>{r.code}</Link> · {hora12(r.time)} · {r.staffName ?? 'Sin personal'}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="ferr" id="drw-err" role="alert" hidden={!error}>
          <CircleAlert className="i14" />
          {error}
        </div>
      </Drawer>

      <ConfirmDialog
        isOpen={pidiendoBorrar}
        title="Eliminar el cupo"
        description="El cupo no tiene reservas. Los hogares dejan de verlo para reservar."
        confirmLabel="Eliminar cupo"
        variant="danger"
        icon={<Trash2 />}
        isLoading={borrando}
        onConfirm={() => void eliminar()}
        onCancel={() => setPidiendoBorrar(false)}
      />
    </>
  );
};
