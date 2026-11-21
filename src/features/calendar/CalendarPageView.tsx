import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  availabilityRepository,
  bookingRepository,
  staffRepository,
  slotKey,
  SLOT_CAPACITY,
} from '@/repositories';
import { Booking, Staff } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { showToast } from '@/utils/toast';
import {
  DEMO_TODAY,
  DAY_LABELS,
  MONTH_LABELS,
  addDays,
  formatHourLabel,
  parseHour,
  parseLocalDate,
  startOfWeek,
  toISODate,
} from '@/utils/dates';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';

type ViewMode = 'dia' | 'semana' | 'mes';

/** Franjas de 2 horas operativas de la empresa. */
const SLOT_HOURS = [8, 10, 12, 14, 16, 18];

const slotOf = (time: string) => {
  const h = parseHour(time);
  const found = [...SLOT_HOURS].reverse().find((s) => h >= s);
  return found ?? SLOT_HOURS[0];
};

const evtClass = (b: Booking) =>
  b.serviceId === 'srv-02' ? 'e2' : b.serviceId === 'srv-03' ? 'e3' : 'e1';

/**
 * W05 · Agenda
 * Vistas día/semana/mes generadas desde las reservas locales. Franjas agotadas
 * deshabilitadas; la empresa puede bloquear/liberar franjas libres (disponibilidad demo).
 */
