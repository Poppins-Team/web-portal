import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import { ScheduleSlot, Booking } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';

export const CalendarPageView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [, setSlots] = useState<ScheduleSlot[]>([]);
  const [unassignedList, setUnassignedList] = useState<Booking[]>([]);
  const [filterMode, setFilterMode] = useState<'semana' | 'dia' | 'mes'>('semana');

  useEffect(() => {
    async function loadSchedule() {
      try {
        setLoading(true);
        const [slotsData, bookingsData] = await Promise.all([
          bookingRepository.getScheduleSlots(),
          bookingRepository.list(),
        ]);
        setSlots(slotsData);
        setUnassignedList(bookingsData.filter((b) => !b.assignedStaffId && b.status === 'CONFIRMADA'));
      } finally {
        setLoading(false);
      }
    }
    loadSchedule();
  }, []);

  const handleAssignAll = () => {
    showToast('Asistente de auto-asignación por disponibilidad ejecutado.', 'success');
  };

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  return (
    <div className="proto-pane">
      {/* Barra de filtros por vista */}
      <div className="filterbar">
        <div
          className={`fchip ${filterMode === 'semana' ? 'on' : ''}`}
          onClick={() => setFilterMode('semana')}
          role="button"
          tabIndex={0}
        >
          Semana · 14–19 jul
        </div>
        <div
          className={`fchip ${filterMode === 'dia' ? 'on' : ''}`}
          onClick={() => setFilterMode('dia')}
          role="button"
          tabIndex={0}
        >
          Día
        </div>
        <div
          className={`fchip ${filterMode === 'mes' ? 'on' : ''}`}
          onClick={() => setFilterMode('mes')}
          role="button"
          tabIndex={0}
        >
          Mes
        </div>
        <div style={{ marginLeft: 'auto' }}></div>
      </div>

      {/* Tablero Semanal Interactivo estilo Prototipo */}
      <div className="proto-card">
        <div className="week">
          <div className="hh"></div>
          <div className="hh">Lun 14</div>
          <div className="hh">Mar 15</div>
          <div className="hh">Mié 16</div>
          <div className="hh">Jue 17</div>
          <div className="hh">Vie 18</div>
          <div className="hh">Sáb 19</div>

          <div className="tm">10 AM</div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-124')} style={{ cursor: 'pointer' }}>
            <div className="evt e2">Express · Piantini</div>
          </div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Profunda · Naco</div>
          </div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-123')} style={{ cursor: 'pointer' }}>
            <div className="evt e3">Mudanza</div>
          </div>

          <div className="tm">12 PM</div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Profunda · Evaristo</div>
          </div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-124')} style={{ cursor: 'pointer' }}>
            <div className="evt e2">Express</div>
          </div>
          <div className="cell"></div>

          <div className="tm">2 PM</div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Ana R. · Profunda</div>
          </div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-124')} style={{ cursor: 'pointer' }}>
            <div className="evt e2">Express · Gazcue</div>
          </div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Profunda</div>
          </div>

          <div className="tm">4 PM</div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-123')} style={{ cursor: 'pointer' }}>
            <div className="evt e3">Mudanza · B. Vista</div>
          </div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-124')} style={{ cursor: 'pointer' }}>
            <div className="evt e2">Luis P. · Express</div>
          </div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell"></div>

          <div className="tm">6 PM</div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Profunda</div>
          </div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-125')} style={{ cursor: 'pointer' }}>
            <div className="evt e1">Sofía D. · Profunda</div>
          </div>
          <div className="cell"></div>
          <div className="cell" onClick={() => navigate('/empresa/reservas/POP-124')} style={{ cursor: 'pointer' }}>
            <div className="evt e2">Express</div>
          </div>
          <div className="cell"></div>
        </div>
      </div>

      {/* Grid 2b: Capacidad de la semana + Sin asignar */}
      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Capacidad de la semana</div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>Ocupación de cupos</span>
              <b>78%</b>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{
                  width: '78%',
                  background: 'linear-gradient(90deg,var(--tang),var(--coral))',
                }}
              ></div>
            </div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>Personal asignado</span>
              <b>5 / 6</b>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{
                  width: '83%',
                  background: 'linear-gradient(90deg,var(--wine),var(--red))',
                }}
              ></div>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Sin asignar</div>
            <div className="a" onClick={handleAssignAll} role="button" tabIndex={0}>
              Asignar todo
            </div>
          </div>

          <div style={{ fontSize: '12.5px' }}>
            {unassignedList.length === 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--line)',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate('/empresa/reservas/POP-125')}
                >
                  <span>Sofía D. · Profunda</span>
                  <span className="proto-badge b-warn">Mié 6 PM</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate('/empresa/reservas/POP-123')}
                >
                  <span>Mudanza · B. Vista</span>
                  <span className="proto-badge b-warn">Lun 4 PM</span>
                </div>
              </>
            ) : (
              unassignedList.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--line)',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                >
                  <span>{b.customerName} · {b.serviceName}</span>
                  <span className="proto-badge b-warn">{b.time}</span>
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
