import React, { useState } from 'react';
import { showToast } from '@/utils/toast';

interface PaneProps {
  onNavigate?: (path: string) => void;
}

export const AdminDashboardPane: React.FC<PaneProps> = ({ onNavigate }) => {
  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Empresas activas</div>
          <div className="vl">27</div>
          <div className="dl up">▲ 4 este mes</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Hogares registrados</div>
          <div className="vl">1,842</div>
          <div className="dl up">▲ 9%</div>
        </div>
        <div className="kpi c3">
          <div className="lb">GMV del mes</div>
          <div className="vl">RD$3.9M</div>
          <div className="dl up">▲ 14%</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Disputas abiertas</div>
          <div className="vl">5</div>
          <div className="dl down">▲ 2</div>
        </div>
      </div>

      <div className="proto-grid2" style={{ marginTop: '14px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Volumen de servicios · 7 meses</div>
          </div>
          <div className="bars">
            <div className="bar"><div className="col" style={{ height: '40%' }}></div><div className="lb">Ene</div></div>
            <div className="bar"><div className="col" style={{ height: '48%' }}></div><div className="lb">Feb</div></div>
            <div className="bar"><div className="col" style={{ height: '55%' }}></div><div className="lb">Mar</div></div>
            <div className="bar"><div className="col" style={{ height: '62%' }}></div><div className="lb">Abr</div></div>
            <div className="bar"><div className="col" style={{ height: '70%' }}></div><div className="lb">May</div></div>
            <div className="bar"><div className="col" style={{ height: '84%' }}></div><div className="lb">Jun</div></div>
            <div className="bar hl"><div className="col" style={{ height: '100%' }}></div><div className="lb">Jul</div></div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Pendientes de acción</div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            <div style={{ display: 'flex', gap: '10px', padding: '11px 0', borderBottom: '1px solid var(--line)' }}>
              <span style={{ fontSize: '18px' }}>🪪</span>
              <div>
                <div style={{ fontWeight: 600 }}>3 verificaciones de identidad</div>
                <div className="proto-muted">personal esperando aprobación</div>
              </div>
              <button
                className="tbtn pri"
                style={{ marginLeft: 'auto' }}
                onClick={() => onNavigate?.('/admin/verificaciones')}
              >
                Revisar
              </button>
            </div>
            <div style={{ display: 'flex', gap: '10px', padding: '11px 0', borderBottom: '1px solid var(--line)' }}>
              <span style={{ fontSize: '18px' }}>🏢</span>
              <div>
                <div style={{ fontWeight: 600 }}>2 empresas por certificar</div>
                <div className="proto-muted">documentación completa</div>
              </div>
              <button
                className="tbtn"
                style={{ marginLeft: 'auto' }}
                onClick={() => onNavigate?.('/admin/empresas')}
              >
                Ver
              </button>
            </div>
            <div style={{ display: 'flex', gap: '10px', padding: '11px 0' }}>
              <span style={{ fontSize: '18px' }}>⚠️</span>
              <div>
                <div style={{ fontWeight: 600 }}>5 disputas abiertas</div>
                <div className="proto-muted">2 con SLA por vencer</div>
              </div>
              <button
                className="tbtn dg"
                style={{ marginLeft: 'auto' }}
                onClick={() => onNavigate?.('/admin/disputas')}
              >
                Atender
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminEmpresasPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'todas' | 'certificadas' | 'por_certificar' | 'suspendidas'>('todas');
  const [companies, setCompanies] = useState([
    {
      id: 'c-1',
      initial: 'C',
      gradient: 'linear-gradient(135deg,var(--wine),var(--red))',
      name: 'CleanPro RD',
      sub: '6 trabajadoras',
      zone: 'Naco',
      jobs: '1,240',
      rating: '⭐ 4.9',
      status: 'Certificada',
      badgeClass: 'b-ok',
      badgeText: '✔ Certificada'
    },
    {
      id: 'c-2',
      initial: 'B',
      gradient: 'linear-gradient(135deg,var(--coral),var(--tang))',
      name: 'Brillo Total',
      sub: '4 trabajadoras',
      zone: 'Piantini',
      jobs: '860',
      rating: '⭐ 4.7',
      status: 'Certificada',
      badgeClass: 'b-ok',
      badgeText: '✔ Certificada'
    },
    {
      id: 'c-3',
      initial: 'H',
      gradient: 'linear-gradient(135deg,var(--wine),var(--coral))',
      name: 'Hogar Limpio SRL',
      sub: '8 trabajadoras',
      zone: 'Bella Vista',
      jobs: '1,050',
      rating: '⭐ 4.8',
      status: 'Certificada',
      badgeClass: 'b-ok',
      badgeText: '✔ Certificada'
    },
    {
      id: 'c-4',
      initial: 'S',
      gradient: 'linear-gradient(135deg,var(--tang),var(--tang2))',
      name: 'Servi Hogar Express',
      sub: 'Documentación completa',
      zone: 'Gazcue',
      jobs: '0',
      rating: '—',
      status: 'Por certificar',
      badgeClass: 'b-warn',
      badgeText: '⏳ Por certificar'
    },
    {
      id: 'c-5',
      initial: 'M',
      gradient: 'linear-gradient(135deg,#7c1220,var(--wine))',
      name: 'Mundo Limpio',
      sub: 'Reportes de calidad',
      zone: 'Los Prados',
      jobs: '121',
      rating: '⭐ 4.5',
      status: 'Suspendida',
      badgeClass: 'b-wine',
      badgeText: 'Suspendida'
    }
  ]);

  const handleCertify = (id: string, name: string) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: 'Certificada', badgeClass: 'b-ok', badgeText: '✔ Certificada' }
          : c
      )
    );
    showToast(`Empresa "${name}" certificada oficialmente. Visible en la app.`, 'success');
  };

  const handleReject = (id: string, name: string) => {
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: 'Suspendida', badgeClass: 'b-wine', badgeText: 'Rechazada' }
          : c
      )
    );
    showToast(`Empresa "${name}" rechazada.`, 'info');
  };

  const filtered = companies.filter((c) => {
    if (filter === 'certificadas') return c.status === 'Certificada';
    if (filter === 'por_certificar') return c.status === 'Por certificar';
    if (filter === 'suspendidas') return c.status === 'Suspendida';
    return true;
  });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${filter === 'todas' ? 'on' : ''}`} onClick={() => setFilter('todas')}>
          Todas · 27
        </div>
        <div className={`fchip ${filter === 'certificadas' ? 'on' : ''}`} onClick={() => setFilter('certificadas')}>
          Certificadas · 24
        </div>
        <div className={`fchip ${filter === 'por_certificar' ? 'on' : ''}`} onClick={() => setFilter('por_certificar')}>
          Por certificar · 2
        </div>
        <div className={`fchip ${filter === 'suspendidas' ? 'on' : ''}`} onClick={() => setFilter('suspendidas')}>
          Suspendidas · 1
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Zona</th>
              <th>Servicios</th>
              <th>Calificación</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="proto-co">
                    <div className="lg" style={{ background: c.gradient }}>
                      {c.initial}
                    </div>
                    <div>
                      <div className="nm">{c.name}</div>
                      <div className="sub">{c.sub}</div>
                    </div>
                  </div>
                </td>
                <td>{c.zone}</td>
                <td>{c.jobs}</td>
                <td className="proto-rating">{c.rating}</td>
                <td>
                  <span className={`proto-badge ${c.badgeClass}`}>{c.badgeText}</span>
                </td>
                <td>
                  {c.status === 'Por certificar' ? (
                    <>
                      <button className="tbtn pri" onClick={() => handleCertify(c.id, c.name)}>
                        Certificar
                      </button>
                      <button className="tbtn dg" onClick={() => handleReject(c.id, c.name)}>
                        Rechazar
                      </button>
                    </>
                  ) : c.status === 'Suspendida' ? (
                    <button className="tbtn" onClick={() => showToast(`Expediente de ${c.name} en auditoría.`, 'info')}>
                      Revisar
                    </button>
                  ) : (
                    <button className="tbtn" onClick={() => showToast(`Panel de gestión para ${c.name}`, 'info')}>
                      Gestionar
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

export const AdminVerificacionesPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'cola' | 'aprobadas' | 'rechazadas'>('cola');
  const [items, setItems] = useState([
    {
      id: 'v-1',
      icon: '🪪',
      name: 'Patricia Núñez',
      sub: 'CleanPro RD · Cédula + antecedentes · enviado hoy 9:12 AM',
      type: 'Personal',
      status: 'Pendiente',
      badgeClass: 'b-warn',
      btnLabel: 'Aprobar'
    },
    {
      id: 'v-2',
      icon: '🪪',
      name: 'Andrea Suero',
      sub: 'Brillo Total · Cédula + antecedentes · ayer',
      type: 'Personal',
      status: 'Pendiente',
      badgeClass: 'b-warn',
      btnLabel: 'Aprobar'
    },
    {
      id: 'v-3',
      icon: '🏢',
      name: 'Servi Hogar Express',
      sub: 'Certificación de empresa · RNC + póliza + representante · 2 días',
      type: 'Empresa',
      status: 'Pendiente',
      badgeClass: 'b-warn',
      btnLabel: 'Certificar'
    }
  ]);

  const handleApprove = (id: string, name: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: 'Aprobada', badgeClass: 'b-ok' } : i
      )
    );
    showToast(`Identidad de "${name}" aprobada con registro inmutable.`, 'success');
  };

  const handleReject = (id: string, name: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: 'Rechazada', badgeClass: 'b-wine' } : i
      )
    );
    showToast(`Verificación de "${name}" rechazada.`, 'info');
  };

  const filtered = items.filter((i) => {
    if (filter === 'cola') return i.status === 'Pendiente';
    if (filter === 'aprobadas') return i.status === 'Aprobada';
    if (filter === 'rechazadas') return i.status === 'Rechazada';
    return true;
  });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${filter === 'cola' ? 'on' : ''}`} onClick={() => setFilter('cola')}>
          Cola · 3
        </div>
        <div className={`fchip ${filter === 'aprobadas' ? 'on' : ''}`} onClick={() => setFilter('aprobadas')}>
          Aprobadas hoy · 7
        </div>
        <div className={`fchip ${filter === 'rechazadas' ? 'on' : ''}`} onClick={() => setFilter('rechazadas')}>
          Rechazadas · 1
        </div>
      </div>

      {filtered.map((item) => (
        <div key={item.id} className="vitem">
          <div className="doc">{item.icon}</div>
          <div className="info">
            <div className="nm">{item.name}</div>
            <div className="proto-muted">{item.sub}</div>
          </div>
          <span className={`proto-badge ${item.badgeClass}`}>{item.status}</span>
          {item.status === 'Pendiente' ? (
            <>
              <button className="tbtn pri" onClick={() => handleApprove(item.id, item.name)}>
                {item.btnLabel}
              </button>
              <button className="tbtn dg" onClick={() => handleReject(item.id, item.name)}>
                Rechazar
              </button>
            </>
          ) : (
            <span className="proto-muted" style={{ fontSize: '11px' }}>Registrado</span>
          )}
        </div>
      ))}

      <div className="proto-card" style={{ marginTop: '14px' }}>
        <p className="proto-muted" style={{ margin: 0 }}>
          La verificación de identidad del personal y la certificación de empresas es requisito para operar (RF-01 · alcance SOW §12.1). Toda decisión queda registrada para trazabilidad.
        </p>
      </div>
    </div>
  );
};

