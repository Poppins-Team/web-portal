import React, { useState } from 'react';
import { showToast } from '@/utils/toast';

interface PaneProps {
  onNavigate?: (path: string) => void;
}

export const EmpresaDashboardPane: React.FC<PaneProps> = ({ onNavigate }) => {
  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Solicitudes hoy</div>
          <div className="vl">14</div>
          <div className="dl up">▲ 3 vs. ayer</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Ingresos del mes</div>
          <div className="vl">RD$248K</div>
          <div className="dl up">▲ 12%</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Calificación</div>
          <div className="vl">4.9</div>
          <div className="dl">312 reseñas</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Servicios activos</div>
          <div className="vl">6</div>
          <div className="dl">2 en camino</div>
        </div>
      </div>

      <div className="proto-grid2" style={{ marginTop: '14px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Ingresos · últimos 7 meses</div>
            <div className="a" onClick={() => onNavigate?.('/empresa/metricas')}>
              Ver métricas
            </div>
          </div>
          <div className="bars">
            <div className="bar"><div className="col" style={{ height: '46%' }}></div><div className="lb">Ene</div></div>
            <div className="bar"><div className="col" style={{ height: '58%' }}></div><div className="lb">Feb</div></div>
            <div className="bar"><div className="col" style={{ height: '52%' }}></div><div className="lb">Mar</div></div>
            <div className="bar"><div className="col" style={{ height: '68%' }}></div><div className="lb">Abr</div></div>
            <div className="bar"><div className="col" style={{ height: '74%' }}></div><div className="lb">May</div></div>
            <div className="bar"><div className="col" style={{ height: '82%' }}></div><div className="lb">Jun</div></div>
            <div className="bar hl"><div className="col" style={{ height: '95%' }}></div><div className="lb">Jul</div></div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Próximos servicios</div>
            <div className="a" onClick={() => onNavigate?.('/empresa/agenda')}>
              Agenda
            </div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            <div style={{ display: 'flex', gap: '10px', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <b style={{ color: 'var(--tang)' }}>2:00 PM</b>
              <div>
                <div style={{ fontWeight: 600 }}>Ana Reyes · Profunda</div>
                <div className="proto-muted">Naco · Carmen R.</div>
              </div>
              <span className="proto-badge b-tang" style={{ marginLeft: 'auto' }}>En camino</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <b style={{ color: 'var(--wine)' }}>4:30 PM</b>
              <div>
                <div style={{ fontWeight: 600 }}>Luis P. · Express</div>
                <div className="proto-muted">Piantini · Rosa M.</div>
              </div>
              <span className="proto-badge b-ok" style={{ marginLeft: 'auto' }}>Confirmada</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', padding: '10px 0' }}>
              <b style={{ color: 'var(--wine)' }}>6:00 PM</b>
              <div>
                <div style={{ fontWeight: 600 }}>Sofía D. · Profunda</div>
                <div className="proto-muted">Evaristo · sin asignar</div>
              </div>
              <span className="proto-badge b-warn" style={{ marginLeft: 'auto' }}>Asignar</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EmpresaSolicitudesPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'todas' | 'nuevas' | 'aceptadas' | 'rechazadas'>('todas');
  const [requests, setRequests] = useState([
    {
      id: 'sol-1',
      name: 'Ana Reyes',
      sub: 'Hogar · 4.8★',
      initial: 'A',
      gradient: 'linear-gradient(135deg,var(--wine),var(--red))',
      service: '🧹 Profunda (2 hab.)',
      date: 'Hoy · 2:00 PM',
      zone: 'Naco',
      price: 'RD$2,478',
      status: 'Nueva',
      statusClass: 'b-tang'
    },
    {
      id: 'sol-2',
      name: 'Luis Pérez',
      sub: 'Hogar · 4.9★',
      initial: 'L',
      gradient: 'linear-gradient(135deg,var(--coral),var(--tang))',
      service: '⚡ Express',
      date: 'Hoy · 4:30 PM',
      zone: 'Piantini',
      price: 'RD$1,156',
      status: 'Aceptada',
      statusClass: 'b-ok'
    },
    {
      id: 'sol-3',
      name: 'Sofía Díaz',
      sub: 'Hogar · nuevo',
      initial: 'S',
      gradient: 'linear-gradient(135deg,var(--red),var(--coral))',
      service: '🧹 Profunda (3 hab.)',
      date: 'Hoy · 6:00 PM',
      zone: 'Evaristo M.',
      price: 'RD$3,010',
      status: 'Nueva',
      statusClass: 'b-tang'
    },
    {
      id: 'sol-4',
      name: 'Jorge M.',
      sub: 'Hogar · 4.7★',
      initial: 'J',
      gradient: 'linear-gradient(135deg,#7c1220,var(--wine))',
      service: '📦 Mudanza',
      date: 'Mañana · 9:00 AM',
      zone: 'Bella Vista',
      price: 'RD$4,720',
      status: 'Aceptada',
      statusClass: 'b-ok'
    },
    {
      id: 'sol-5',
      name: 'Carla V.',
      sub: 'Hogar · 5.0★',
      initial: 'C',
      gradient: 'linear-gradient(135deg,var(--tang),var(--tang2))',
      service: '⚡ Express',
      date: 'Mañana · 11:00 AM',
      zone: 'Gazcue',
      price: 'RD$1,156',
      status: 'Rechazada',
      statusClass: 'b-gray'
    }
  ]);

  const handleAccept = (id: string, name: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Aceptada', statusClass: 'b-ok' } : r))
    );
    showToast(`Solicitud de ${name} aceptada exitosamente.`, 'success');
  };

  const handleReject = (id: string, name: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Rechazada', statusClass: 'b-gray' } : r))
    );
    showToast(`Solicitud de ${name} rechazada.`, 'info');
  };

  const filteredRequests = requests.filter((r) => {
    if (filter === 'nuevas') return r.status === 'Nueva';
    if (filter === 'aceptadas') return r.status === 'Aceptada';
    if (filter === 'rechazadas') return r.status === 'Rechazada';
    return true;
  });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${filter === 'todas' ? 'on' : ''}`}
          onClick={() => setFilter('todas')}
        >
          Todas · 14
        </div>
        <div
          className={`fchip ${filter === 'nuevas' ? 'on' : ''}`}
          onClick={() => setFilter('nuevas')}
        >
          Nuevas · 5
        </div>
        <div
          className={`fchip ${filter === 'aceptadas' ? 'on' : ''}`}
          onClick={() => setFilter('aceptadas')}
        >
          Aceptadas · 7
        </div>
        <div
          className={`fchip ${filter === 'rechazadas' ? 'on' : ''}`}
          onClick={() => setFilter('rechazadas')}
        >
          Rechazadas · 2
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Hogar</th>
              <th>Servicio</th>
              <th>Fecha</th>
              <th>Zona</th>
              <th>Monto</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="proto-co">
                    <div className="lg" style={{ background: r.gradient }}>
                      {r.initial}
                    </div>
                    <div>
                      <div className="nm">{r.name}</div>
                      <div className="sub">{r.sub}</div>
                    </div>
                  </div>
                </td>
                <td>{r.service}</td>
                <td>{r.date}</td>
                <td>{r.zone}</td>
                <td><b>{r.price}</b></td>
                <td>
                  <span className={`proto-badge ${r.statusClass}`}>{r.status}</span>
                </td>
                <td>
                  {r.status === 'Nueva' && (
                    <>
                      <button
                        className="tbtn pri"
                        onClick={() => handleAccept(r.id, r.name)}
                      >
                        Aceptar
                      </button>
                      <button
                        className="tbtn dg"
                        onClick={() => handleReject(r.id, r.name)}
                      >
                        Rechazar
                      </button>
                    </>
                  )}
                  {r.status === 'Aceptada' && (
                    <button
                      className="tbtn"
                      onClick={() => showToast(`Asignar personal a ${r.name}`, 'info')}
                    >
                      {r.id === 'sol-2' ? 'Asignar personal' : 'Ver detalle'}
                    </button>
                  )}
                  {r.status === 'Rechazada' && (
                    <button
                      className="tbtn"
                      onClick={() => showToast('Motivo: Capacidad completa en franja solicitada.', 'info')}
                    >
                      Motivo
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const EmpresaAgendaPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'semana' | 'dia' | 'mes'>('semana');

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${filter === 'semana' ? 'on' : ''}`}
          onClick={() => setFilter('semana')}
        >
          Semana · 14–19 jul
        </div>
        <div
          className={`fchip ${filter === 'dia' ? 'on' : ''}`}
          onClick={() => setFilter('dia')}
        >
          Día
        </div>
        <div
          className={`fchip ${filter === 'mes' ? 'on' : ''}`}
          onClick={() => setFilter('mes')}
        >
          Mes
        </div>
        <div className="proto-spacer" style={{ flex: 1 }}></div>
      </div>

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
          <div className="cell"><div className="evt e2">Express · Piantini</div></div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e1">Profunda · Naco</div></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e3">Mudanza</div></div>

          <div className="tm">12 PM</div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e1">Profunda · Evaristo</div></div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e2">Express</div></div>
          <div className="cell"></div>

          <div className="tm">2 PM</div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e1">Ana R. · Profunda</div></div>
          <div className="cell"><div className="evt e2">Express · Gazcue</div></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e1">Profunda</div></div>

          <div className="tm">4 PM</div>
          <div className="cell"><div className="evt e3">Mudanza · B. Vista</div></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e2">Luis P. · Express</div></div>
          <div className="cell"></div>
          <div className="cell"></div>
          <div className="cell"></div>

          <div className="tm">6 PM</div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e1">Profunda</div></div>
          <div className="cell"><div className="evt e1">Sofía D. · Profunda</div></div>
          <div className="cell"></div>
          <div className="cell"><div className="evt e2">Express</div></div>
          <div className="cell"></div>
        </div>
      </div>

      <div className="proto-grid2b" style={{ marginTop: '14px' }}>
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
                  background: 'linear-gradient(90deg,var(--tang),var(--coral))'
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
                  background: 'linear-gradient(90deg,var(--wine),var(--red))'
                }}
              ></div>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Sin asignar</div>
            <div
              className="a"
              onClick={() => showToast('Abriendo asistente de auto-asignación por cercanía...', 'info')}
            >
              Asignar todo
            </div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <span>Sofía D. · Profunda</span>
              <span className="proto-badge b-warn">Mié 6 PM</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span>Mudanza · B. Vista</span>
              <span className="proto-badge b-warn">Lun 4 PM</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EmpresaPersonalPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'todos' | 'verificadas' | 'pendientes'>('todos');
  const [staffList, setStaffList] = useState([
    {
      id: 'p-1',
      initials: 'CR',
      gradient: 'linear-gradient(135deg,var(--coral),var(--tang))',
      name: 'Carmen Rodríguez',
      sub: 'Desde 2023',
      role: 'Limpieza profunda',
      jobs: '142',
      rating: '⭐ 4.9',
      isVerified: true,
      badgeText: '✔ Verificada',
      badgeClass: 'b-ok'
    },
    {
      id: 'p-2',
      initials: 'RM',
      gradient: 'linear-gradient(135deg,var(--wine),var(--red))',
      name: 'Rosa Martínez',
      sub: 'Desde 2024',
      role: 'Express',
      jobs: '98',
      rating: '⭐ 4.8',
      isVerified: true,
      badgeText: '✔ Verificada',
      badgeClass: 'b-ok'
    },
    {
      id: 'p-3',
      initials: 'LG',
      gradient: 'linear-gradient(135deg,var(--red),var(--coral))',
      name: 'Laura Gómez',
      sub: 'Desde 2024',
      role: 'Profunda · Mudanza',
      jobs: '76',
      rating: '⭐ 4.9',
      isVerified: true,
      badgeText: '✔ Verificada',
      badgeClass: 'b-ok'
    },
    {
      id: 'p-4',
      initials: 'MF',
      gradient: 'linear-gradient(135deg,var(--tang),var(--tang2))',
      name: 'María Fernández',
      sub: 'Desde 2025',
      role: 'Express',
      jobs: '34',
      rating: '⭐ 4.7',
      isVerified: true,
      badgeText: '✔ Verificada',
      badgeClass: 'b-ok'
    },
    {
      id: 'p-5',
      initials: 'PN',
      gradient: 'linear-gradient(135deg,#7c1220,var(--wine))',
      name: 'Patricia Núñez',
      sub: 'Nueva',
      role: 'Profunda',
      jobs: '0',
      rating: '—',
      isVerified: false,
      badgeText: '⏳ En verificación',
      badgeClass: 'b-warn'
    }
  ]);

  const handleSendToAdmin = (name: string) => {
    setStaffList((prev) =>
      prev.map((s) =>
        s.name === name
          ? { ...s, badgeText: '⏳ Enviada a admin', badgeClass: 'b-warn' }
          : s
      )
    );
    showToast(`Expediente de ${name} enviado al administrador para verificación (RF-01).`, 'success');
  };

  const filteredStaff = staffList.filter((s) => {
    if (filter === 'verificadas') return s.isVerified;
    if (filter === 'pendientes') return !s.isVerified;
    return true;
  });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${filter === 'todos' ? 'on' : ''}`}
          onClick={() => setFilter('todos')}
        >
          Todo el equipo · 6
        </div>
        <div
          className={`fchip ${filter === 'verificadas' ? 'on' : ''}`}
          onClick={() => setFilter('verificadas')}
        >
          Verificadas · 5
        </div>
        <div
          className={`fchip ${filter === 'pendientes' ? 'on' : ''}`}
          onClick={() => setFilter('pendientes')}
        >
          Pendientes · 1
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Trabajadora</th>
              <th>Rol</th>
              <th>Servicios</th>
              <th>Calificación</th>
              <th>Verificación</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.map((s) => (
              <tr key={s.id}>
                <td>
                  <div className="proto-co">
                    <div className="lg" style={{ background: s.gradient }}>
                      {s.initials}
                    </div>
                    <div>
                      <div className="nm">{s.name}</div>
                      <div className="sub">{s.sub}</div>
                    </div>
                  </div>
                </td>
                <td>{s.role}</td>
                <td>{s.jobs}</td>
                <td className="proto-rating">{s.rating}</td>
                <td>
                  <span className={`proto-badge ${s.badgeClass}`}>{s.badgeText}</span>
                </td>
                <td>
                  {s.isVerified ? (
                    <button
                      className="tbtn"
                      onClick={() => showToast(`Perfil de ${s.name} abierto.`, 'info')}
                    >
                      Ver perfil
                    </button>
                  ) : (
                    <button
                      className="tbtn pri"
                      onClick={() => handleSendToAdmin(s.name)}
                    >
                      Enviar a admin
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const EmpresaMetricasPane: React.FC<PaneProps> = () => {
  const handleExport = () => {
    showToast('Generando reporte consolidado de métricas (PDF / CSV)...', 'success');
  };

  return (
    <div className="proto-pane">
      <div className="proto-grid2b">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Mezcla por categoría</div>
          </div>
          <div className="donut">
            <svg width="130" height="130" viewBox="0 0 42 42">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#f0eae6" strokeWidth="7" />
              <circle
                cx="21"
                cy="21"
                r="15.9"
                fill="none"
                stroke="#490007"
                strokeWidth="7"
                strokeDasharray="52 48"
                strokeDashoffset="25"
              />
              <circle
                cx="21"
                cy="21"
                r="15.9"
                fill="none"
                stroke="#d1465a"
                strokeWidth="7"
                strokeDasharray="33 67"
                strokeDashoffset="-27"
              />
              <circle
                cx="21"
                cy="21"
                r="15.9"
                fill="none"
                stroke="#f26e4b"
                strokeWidth="7"
                strokeDasharray="15 85"
                strokeDashoffset="-60"
              />
              <text x="21" y="20" textAnchor="middle" fontSize="6" fontWeight="700" fill="#490007">
                248
              </text>
              <text x="21" y="26" textAnchor="middle" fontSize="2.6" fill="#8a7a76">
                servicios
              </text>
            </svg>
            <div className="legend2" style={{ flex: 1 }}>
              <div className="li">
                <span className="sw" style={{ background: 'var(--wine)' }}></span>
                Profunda
                <span className="vl">52%</span>
              </div>
              <div className="li">
                <span className="sw" style={{ background: 'var(--coral)' }}></span>
                Express
                <span className="vl">33%</span>
              </div>
              <div className="li">
                <span className="sw" style={{ background: 'var(--tang)' }}></span>
                Mudanza
                <span className="vl">15%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tendencia de calificación</div>
          </div>
          <svg width="100%" height="150" viewBox="0 0 300 150" preserveAspectRatio="none">
            <g stroke="#f0eae6" strokeWidth="1">
              <line x1="0" y1="30" x2="300" y2="30" />
              <line x1="0" y1="70" x2="300" y2="70" />
              <line x1="0" y1="110" x2="300" y2="110" />
            </g>
            <polyline
              fill="none"
              stroke="#f26e4b"
              strokeWidth="3"
              strokeLinecap="round"
              points="10,90 60,80 110,84 160,60 210,50 260,38 295,30"
            />
            <polygon
              fill="url(#protoMetricGradient)"
              opacity="0.18"
              points="10,90 60,80 110,84 160,60 210,50 260,38 295,30 295,150 10,150"
            />
            <defs>
              <linearGradient id="protoMetricGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f26e4b" />
                <stop offset="1" stopColor="#fff" />
              </linearGradient>
            </defs>
          </svg>
          <div className="proto-muted" style={{ textAlign: 'center' }}>
            Ene → Jul · promedio actual <b style={{ color: 'var(--wine)' }}>4.9 ★</b>
          </div>
        </div>
      </div>

      <div className="kpis" style={{ marginTop: '14px' }}>
        <div className="kpi c1">
          <div className="lb">Ingresos totales (año)</div>
          <div className="vl">RD$1.4M</div>
          <div className="dl up">▲ 18%</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Ticket promedio</div>
          <div className="vl">RD$2,150</div>
          <div className="dl">por servicio</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Puntualidad</div>
          <div className="vl">98%</div>
          <div className="dl up">▲ 2%</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Recompra</div>
          <div className="vl">64%</div>
          <div className="dl">hogares recurrentes</div>
        </div>
      </div>

      <div style={{ textAlign: 'right', marginTop: '14px' }}>
        <button
          className="tbtn pri"
          style={{ padding: '9px 16px' }}
          onClick={handleExport}
        >
          ⬇ Exportar reporte (PDF / CSV)
        </button>
      </div>
    </div>
  );
};

export const EmpresaResenasPane: React.FC<PaneProps> = () => {
  return (
    <div className="proto-pane">
      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Reseñas recientes</div>
            <div className="a">Todas · 312</div>
          </div>
          <div className="rev">
            <div className="h">
              <span className="nm">María G.</span>
              <span className="proto-rating">⭐⭐⭐⭐⭐</span>
            </div>
            <p>Puntuales y muy detallistas. La cocina quedó impecable. Repetiré sin dudarlo.</p>
            <div className="dt">Hoy · Profunda · Carmen R.</div>
          </div>
          <div className="rev">
            <div className="h">
              <span className="nm">Luis P.</span>
              <span className="proto-rating">⭐⭐⭐⭐⭐</span>
            </div>
            <p>Excelente trato y llegaron dentro del ETA. Recomendados.</p>
            <div className="dt">Ayer · Express · Rosa M.</div>
          </div>
          <div className="rev">
            <div className="h">
              <span className="nm">Carla V.</span>
              <span className="proto-rating">⭐⭐⭐⭐</span>
            </div>
            <p>Muy bien en general, aunque llegaron 10 minutos tarde.</p>
            <div className="dt">2 días · Profunda · Laura G.</div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Distribución</div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>5 ★</span>
              <b>268</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '86%', background: 'var(--tang)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>4 ★</span>
              <b>34</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '11%', background: 'var(--coral)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>3 ★</span>
              <b>7</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '3%', background: 'var(--red)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>2 ★</span>
              <b>2</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '1%', background: 'var(--wine)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>1 ★</span>
              <b>1</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '1%', background: 'var(--wine)' }}></div>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <div style={{ fontSize: '34px', fontWeight: 700, color: 'var(--wine)' }}>
              4.9
            </div>
            <div className="proto-muted">promedio · 312 reseñas verificadas</div>
          </div>
        </div>
      </div>
    </div>
  );
};
