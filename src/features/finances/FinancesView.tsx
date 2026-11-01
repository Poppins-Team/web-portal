import React, { useEffect, useState } from 'react';
import { financeRepository } from '@/repositories';
import { FinanceSummary } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';

export const FinancesView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [finances, setFinances] = useState<FinanceSummary | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await financeRepository.getSummary();
        setFinances(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleExport = () => {
    showToast('Exportando reporte financiero en formato PDF / CSV...', 'success');
  };

  if (loading || !finances) {
    return <LoadingSkeleton rows={5} />;
  }

  const maxAmount = Math.max(...finances.weeklyChart.map((c) => c.amount));

  return (
    <div className="proto-pane">
      {/* 3 KPIs con borde lateral de color oficial */}
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi c1">
          <div className="lb">Facturación Bruta</div>
          <div className="vl">{formatCurrencyRD(finances.grossIncome)}</div>
          <div className="dl up">Facturación total acumulada</div>
        </div>

        <div className="kpi c2">
          <div className="lb">Comisión Poppins (15%)</div>
          <div className="vl">-{formatCurrencyRD(finances.commission)}</div>
          <div className="dl down">Retención por pasarela y uso</div>
        </div>

        <div className="kpi c3">
          <div className="lb">Neto a Liquidar</div>
          <div className="vl" style={{ color: 'var(--ok)' }}>
            {formatCurrencyRD(finances.netIncome)}
          </div>
          <div className="dl up">Disponible para transferencia</div>
        </div>
      </div>

      {/* Grid 2b: Tendencia Semanal + Resumen de Mezcla */}
      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Ingresos semanales</div>
            <div className="a" onClick={handleExport}>
              Exportar
            </div>
          </div>
          <div className="bars">
            {finances.weeklyChart.map((col, idx) => {
              const heightPercent = Math.max(15, Math.round((col.amount / maxAmount) * 100));
              const isHl = idx === finances.weeklyChart.length - 1;

              return (
                <div key={col.day} className={`bar ${isHl ? 'hl' : ''}`}>
                  <div className="col" style={{ height: `${heightPercent}%` }}></div>
                  <div className="lb">{col.day}</div>
                </div>
              );
            })}
          </div>
        </div>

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
      </div>

      {/* Tabla de Movimientos Financieros */}
      <div className="proto-card" style={{ marginTop: '16px', padding: '8px 10px' }}>
        <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Movimientos recientes</span>
          <button className="tbtn pri" onClick={handleExport}>
            ⬇ Exportar reporte (PDF / CSV)
          </button>
        </div>

        <table className="proto-table">
          <thead>
            <tr>
              <th>Reserva</th>
              <th>Fecha</th>
              <th>Servicio</th>
              <th>Bruto</th>
              <th>Comisión (15%)</th>
              <th>Neto a Liquidar</th>
              <th>Pasarela</th>
            </tr>
          </thead>
          <tbody>
            {finances.transactions.map((t) => (
              <tr key={t.id}>
                <td>
                  <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{t.bookingId}</b>
                </td>
                <td>{formatDateShort(t.date)}</td>
                <td>{t.serviceName}</td>
                <td>
                  <b>{formatCurrencyRD(t.grossAmount)}</b>
                </td>
                <td style={{ color: 'var(--red)' }}>
                  -{formatCurrencyRD(t.commissionAmount)}
                </td>
                <td style={{ color: 'var(--ok)', fontWeight: 700 }}>
                  {formatCurrencyRD(t.netAmount)}
                </td>
                <td>
                  <span className="proto-badge b-gray">Azul / CardNet</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FinancesView;