export const AdminPagosPane: React.FC<PaneProps> = () => {
  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Procesado hoy</div>
          <div className="vl">RD$186K</div>
          <div className="dl">64 transacciones</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Vía Azul</div>
          <div className="vl">71%</div>
          <div className="dl">RD$132K</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Vía CardNet</div>
          <div className="vl">29%</div>
          <div className="dl">RD$54K</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Reembolsos</div>
          <div className="vl">2</div>
          <div className="dl down">RD$4.2K</div>
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', marginTop: '14px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Transacción</th>
              <th>Hogar → Empresa</th>
              <th>Pasarela</th>
              <th>Monto</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>#PP-20416</b></td>
              <td>Ana R. → CleanPro RD</td>
              <td><span className="proto-badge b-gray">Azul</span></td>
              <td><b>RD$2,478</b></td>
              <td><span className="proto-badge b-ok">Aprobado</span></td>
              <td><button className="tbtn" onClick={() => showToast('Detalle de #PP-20416', 'info')}>Detalle</button></td>
            </tr>
            <tr>
              <td><b>#PP-20415</b></td>
              <td>Luis P. → Brillo Total</td>
              <td><span className="proto-badge b-gray">CardNet</span></td>
              <td><b>RD$1,156</b></td>
              <td><span className="proto-badge b-ok">Aprobado</span></td>
              <td><button className="tbtn" onClick={() => showToast('Detalle de #PP-20415', 'info')}>Detalle</button></td>
            </tr>
            <tr>
              <td><b>#PP-20414</b></td>
              <td>Sofía D. → CleanPro RD</td>
              <td><span className="proto-badge b-gray">Azul</span></td>
              <td><b>RD$3,010</b></td>
              <td><span className="proto-badge b-warn">Pendiente</span></td>
              <td><button className="tbtn" onClick={() => showToast('Detalle de #PP-20414', 'info')}>Detalle</button></td>
            </tr>
            <tr>
              <td><b>#PP-20410</b></td>
              <td>Carla V. → Hogar Limpio</td>
              <td><span className="proto-badge b-gray">CardNet</span></td>
              <td><b>RD$1,156</b></td>
              <td><span className="proto-badge b-wine">Reembolsado</span></td>
              <td><button className="tbtn" onClick={() => showToast('Detalle de reembolso #PP-20410', 'info')}>Detalle</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ textAlign: 'right', marginTop: '14px' }}>
        <button
          className="tbtn pri"
          style={{ padding: '9px 16px' }}
          onClick={() => showToast('Descargando archivo de conciliación bancaria Azul / CardNet...', 'success')}
        >
          ⬇ Conciliación (Azul / CardNet)
        </button>
      </div>
    </div>
  );
};

