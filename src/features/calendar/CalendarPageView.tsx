import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { availabilityRepository, bookingRepository } from '@/repositories';
import type { Agenda, AgendaBooking, AgendaSlot } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { getErrorMessage } from '@/lib/api';
import { useSoloLectura } from '@/store/authStore';
import { useRefresco } from '@/hooks/useRefresco';
import { showToast } from '@/utils/toast';
import {
  DAY_LABELS,
  MONTH_LABELS,
  addDays,
  hoyEnSantoDomingo,
  parseLocalDate,
  startOfWeek,
  toISODate,
} from '@/utils/dates';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';

type ViewMode = 'dia' | 'semana' | 'mes';

const EVT_CLASSES = ['e1', 'e2', 'e3'];

/** Color estable por categoría (solo visual; no clasifica el servicio). */
const evtClass = (category: string) => {
  let h = 0;
  for (const ch of category) h = (h * 31 + ch.charCodeAt(0)) % EVT_CLASSES.length;
  return EVT_CLASSES[h];
};

interface SlotForm {
  id: string | null;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  repeatWeeks: number;
}

interface AssignPlan {
  booking: AgendaBooking;
  staffId: string | null;
  staffName: string | null;
  result?: { ok: boolean; message: string };
}

const rangoVisible = (mode: ViewMode, anchor: Date): { from: string; to: string } => {
  if (mode === 'dia') {
    const d = toISODate(anchor);
    return { from: d, to: d };
  }
  if (mode === 'semana') {
    const start = startOfWeek(anchor);
    return { from: toISODate(start), to: toISODate(addDays(start, 6)) };
  }
  const gridStart = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  return { from: toISODate(gridStart), to: toISODate(addDays(gridStart, 41)) };
};

/**
 * Agenda de la empresa. Pinta los cupos reales de `GET /empresa/agenda` (inicio, fin, capacidad,
 * ocupados, libres y reservas) y permite crear, editar y borrar cupos. Los 409 de la API (cupo con
 * reservas) se muestran con su mensaje.
 */
