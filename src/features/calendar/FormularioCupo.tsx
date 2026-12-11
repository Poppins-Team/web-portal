import React, { useState } from 'react';
import { ApiError, getErrorMessage } from '@/lib/api';
import { esCancelado } from '@/repositories';
import { showToast } from '@/utils/toast';
import { addDays, parseLocalDate, toISODate } from '@/utils/dates';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';
import { errorMotivo } from '@/features/admin/gestion/motivo';
import { useEnBackoffice, useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';

export interface DatosCupo {
  id: string | null;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
}

/** Los 409 y 400 de los cupos (BACKEND-3 G4), en palabras simples. */
const MENSAJES: Record<string, string> = {
  duplicate_slot: 'Ya hay un cupo en esa franja. Cambia la hora o edita el cupo que ya existe.',
  slot_has_bookings: 'Este cupo ya tiene reservas: no se puede borrar ni cambiar de horario. Sí puedes cambiar la capacidad.',
  slot_in_past: 'Esa fecha y hora ya pasaron. Escoge una franja que todavía no haya empezado.',
};

const mensajeCupo = (err: unknown, porDefecto: string): string =>
  (err instanceof ApiError && MENSAJES[err.codigo]) || getErrorMessage(err, porDefecto);

function validar(f: DatosCupo): string | null {
  if (!f.date || !f.startTime || !f.endTime) return 'Completa la fecha y las horas del cupo.';
  if (f.endTime <= f.startTime) return 'La hora de fin debe ser posterior a la de inicio.';
  if (!Number.isInteger(f.capacity) || f.capacity < 1 || f.capacity > 50) {
    return 'La capacidad debe ser un número entero entre 1 y 50.';
  }
  return null;
}

interface FormularioCupoProps {
  cupo: DatosCupo;
  soloLectura: boolean;
  /** Después de guardar o borrar: recargar la agenda o la lista. */
  onCambio: () => void | Promise<void>;
  onCerrar: () => void;
}

/**
 * Formulario único del cupo (Y4): lo usan la agenda del portal y la sección de cupos del backoffice. Crear, editar y
 * borrar; en el backoffice lleva el motivo. Si la API devuelve `advertencia` (la capacidad supera al personal que se
 * puede asignar), el cupo se guarda igual y el aviso queda a la vista antes de cerrar.
 */
export const FormularioCupo: React.FC<FormularioCupoProps> = ({ cupo, soloLectura, onCambio, onCerrar }) => {
  const { cupos } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const [form, setForm] = useState({ ...cupo, repeatWeeks: 1 });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [registro, setRegistro] = useState<string[]>([]);
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);

  /** En el backoffice el motivo se escribe aquí mismo (patrón de Y1) y sirve para todas las semanas que se repitan. */
  const motivoListo = (): string | undefined | false => {
    if (!enBackoffice) return undefined;
    const problema = errorMotivo(motivo);
    setErrorDelMotivo(problema);
    return problema ? false : motivo.trim();
  };

  const guardar = async () => {
    const invalido = validar(form);
    if (invalido) {
      setError(invalido);
      return;
    }
    const m = motivoListo();
    if (m === false) return;
    setGuardando(true);
    setError(null);
    setAdvertencias([]);
    try {
      if (form.id) {
        const res = await cupos.updateSlot(
          form.id,
          { date: form.date, startTime: form.startTime, endTime: form.endTime, capacity: form.capacity },
          m
        );
        await onCambio();
        if (res.advertencia) setAdvertencias([res.advertencia]);
        else {
          showToast('Cupo actualizado.', 'success');
          onCerrar();
        }
      } else {
        // "Repetir cada semana": mismo POST una vez por semana; se informa el resultado de cada uno.
        const semanas = Math.max(1, Math.min(12, Math.floor(form.repeatWeeks) || 1));
        const log: string[] = [];
        const avisos: string[] = [];
        let fallo = false;
        for (let i = 0; i < semanas; i++) {
          const date = toISODate(addDays(parseLocalDate(form.date), i * 7));
          try {
            const res = await cupos.createSlot({ date, startTime: form.startTime, endTime: form.endTime, capacity: form.capacity }, m);
            log.push(`${date}: cupo creado`);
            if (res.advertencia) avisos.push(semanas > 1 ? `${date}: ${res.advertencia}` : res.advertencia);
          } catch (err) {
            if (esCancelado(err)) return;
            fallo = true;
            log.push(`${date}: ${mensajeCupo(err, 'No se pudo crear el cupo')}`);
          }
        }
        await onCambio();
        setAdvertencias(avisos);
        if (semanas > 1 || fallo) setRegistro(log);
        if (!fallo && avisos.length === 0) {
          showToast(semanas > 1 ? `${semanas} cupos creados.` : 'Cupo creado.', 'success');
          onCerrar();
        } else if (fallo && semanas === 1) {
          setRegistro([]);
          setError(log[0].replace(/^[^:]+: /, ''));
        } else if (!fallo) {
          // Creado con advertencia: ya no es un alta, para no repetirla al volver a pulsar.
          setForm((f) => ({ ...f, repeatWeeks: 1 }));
        }
      }
    } catch (err) {
      if (!esCancelado(err)) setError(mensajeCupo(err, 'No se pudo guardar el cupo.'));
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async () => {
    if (!form.id) return;
    const m = motivoListo();
    if (m === false) return;
    setGuardando(true);
    setError(null);
    try {
      await cupos.deleteSlot(form.id, m);
      showToast('Cupo eliminado.', 'success');
      await onCambio();
      onCerrar();
    } catch (err) {
      if (!esCancelado(err)) setError(mensajeCupo(err, 'No se pudo eliminar el cupo.'));
    } finally {
      setGuardando(false);
    }
  };

  const creadoConAviso = !form.id && advertencias.length > 0 && !error;

  return (
    <form
      aria-label={form.id ? 'Editar cupo' : 'Abrir cupo'}
      onSubmit={(e) => {
        e.preventDefault();
        void guardar();
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}
    >
      {error && (
        <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, border: '1px solid #f2c9c9' }}>
          {error}
        </div>
      )}
      {advertencias.length > 0 && (
        <div role="status" style={{ padding: '10px 12px', background: '#fff8ec', color: '#7a4b00', borderRadius: 10, border: '1px solid #f0d9a8' }}>
          <strong>El cupo se guardó, con un aviso:</strong>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {advertencias.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <div style={{ marginTop: 4 }}>Puedes dejarlo así o bajar la capacidad.</div>
        </div>
      )}
      <label>
        Fecha
        <input type="date" className="fselect" style={{ width: '100%' }} value={form.date} disabled={soloLectura || creadoConAviso}
          onChange={(e) => setForm({ ...form, date: e.target.value })} />
      </label>
      <div style={{ display: 'flex', gap: 10 }}>
        <label style={{ flex: 1 }}>
          Inicio
          <input type="time" className="fselect" style={{ width: '100%' }} value={form.startTime} disabled={soloLectura || creadoConAviso}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
        </label>
        <label style={{ flex: 1 }}>
          Fin
          <input type="time" className="fselect" style={{ width: '100%' }} value={form.endTime} disabled={soloLectura || creadoConAviso}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
        </label>
      </div>
      <label>
        Capacidad (servicios simultáneos, 1 a 50)
        <input type="number" min={1} max={50} className="fselect" style={{ width: '100%' }} value={form.capacity} disabled={soloLectura || creadoConAviso}
          onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
      </label>
      {!form.id && !creadoConAviso && !soloLectura && (
        <label>
          Repetir cada semana por (semanas)
          <input type="number" min={1} max={12} className="fselect" style={{ width: '100%' }} value={form.repeatWeeks}
            onChange={(e) => setForm({ ...form, repeatWeeks: Number(e.target.value) })} />
        </label>
      )}
      {registro.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 18 }} className="proto-muted">
          {registro.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {enBackoffice && !soloLectura && !creadoConAviso && (
        <CampoMotivo id={`cupo-motivo-${form.id ?? 'nuevo'}`} valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />
      )}
      <div style={{ display: 'flex', gap: 8, width: '100%' }}>
        {form.id && !soloLectura && (
          <button type="button" className="tbtn dg" disabled={guardando} onClick={() => void borrar()}>
            Eliminar
          </button>
        )}
        <button type="button" className="tbtn" style={{ marginLeft: 'auto' }} onClick={onCerrar}>
          Cerrar
        </button>
        {!soloLectura && !creadoConAviso && (
          <button type="submit" className="tbtn pri" disabled={guardando}>
            {guardando ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Crear cupo'}
          </button>
        )}
      </div>
    </form>
  );
};