export const CalendarPageView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [mode, setMode] = useState<ViewMode>('semana');
  const [anchor, setAnchor] = useState<Date>(parseLocalDate(DEMO_TODAY));
  const [assigning, setAssigning] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [b, s, bl] = await Promise.all([
        bookingRepository.list(),
        staffRepository.list(),
        availabilityRepository.listBlocked(),
      ]);
      setBookings(b);
      setStaff(s);
      setBlocked(bl);
    } catch {
      setError('No fue posible cargar la agenda local.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const active = useMemo(() => bookings.filter((b) => b.status !== 'CANCELADA'), [bookings]);

  const inSlot = (iso: string, hour: number) =>
    active.filter((b) => b.date === iso && slotOf(b.time) === hour);

  const weekStart = startOfWeek(anchor);
  const weekDays = Array.from({ length: 6 }, (_, i) => addDays(weekStart, i)); // Lun–Sáb

  const handleToggleSlot = async (iso: string, hour: number) => {
    const key = slotKey(iso, hour);
    const count = inSlot(iso, hour).length;
    const isBlocked = blocked.includes(key);
    if (!isBlocked && count >= SLOT_CAPACITY) {
      showToast('Horario agotado: la franja alcanzó su capacidad máxima.', 'warning');
      return;
    }
    if (!isBlocked && count > 0) {
      showToast('No se puede bloquear una franja con servicios ya reservados.', 'warning');
      return;
    }
    const next = await availabilityRepository.toggleBlocked(key);
    setBlocked(next);
    showToast(
      isBlocked
        ? `Franja ${formatHourLabel(hour)} del ${iso} liberada para nuevas reservas.`
        : `Franja ${formatHourLabel(hour)} del ${iso} bloqueada (sin disponibilidad).`,
      isBlocked ? 'success' : 'info'
    );
  };

  const move = (dir: -1 | 1) => {
    if (mode === 'dia') setAnchor(addDays(anchor, dir));
    else if (mode === 'semana') setAnchor(addDays(anchor, dir * 7));
    else setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1));
  };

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

  // Indicadores de la semana visible
  const weekIsos = weekDays.map(toISODate);
  const weekBookings = active.filter((b) => weekIsos.includes(b.date));
  const weekBlocked = blocked.filter((k) => weekIsos.includes(k.split('|')[0])).length;
  const totalCapacity = weekIsos.length * SLOT_HOURS.length * SLOT_CAPACITY - weekBlocked * SLOT_CAPACITY;
  const occupancy = totalCapacity > 0 ? Math.round((weekBookings.length / totalCapacity) * 100) : 100;
  const weekAssigned = weekBookings.filter((b) => b.assignedStaffId).length;
  const unassigned = active
    .filter((b) => b.status === 'CONFIRMADA' && !b.assignedStaffId)
    .sort((a, b) => a.date.localeCompare(b.date));

  /** Auto-asignación local: personal VERIFICADO con menor carga activa. */
  const handleAssignAll = async () => {
    const verified = staff.filter((s) => s.status === 'VERIFICADO' || s.status === 'VERIFICADA');
    if (unassigned.length === 0) {
      showToast('No hay reservas confirmadas pendientes de asignación.', 'info');
      return;
    }
    if (verified.length === 0) {
      showToast('No hay personal verificado disponible para asignar.', 'error');
      return;
    }
    setAssigning(true);
    try {
      const workload = new Map(verified.map((s) => [s.id, s.activeAssignments]));
      for (const b of unassigned) {
        const pick = [...verified].sort((x, y) => (workload.get(x.id) ?? 0) - (workload.get(y.id) ?? 0))[0];
        await bookingRepository.assignStaff(b.id, pick.id);
        workload.set(pick.id, (workload.get(pick.id) ?? 0) + 1);
      }
      showToast(`${unassigned.length} reserva(s) asignadas a personal verificado.`, 'success');
      setBookings(await bookingRepository.list());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al asignar personal.', 'error');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const renderEvent = (b: Booking) => (
    <div
      key={b.id}
      className={`evt inline ${evtClass(b)}`}
      title={`${b.id} · ${b.customerName} · ${b.time} · ${STATUS_LABELS[b.status]}`}
      onClick={(e) => {
        e.stopPropagation();
        navigate(`/empresa/reservas/${b.id}`);
      }}
    >
      {b.serviceName.replace('Limpieza ', '')} · {b.zone}
    </div>
  );

  const renderWeek = () => (
    <div className="week">
      <div className="hh"></div>
      {weekDays.map((d) => (
        <div
          key={d.toISOString()}
          className="hh"
          style={toISODate(d) === DEMO_TODAY ? { color: 'var(--tang)' } : undefined}
        >
          {DAY_LABELS[d.getDay()]} {d.getDate()}
        </div>
      ))}
      {SLOT_HOURS.map((hour) => (
        <React.Fragment key={hour}>
          <div className="tm">{formatHourLabel(hour)}</div>
          {weekDays.map((d) => {
            const iso = toISODate(d);
            const items = inSlot(iso, hour);
            const isBlocked = blocked.includes(slotKey(iso, hour));
            const isFull = items.length >= SLOT_CAPACITY;
            const state = isBlocked ? 'blocked' : isFull ? 'full' : 'free';
            return (
              <div
                key={iso + hour}
                className={`cell ${state}`}
                onClick={() => handleToggleSlot(iso, hour)}
                title={
                  isBlocked
                    ? 'Franja bloqueada · clic para liberar'
                    : isFull
                    ? 'Horario agotado'
                    : items.length === 0
                    ? 'Disponible · clic para bloquear'
                    : `${SLOT_CAPACITY - items.length} cupo(s) disponible(s)`
                }
              >
                {isBlocked ? (
                  <div className="tag">Bloqueado</div>
                ) : (
                  items.length > 0 && <div className="stack">{items.map(renderEvent)}</div>
                )}
              </div>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );

  const renderDay = () => {
    const iso = toISODate(anchor);
    return (
      <div>
        {SLOT_HOURS.map((hour) => {
          const items = inSlot(iso, hour);
          const isBlocked = blocked.includes(slotKey(iso, hour));
          const isFull = items.length >= SLOT_CAPACITY;
          return (
            <div key={hour} className={`dayslot ${isBlocked ? 'blocked' : isFull ? 'full' : ''}`}>
              <div className="hr">{formatHourLabel(hour)}</div>
              <div className="items">
                {isBlocked && <span className="proto-muted">Franja bloqueada por la empresa</span>}
                {!isBlocked && items.length === 0 && <span className="proto-muted">Disponible · {SLOT_CAPACITY} cupos</span>}
                {items.map((b) => (
                  <span
                    key={b.id}
                    className={`proto-badge ${STATUS_BADGE[b.status]}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                  >
                    {b.time} · {b.serviceName} · {b.customerName} · {b.assignedStaffName ?? 'sin asignar'}
                  </span>
                ))}
              </div>
              <span className="proto-muted">
                {isFull ? 'Agotado' : `${items.length}/${SLOT_CAPACITY}`}
              </span>
              <button
                className={`tbtn ${isBlocked ? 'pri' : ''}`}
                disabled={!isBlocked && items.length > 0}
                style={!isBlocked && items.length > 0 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => handleToggleSlot(iso, hour)}
              >
                {isBlocked ? 'Liberar' : 'Bloquear'}
              </button>
            </div>
          );
        })}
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
          const count = active.filter((b) => b.date === iso).length;
          const classes = ['mday', d.getMonth() !== anchor.getMonth() ? 'out' : '', iso === DEMO_TODAY ? 'today' : '']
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
              {count > 0 && <span className="cnt">{count} servicio{count > 1 ? 's' : ''}</span>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['dia', 'semana', 'mes'] as ViewMode[]).map((m) => (
          <div
            key={m}
            className={`fchip ${mode === m ? 'on' : ''}`}
            onClick={() => setMode(m)}
            role="button"
            tabIndex={0}
          >
            {m === 'dia' ? 'Día' : m === 'semana' ? 'Semana' : 'Mes'}
          </div>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="tbtn" onClick={() => move(-1)} aria-label="Anterior">‹</button>
          <b style={{ color: 'var(--wine)', fontSize: 13, minWidth: 170, textAlign: 'center', textTransform: 'capitalize' }}>
            {rangeLabel}
          </b>
          <button className="tbtn" onClick={() => move(1)} aria-label="Siguiente">›</button>
          <button className="tbtn" onClick={() => setAnchor(parseLocalDate(DEMO_TODAY))}>Hoy</button>
        </div>
      </div>

      <div className="proto-card">
        {mode === 'semana' && renderWeek()}
        {mode === 'dia' && renderDay()}
        {mode === 'mes' && renderMonth()}
        <div className="legend-inline">
          <span><i style={{ background: 'linear-gradient(135deg,var(--wine),var(--red))' }} /> Profunda / Oficinas</span>
          <span><i style={{ background: 'linear-gradient(135deg,var(--coral),var(--tang))' }} /> Express</span>
          <span><i style={{ background: 'linear-gradient(135deg,var(--tang),var(--tang2))' }} /> Mudanza</span>
          <span><i style={{ background: 'repeating-linear-gradient(45deg,#f5ece8,#f5ece8 3px,#e2d2cb 3px,#e2d2cb 6px)' }} /> Agotado / bloqueado</span>
          <span>Capacidad: {SLOT_CAPACITY} servicios por franja · sin sincronización con móvil</span>
        </div>
      </div>

      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Capacidad de la semana</div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Ocupación de cupos</span>
              <b>{occupancy}%</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: `${Math.min(100, occupancy)}%`, background: 'linear-gradient(90deg,var(--tang),var(--coral))' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Servicios con personal asignado</span>
              <b>
                {weekAssigned} / {weekBookings.length}
              </b>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{
                  width: `${weekBookings.length ? (weekAssigned / weekBookings.length) * 100 : 0}%`,
                  background: 'linear-gradient(90deg,var(--wine),var(--red))',
                }}
              ></div>
            </div>
          </div>
          <div className="proto-muted">{weekBlocked} franja(s) bloqueada(s) esta semana.</div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Sin asignar · {unassigned.length}</div>
            <div
              className="a"
              onClick={assigning ? undefined : handleAssignAll}
              role="button"
              tabIndex={0}
              style={assigning ? { opacity: 0.5 } : undefined}
            >
              {assigning ? 'Asignando…' : 'Asignar todo'}
            </div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            {unassigned.length === 0 ? (
              <div className="proto-muted" style={{ padding: '10px 0' }}>
                Todas las reservas confirmadas tienen personal verificado asignado.
              </div>
            ) : (
              unassigned.map((b, i) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: i < unassigned.length - 1 ? '1px solid var(--line)' : 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                >
                  <span>
                    {b.customerName} · {b.serviceName}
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
    </div>
  );
};

export default CalendarPageView;