export const CalendarPageView: React.FC = () => {
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const [mode, setMode] = useState<ViewMode>('semana');
  const [anchor, setAnchor] = useState<Date>(() => parseLocalDate(hoyEnSantoDomingo()));
  const [form, setForm] = useState<SlotForm | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [repeatLog, setRepeatLog] = useState<string[]>([]);
  const [plans, setPlans] = useState<AssignPlan[] | null>(null);
  const [planning, setPlanning] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const range = useMemo(() => rangoVisible(mode, anchor), [mode, anchor]);

  const load = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setLoading(true);
        setError(null);
        setAgenda(await availabilityRepository.getAgenda({ ...range, view: mode }));
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No fue posible cargar la agenda.'));
      } finally {
        setLoading(false);
      }
    },
    [range, mode]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useRefresco(() => void load(true), 60_000, form === null && plans === null);

  const slots = useMemo(() => agenda?.slots ?? [], [agenda]);
  const today = hoyEnSantoDomingo();

  const move = (dir: -1 | 1) => {
    if (mode === 'dia') setAnchor(addDays(anchor, dir));
    else if (mode === 'semana') setAnchor(addDays(anchor, dir * 7));
    else setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1));
  };

  const weekStart = startOfWeek(anchor);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const rangeLabel = (() => {
    if (mode === 'dia') {
      return `${DAY_LABELS[anchor.getDay()]} ${anchor.getDate()} de ${MONTH_LABELS[anchor.getMonth()]}`;
    }
    if (mode === 'semana') {
      const end = weekDays[weekDays.length - 1];
      return `Semana · ${weekStart.getDate()}–${end.getDate()} ${MONTH_LABELS[end.getMonth()].slice(0, 3)}`;
    }
    return `${MONTH_LABELS[anchor.getMonth()]} ${anchor.getFullYear()}`;
  })();

  // ---------- Cupos: crear, editar, borrar ----------
  const openCreate = (date: string, startTime = '08:00', endTime = '10:00') => {
    if (soloLectura) return;
    setFormError(null);
    setRepeatLog([]);
    setForm({ id: null, date, startTime, endTime, capacity: 1, repeatWeeks: 1 });
  };

  const openEdit = (slot: AgendaSlot) => {
    setFormError(null);
    setRepeatLog([]);
    setForm({
      id: slot.id,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      capacity: slot.capacity,
      repeatWeeks: 1,
    });
  };

  const validateForm = (f: SlotForm): string | null => {
    if (!f.date || !f.startTime || !f.endTime) return 'Completa la fecha y las horas del cupo.';
    if (f.endTime <= f.startTime) return 'La hora de fin debe ser posterior a la de inicio.';
    if (!Number.isInteger(f.capacity) || f.capacity < 1 || f.capacity > 50) {
      return 'La capacidad debe ser un número entero entre 1 y 50.';
    }
    return null;
  };

  const saveSlot = async () => {
    if (!form) return;
    const invalid = validateForm(form);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (form.id) {
        await availabilityRepository.updateSlot(form.id, {
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
          capacity: form.capacity,
        });
        showToast('Cupo actualizado.', 'success');
        setForm(null);
      } else {
        // "Repetir cada semana": mismo POST una vez por semana; se informa el resultado de cada uno.
        const weeks = Math.max(1, Math.min(12, Math.floor(form.repeatWeeks) || 1));
        const log: string[] = [];
        let failed = false;
        for (let i = 0; i < weeks; i++) {
          const date = toISODate(addDays(parseLocalDate(form.date), i * 7));
          try {
            await availabilityRepository.createSlot({
              date,
              startTime: form.startTime,
              endTime: form.endTime,
              capacity: form.capacity,
            });
            log.push(`${date}: cupo creado`);
          } catch (err) {
            failed = true;
            log.push(`${date}: ${getErrorMessage(err, 'No se pudo crear el cupo')}`);
          }
        }
        setRepeatLog(log);
        if (!failed) {
          showToast(weeks > 1 ? `${weeks} cupos creados.` : 'Cupo creado.', 'success');
          setForm(null);
        } else if (weeks === 1) {
          setFormError(log[0].replace(/^[^:]+: /, ''));
        }
      }
      await load(true);
    } catch (err) {
      setFormError(getErrorMessage(err, 'No se pudo guardar el cupo.'));
    } finally {
      setSaving(false);
    }
  };

  const deleteSlot = async () => {
    if (!form?.id) return;
    setSaving(true);
    setFormError(null);
    try {
      await availabilityRepository.deleteSlot(form.id);
      showToast('Cupo eliminado.', 'success');
      setForm(null);
      await load(true);
    } catch (err) {
      setFormError(getErrorMessage(err, 'No se pudo eliminar el cupo.'));
    } finally {
      setSaving(false);
    }
  };

  // ---------- Asignar todo (vista previa + una por una) ----------
  const openAssignAll = async () => {
    if (!agenda || agenda.unassigned.length === 0) {
      showToast('No hay reservas sin asignar en este periodo.', 'info');
      return;
    }
    setPlanning(true);
    try {
      const details = await Promise.all(
        agenda.unassigned.map(async (b): Promise<AssignPlan> => {
          try {
            const d = await bookingRepository.getById(b.id);
            const first = d.suggestedStaff[0];
            return { booking: b, staffId: first?.id ?? null, staffName: first?.name ?? null };
          } catch (err) {
            return {
              booking: b,
              staffId: null,
              staffName: null,
              result: { ok: false, message: getErrorMessage(err, 'No se pudo consultar la reserva') },
            };
          }
        })
      );
      setPlans(details);
    } finally {
      setPlanning(false);
    }
  };

  const confirmAssignAll = async () => {
    if (!plans) return;
    setAssigning(true);
    const next = [...plans];
    for (let i = 0; i < next.length; i++) {
      const plan = next[i];
      if (!plan.staffId || plan.result) continue;
      try {
        await bookingRepository.assignStaff(plan.booking.id, plan.staffId);
        next[i] = { ...plan, result: { ok: true, message: `Asignada a ${plan.staffName}` } };
      } catch (err) {
        next[i] = { ...plan, result: { ok: false, message: getErrorMessage(err, 'No se pudo asignar') } };
      }
      setPlans([...next]);
    }
    setAssigning(false);
    await load(true);
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error || !agenda) return <ErrorState message={error ?? 'No fue posible cargar la agenda.'} onRetry={() => load()} />;

  const slotsOfDay = (iso: string) =>
    slots.filter((s) => s.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const renderEvent = (b: AgendaBooking) => (
    <div
      key={b.id}
      className={`evt inline ${evtClass(b.category)}`}
      title={`${b.code} · ${b.time} · ${STATUS_LABELS[b.status]} · ${b.staffName ?? 'sin asignar'}`}
      onClick={(e) => {
        e.stopPropagation();
        navigate(`/empresa/reservas/${b.id}`);
      }}
    >
      {b.category} · {b.sector}
    </div>
  );

  const renderWeek = () => {
    const rows = Array.from(
      new Set(slots.filter((s) => weekDays.some((d) => toISODate(d) === s.date)).map((s) => `${s.startTime}|${s.endTime}`))
    ).sort();
    return (
      <div className="week" style={{ gridTemplateColumns: '92px repeat(7, 1fr)' }}>
        <div className="hh"></div>
        {weekDays.map((d) => (
          <div key={d.toISOString()} className="hh" style={toISODate(d) === today ? { color: 'var(--tang)' } : undefined}>
            {DAY_LABELS[d.getDay()]} {d.getDate()}
          </div>
        ))}
        {rows.map((row) => {
          const [start, end] = row.split('|');
          return (
            <React.Fragment key={row}>
              <div className="tm">
                {start}–{end}
              </div>
              {weekDays.map((d) => {
                const iso = toISODate(d);
                const slot = slots.find((s) => s.date === iso && s.startTime === start && s.endTime === end);
                if (!slot) {
                  return (
                    <div
                      key={iso + row}
                      className="cell"
                      onClick={() => openCreate(iso, start, end)}
                      title={soloLectura ? undefined : 'Sin cupo · clic para abrir uno'}
                      style={{ cursor: soloLectura ? 'default' : 'pointer', opacity: 0.55 }}
                    />
                  );
                }
                return (
                  <div
                    key={iso + row}
                    className={`cell ${slot.free === 0 ? 'full' : 'free'}`}
                    onClick={() => openEdit(slot)}
                    title={`${slot.occupied} de ${slot.capacity} ocupados · ${slot.free} libre(s)`}
                  >
                    <div className="tag">
                      {slot.occupied}/{slot.capacity}
                    </div>
                    {slot.bookings.length > 0 && <div className="stack">{slot.bookings.map(renderEvent)}</div>}
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
        {rows.length === 0 && (
          <div className="proto-muted" style={{ gridColumn: '1 / -1', padding: '28px 0', textAlign: 'center' }}>
            No hay cupos abiertos esta semana.
            {!soloLectura && (
              <>
                {' '}
                <button className="tbtn pri" onClick={() => openCreate(toISODate(weekStart))}>
                  Abrir un cupo
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderDay = () => {
    const iso = toISODate(anchor);
    const list = slotsOfDay(iso);
    return (
      <div>
        {list.length === 0 && (
          <div className="proto-muted" style={{ padding: '24px 0', textAlign: 'center' }}>
            No hay cupos abiertos este día.
          </div>
        )}
        {list.map((slot) => (
          <div key={slot.id} className={`dayslot ${slot.free === 0 ? 'full' : ''}`}>
            <div className="hr">
              {slot.startTime}–{slot.endTime}
            </div>
            <div className="items">
              {slot.bookings.length === 0 && (
                <span className="proto-muted">Disponible · {slot.free} cupo(s) libre(s)</span>
              )}
              {slot.bookings.map((b) => (
                <span
                  key={b.id}
                  className={`proto-badge ${STATUS_BADGE[b.status]}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                >
                  {b.time} · {b.category} · {b.code} · {b.staffName ?? 'sin asignar'}
                </span>
              ))}
            </div>
            <span className="proto-muted">
              {slot.occupied}/{slot.capacity}
            </span>
            <button className="tbtn" onClick={() => openEdit(slot)}>
              {soloLectura ? 'Ver' : 'Editar'}
            </button>
          </div>
        ))}
        {!soloLectura && (
          <div style={{ padding: '12px 0 0' }}>
            <button className="tbtn pri" onClick={() => openCreate(iso)}>
              + Abrir cupo
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderMonth = () => {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const gridStart = startOfWeek(first);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
    return (
      <div className="month">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
          <div key={d} className="hh">
            {d}
          </div>
        ))}
        {cells.map((d) => {
          const iso = toISODate(d);
          const daySlots = slotsOfDay(iso);
          const count = daySlots.reduce((n, s) => n + s.bookings.length, 0);
          const classes = ['mday', d.getMonth() !== anchor.getMonth() ? 'out' : '', iso === today ? 'today' : '']
            .filter(Boolean)
            .join(' ');
          return (
            <div
              key={iso}
              className={classes}
              onClick={() => {
                setAnchor(d);
                setMode('dia');
              }}
              title="Abrir vista diaria"
            >
              <div className="d">{d.getDate()}</div>
              {daySlots.length > 0 && (
                <span className="cnt">
                  {daySlots.length} cupo{daySlots.length > 1 ? 's' : ''}
                </span>
              )}
              {count > 0 && (
                <span className="cnt">
                  {count} servicio{count > 1 ? 's' : ''}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const periodBookings = slots.flatMap((s) => s.bookings);

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['dia', 'semana', 'mes'] as ViewMode[]).map((m) => (
          <div key={m} className={`fchip ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)} role="button" tabIndex={0}>
            {m === 'dia' ? 'Día' : m === 'semana' ? 'Semana' : 'Mes'}
          </div>
        ))}
        {!soloLectura && (
          <button className="tbtn pri" onClick={() => openCreate(mode === 'dia' ? toISODate(anchor) : today)}>
            + Abrir cupo
          </button>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="tbtn" onClick={() => move(-1)} aria-label="Anterior">‹</button>
          <b style={{ color: 'var(--wine)', fontSize: 13, minWidth: 170, textAlign: 'center', textTransform: 'capitalize' }}>
            {rangeLabel}
          </b>
          <button className="tbtn" onClick={() => move(1)} aria-label="Siguiente">›</button>
          <button className="tbtn" onClick={() => setAnchor(parseLocalDate(today))}>Hoy</button>
        </div>
      </div>

      <div className="proto-card">
        {mode === 'semana' && renderWeek()}
        {mode === 'dia' && renderDay()}
        {mode === 'mes' && renderMonth()}
        <div className="legend-inline">
          <span>El número de cada cupo es ocupados/capacidad.</span>
          <span>
            <i style={{ background: 'repeating-linear-gradient(45deg,#f5ece8,#f5ece8 3px,#e2d2cb 3px,#e2d2cb 6px)' }} /> Cupo agotado
          </span>
        </div>
      </div>

      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Resumen del periodo</div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Cupos abiertos</span>
              <b>{slots.length}</b>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Servicios programados</span>
              <b>{periodBookings.length}</b>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Servicios sin personal</span>
              <b>{agenda.unassigned.length}</b>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Sin asignar · {agenda.unassigned.length}</div>
            {!soloLectura && agenda.unassigned.length > 0 && (
              <div
                className="a"
                onClick={planning ? undefined : openAssignAll}
                role="button"
                tabIndex={0}
                style={planning ? { opacity: 0.5 } : undefined}
              >
                {planning ? 'Preparando…' : 'Asignar todo'}
              </div>
            )}
          </div>
          <div style={{ fontSize: '12.5px' }}>
            {agenda.unassigned.length === 0 ? (
              <div className="proto-muted" style={{ padding: '10px 0' }}>
                Todas las reservas de este periodo tienen personal asignado.
              </div>
            ) : (
              agenda.unassigned.map((b, i) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: i < agenda.unassigned.length - 1 ? '1px solid var(--line)' : 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                >
                  <span>
                    {b.code} · {b.category}
                  </span>
                  <span className="proto-badge b-warn">
                    {DAY_LABELS[parseLocalDate(b.date).getDay()]} {parseLocalDate(b.date).getDate()} · {b.time}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <Drawer
        isOpen={form !== null}
        onClose={() => setForm(null)}
        title={form?.id ? 'Editar cupo' : 'Abrir cupo'}
        description="Un cupo es una franja horaria con la cantidad de servicios que la empresa puede atender."
        footer={
          form && (
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              {form.id && !soloLectura && (
                <button className="tbtn dg" disabled={saving} onClick={deleteSlot}>
                  Eliminar
                </button>
              )}
              <button className="tbtn" style={{ marginLeft: 'auto' }} onClick={() => setForm(null)}>
                Cerrar
              </button>
              {!soloLectura && (
                <button className="tbtn pri" disabled={saving} onClick={saveSlot}>
                  {saving ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Crear cupo'}
                </button>
              )}
            </div>
          )
        }
      >
        {form && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
            {formError && (
              <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, border: '1px solid #f2c9c9' }}>
                {formError}
              </div>
            )}
            <label>
              Fecha
              <input type="date" className="fselect" style={{ width: '100%' }} value={form.date} disabled={soloLectura}
                onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <label style={{ flex: 1 }}>
                Inicio
                <input type="time" className="fselect" style={{ width: '100%' }} value={form.startTime} disabled={soloLectura}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </label>
              <label style={{ flex: 1 }}>
                Fin
                <input type="time" className="fselect" style={{ width: '100%' }} value={form.endTime} disabled={soloLectura}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </label>
            </div>
            <label>
              Capacidad (servicios simultáneos, 1 a 50)
              <input type="number" min={1} max={50} className="fselect" style={{ width: '100%' }} value={form.capacity} disabled={soloLectura}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            </label>
            {!form.id && (
              <label>
                Repetir cada semana por (semanas)
                <input type="number" min={1} max={12} className="fselect" style={{ width: '100%' }} value={form.repeatWeeks}
                  onChange={(e) => setForm({ ...form, repeatWeeks: Number(e.target.value) })} />
              </label>
            )}
            {repeatLog.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 18 }} className="proto-muted">
                {repeatLog.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Drawer>

      <Drawer
        isOpen={plans !== null}
        onClose={() => !assigning && setPlans(null)}
        title="Asignar todo"
        description="Se asignará la primera trabajadora sugerida de cada reserva, una por una."
        footer={
          plans && (
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <button className="tbtn" style={{ marginLeft: 'auto' }} disabled={assigning} onClick={() => setPlans(null)}>
                Cerrar
              </button>
              {plans.some((p) => p.staffId && !p.result) && (
                <button className="tbtn pri" disabled={assigning} onClick={confirmAssignAll}>
                  {assigning ? 'Asignando…' : 'Confirmar asignaciones'}
                </button>
              )}
            </div>
          )
        }
      >
        {plans && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
            {plans.map((p) => (
              <div key={p.booking.id} style={{ padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 10 }}>
                <b>{p.booking.code}</b> · {p.booking.category} · {p.booking.date} {p.booking.time}
                <div className="proto-muted">
                  {p.result
                    ? p.result.message
                    : p.staffName
                      ? `Se asignará a ${p.staffName}`
                      : 'Sin personal compatible'}
                </div>
                {p.result && (
                  <span className={`proto-badge ${p.result.ok ? 'b-ok' : 'b-wine'}`}>
                    {p.result.ok ? 'Asignada' : 'No asignada'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default CalendarPageView;