export const AdminDisputasPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'abiertas' | 'sla' | 'resueltas'>('abiertas');

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${filter === 'abiertas' ? 'on' : ''}`} onClick={() => setFilter('abiertas')}>
          Abiertas · 5
        </div>
        <div className={`fchip ${filter === 'sla' ? 'on' : ''}`} onClick={() => setFilter('sla')}>
          SLA por vencer · 2
        </div>
        <div className={`fchip ${filter === 'resueltas' ? 'on' : ''}`} onClick={() => setFilter('resueltas')}>
          Resueltas · 38
        </div>
      </div>

      <div className="vitem">
        <div className="doc">⚠️</div>
        <div className="info">
          <div className="nm">#TK-0912 · Servicio no completado</div>
          <div className="proto-muted">Jorge M. vs. Mundo Limpio · abierto hace 6 h · reembolso solicitado</div>
        </div>
        <span className="proto-badge b-wine">SLA 2 h</span>
        <button className="tbtn pri" onClick={() => showToast('Abriendo caso prioritario #TK-0912...', 'info')}>
          Atender
        </button>
      </div>

      <div className="vitem">
        <div className="doc">💬</div>
        <div className="info">
          <div className="nm">#TK-0911 · Reprogramación tardía</div>
          <div className="proto-muted">Carla V. vs. Hogar Limpio · abierto hace 1 día</div>
        </div>
        <span className="proto-badge b-warn">Media</span>
        <button className="tbtn" onClick={() => showToast('Abriendo ticket #TK-0911...', 'info')}>
          Atender
        </button>
      </div>

      <div className="vitem">
        <div className="doc">💳</div>
        <div className="info">
          <div className="nm">#TK-0908 · Cobro duplicado</div>
          <div className="proto-muted">Sofía D. · pasarela Azul · en revisión con soporte de pagos</div>
        </div>
        <span className="proto-badge b-tang">En proceso</span>
        <button className="tbtn" onClick={() => showToast('Revisando pasarela #TK-0908...', 'info')}>
          Ver
        </button>
      </div>

      <div className="vitem">
        <div className="doc">⭐</div>
        <div className="info">
          <div className="nm">#TK-0905 · Reseña en disputa</div>
          <div className="proto-muted">CleanPro RD reporta reseña injusta · moderación</div>
        </div>
        <span className="proto-badge b-gray">Baja</span>
        <button className="tbtn" onClick={() => showToast('Moderar reseña #TK-0905...', 'info')}>
          Moderar
        </button>
      </div>

      <div className="proto-card" style={{ marginTop: '14px' }}>
        <p className="proto-muted" style={{ margin: 0 }}>
          Canal de soporte y cancelación (HU-15). La cancelación por el hogar es posible hasta el inicio de la ejecución; iniciado el servicio, la vía es el ticket de soporte, gestionado aquí por el administrador.
        </p>
      </div>
    </div>
  );
};

export const AdminReportesPane: React.FC<PaneProps> = () => {
  return (
    <div className="proto-pane">
      <div className="proto-grid2b">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Ingresos por categoría</div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>🧹 Profunda</span>
              <b>RD$2.0M</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '52%', background: 'var(--wine)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>⚡ Express</span>
              <b>RD$1.3M</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '33%', background: 'var(--coral)' }}></div>
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>📦 Mudanza</span>
              <b>RD$0.6M</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '15%', background: 'var(--tang)' }}></div>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tendencia de calificación (plataforma)</div>
          </div>
          <svg width="100%" height="150" viewBox="0 0 300 150" preserveAspectRatio="none">
            <g stroke="#f0eae6" strokeWidth="1">
              <line x1="0" y1="40" x2="300" y2="40" />
              <line x1="0" y1="80" x2="300" y2="80" />
              <line x1="0" y1="120" x2="300" y2="120" />
            </g>
            <polyline
              fill="none"
              stroke="#d1465a"
              strokeWidth="3"
              strokeLinecap="round"
              points="10,95 60,88 110,80 160,70 210,58 260,50 295,44"
            />
          </svg>
          <div className="proto-muted" style={{ textAlign: 'center' }}>
            Promedio de la plataforma: <b style={{ color: 'var(--wine)' }}>4.8 ★</b>
          </div>
        </div>
      </div>

      <div className="proto-card" style={{ marginTop: '14px' }}>
        <div className="cardhead">
          <div className="t">Reportes MVP disponibles</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div style={{ border: '1px solid var(--line)', borderRadius: '12px', padding: '14px' }}>
            <div style={{ fontSize: '22px' }}>📊</div>
            <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '6px' }}>Ingresos y GMV</div>
            <button
              className="tbtn pri"
              style={{ marginTop: '10px' }}
              onClick={() => showToast('Exportando reporte de Ingresos y GMV...', 'success')}
            >
              ⬇ Exportar
            </button>
          </div>
          <div style={{ border: '1px solid var(--line)', borderRadius: '12px', padding: '14px' }}>
            <div style={{ fontSize: '22px' }}>🥧</div>
            <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '6px' }}>Mezcla por categoría</div>
            <button
              className="tbtn pri"
              style={{ marginTop: '10px' }}
              onClick={() => showToast('Exportando reporte de Mezcla por categoría...', 'success')}
            >
              ⬇ Exportar
            </button>
          </div>
          <div style={{ border: '1px solid var(--line)', borderRadius: '12px', padding: '14px' }}>
            <div style={{ fontSize: '22px' }}>⭐</div>
            <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '6px' }}>Tendencia de calidad</div>
            <button
              className="tbtn pri"
              style={{ marginTop: '10px' }}
              onClick={() => showToast('Exportando reporte de Tendencia de calidad...', 'success')}
            >
              ⬇ Exportar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminCuentasPane: React.FC<PaneProps> = () => {
  const [filter, setFilter] = useState<'todas' | 'hogares' | 'empresas' | 'admins'>('todas');

  const accounts = [
    {
      id: 'acc-1',
      initial: 'A',
      gradient: 'linear-gradient(135deg,var(--coral),var(--tang))',
      name: 'Ana Reyes',
      email: 'ana.reyes@gmail.com',
      role: 'Hogar',
      roleBadge: 'b-tang',
      date: 'Ene 2026',
      status: 'Activa',
      statusBadge: 'b-ok'
    },
    {
      id: 'acc-2',
      initial: 'C',
      gradient: 'linear-gradient(135deg,var(--wine),var(--red))',
      name: 'CleanPro RD',
      email: 'admin@cleanpro.do',
      role: 'Empresa',
      roleBadge: 'b-wine',
      date: '2023',
      status: 'Activa',
      statusBadge: 'b-ok'
    },
    {
      id: 'acc-3',
      initial: 'J',
      gradient: 'linear-gradient(135deg,var(--red),var(--coral))',
      name: 'Jorge M.',
      email: 'jorge.m@outlook.com',
      role: 'Hogar',
      roleBadge: 'b-tang',
      date: 'Mar 2026',
      status: 'Disputa activa',
      statusBadge: 'b-warn'
    },
    {
      id: 'acc-4',
      initial: 'R',
      gradient: 'linear-gradient(135deg,#7c1220,var(--wine))',
      name: 'Randy Made',
      email: 'randy@itsoluclick.do',
      role: 'Admin',
      roleBadge: 'b-gray',
      date: '2025',
      status: 'Activa',
      statusBadge: 'b-ok'
    }
  ];

  const filtered = accounts.filter((a) => {
    if (filter === 'hogares') return a.role === 'Hogar';
    if (filter === 'empresas') return a.role === 'Empresa';
    if (filter === 'admins') return a.role === 'Admin';
    return true;
  });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div className={`fchip ${filter === 'todas' ? 'on' : ''}`} onClick={() => setFilter('todas')}>
          Todas
        </div>
        <div className={`fchip ${filter === 'hogares' ? 'on' : ''}`} onClick={() => setFilter('hogares')}>
          Hogares · 1,842
        </div>
        <div className={`fchip ${filter === 'empresas' ? 'on' : ''}`} onClick={() => setFilter('empresas')}>
          Empresas · 27
        </div>
        <div className={`fchip ${filter === 'admins' ? 'on' : ''}`} onClick={() => setFilter('admins')}>
          Admins · 3
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Tipo</th>
              <th>Alta</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id}>
                <td>
                  <div className="proto-co">
                    <div className="lg" style={{ background: a.gradient }}>
                      {a.initial}
                    </div>
                    <div>
                      <div className="nm">{a.name}</div>
                      <div className="sub">{a.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`proto-badge ${a.roleBadge}`}>{a.role}</span>
                </td>
                <td>{a.date}</td>
                <td>
                  <span className={`proto-badge ${a.statusBadge}`}>{a.status}</span>
                </td>
                <td>
                  <button className="tbtn" onClick={() => showToast(`Gestionar cuenta ${a.name}`, 'info')}>
                    Gestionar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
