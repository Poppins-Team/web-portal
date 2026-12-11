import React, { useCallback, useEffect, useState } from 'react';
import { adminReportRepo } from '../services';
import type { AdminReport, ReportType } from '../types';
import { estiloCampo, mensajeError } from '../components/Lista';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatCurrencyRD } from '@/utils/format';
import { downloadText } from '@/utils/csv';
import { rangoPeriodo } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';

const TIPOS: { valor: ReportType; etiqueta: string }[] = [
  { valor: 'ingresos', etiqueta: 'Ingresos' },
  { valor: 'reservas', etiqueta: 'Reservas' },
  { valor: 'calificaciones', etiqueta: 'Calificaciones' },
  { valor: 'empresas', etiqueta: 'Empresas' },
];

/**
 * A11 · Reportes operativos (/admin/reportes). Todas las cifras salen de
 * `GET /admin/reportes/{tipo}?desde&hasta` (JSON para la pantalla y `formato=csv` para exportar);
 * el navegador no suma ni recalcula nada.
 */
export const AdminReportsPage: React.FC = () => {
  const inicial = rangoPeriodo('mes');
  const [tipo, setTipo] = useState<ReportType>('ingresos');
  const [desde, setDesde] = useState(inicial.from);
  const [hasta, setHasta] = useState(inicial.to);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [report, setReport] = useState<AdminReport | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setReport(await adminReportRepo.get(tipo, { desde, hasta }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [tipo, desde, hasta]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await adminReportRepo.downloadCsv(tipo, { desde, hasta });
      downloadText(`poppins-reporte-${tipo}.csv`, csv);
      showToast(`Reporte de ${tipo} descargado (CSV).`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo descargar el reporte.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {TIPOS.map((t) => (
          <div key={t.valor} className={`fchip ${tipo === t.valor ? 'on' : ''}`} onClick={() => setTipo(t.valor)} role="button" tabIndex={0}>
            {t.etiqueta}
          </div>
        ))}
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          Desde
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} style={{ ...estiloCampo, width: 150 }} />
        </label>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Hasta
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} style={{ ...estiloCampo, width: 150 }} />
        </label>
        <button className="tbtn pri" disabled={exporting} onClick={handleExport}>
          {exporting ? 'Exportando…' : '⬇ Exportar CSV'}
        </button>
      </div>

      {loading && !report ? (
        <LoadingSkeleton rows={4} />
      ) : error || !report ? (
        <ErrorState message={mensajeError(error, 'No se pudo cargar el reporte.')} onRetry={load} />
      ) : (
        <>
          {report.totals && (
            <div className="kpis">
              <div className="kpi c1">
                <div className="lb">Pagos</div>
                <div className="vl">{report.totals.payments}</div>
                <div className="dl">
                  {report.from} → {report.to}
                </div>
              </div>
              <div className="kpi c2">
                <div className="lb">Ingreso bruto</div>
                <div className="vl">{formatCurrencyRD(report.totals.grossRD)}</div>
                <div className="dl">Reembolsado: {formatCurrencyRD(report.totals.refundedRD)}</div>
              </div>
              <div className="kpi c3">
                <div className="lb">Comisión de Poppins</div>
                <div className="vl">{formatCurrencyRD(report.totals.commissionRD)}</div>
              </div>
              <div className="kpi c4">
                <div className="lb">Neto para empresas</div>
                <div className="vl">{formatCurrencyRD(report.totals.netRD)}</div>
              </div>
            </div>
          )}

          {/* G8: los ajustes van aparte; no entran en los totales, que son cobros. */}
          {report.adjustments && (
            <section aria-label="Ajustes del periodo" className="proto-card" style={{ marginTop: 16 }}>
              <div className="cardhead">
                <div className="t">Ajustes a empresas (aparte de los cobros)</div>
              </div>
              <div style={{ display: 'flex', gap: 24, fontSize: 12.5, padding: '0 4px 8px' }}>
                <span>
                  Cargos: <b>{report.adjustments.charges.count}</b> por <b>{formatCurrencyRD(report.adjustments.charges.amountRD)}</b>
                </span>
                <span>
                  Abonos: <b>{report.adjustments.credits.count}</b> por <b>{formatCurrencyRD(report.adjustments.credits.amountRD)}</b>
                </span>
              </div>
            </section>
          )}

          {[
            {
              titulo: 'Por categoría',
              filas: report.byCategory,
              nota: 'Cada reserva cuenta con el nombre que tenía la categoría al reservarse, aunque después se haya renombrado o retirado.',
            },
            { titulo: 'Por método de pago', filas: report.byMethod, nota: null },
          ]
            .filter((g) => g.filas.length > 0)
            .map((g) => (
              <div key={g.titulo} className="proto-card" style={{ marginTop: 16, overflowX: 'auto' }}>
                <div className="cardhead">
                  <div className="t">{g.titulo}</div>
                  {g.nota && (
                    <span className="proto-muted" style={{ fontSize: 11 }}>
                      {g.nota}
                    </span>
                  )}
                </div>
                <table className="proto-table">
                  <thead>
                    <tr>
                      <th>Clave</th>
                      <th>Pagos</th>
                      <th>Bruto</th>
                      <th>Reembolsado</th>
                      <th>Comisión</th>
                      <th>Neto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.filas.map((f) => (
                      <tr key={f.key}>
                        <td>
                          <b>{f.key}</b>
                        </td>
                        <td>{f.payments}</td>
                        <td>{formatCurrencyRD(f.grossRD)}</td>
                        <td>{formatCurrencyRD(f.refundedRD)}</td>
                        <td>{formatCurrencyRD(f.commissionRD)}</td>
                        <td>{formatCurrencyRD(f.netRD)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {report.rows.length > 0 && (
            <div className="proto-card" style={{ marginTop: 16 }}>
              <div className="cardhead">
                <div className="t">Detalle</div>
              </div>
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Clave</th>
                    <th>Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((f) => (
                    <tr key={f.key}>
                      <td>
                        <b>{f.key}</b>
                      </td>
                      <td>{f.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report.trend.length > 0 && (
            <div className="proto-card" style={{ marginTop: 16 }}>
              <div className="cardhead">
                <div className="t">Tendencia de calificaciones</div>
              </div>
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Mes</th>
                    <th>Reseñas</th>
                    <th>Promedio</th>
                  </tr>
                </thead>
                <tbody>
                  {report.trend.map((t) => (
                    <tr key={t.month}>
                      <td>{t.month}</td>
                      <td>{t.reviews}</td>
                      <td>{t.average} ★</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!report.totals &&
            report.byCategory.length === 0 &&
            report.byMethod.length === 0 &&
            report.rows.length === 0 &&
            report.trend.length === 0 && (
              <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                No hay datos en este periodo.
              </p>
            )}
        </>
      )}
    </div>
  );
};

export default AdminReportsPage;
