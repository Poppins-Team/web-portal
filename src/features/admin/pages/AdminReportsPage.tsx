import React, { useEffect, useMemo, useState } from 'react';
import { Booking } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatCurrencyRD } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { adminBookingRepo, adminCompanyRepo, adminReportRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { getErrorMessage } from '@/lib/api';

/**
 * A11 · Reportes operativos (/admin/reportes)
 * Consulta métricas reales y permite exportar CSV directamente desde la API (/admin/reportes/{tipo}).
 */
export const AdminReportsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [certifiedCompanies, setCertifiedCompanies] = useState(0);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      adminBookingRepo.list().catch(() => []),
      adminCompanyRepo.list().catch(() => []),
    ])
      .then(([b, c]) => {
        setBookings(b);
        setCertifiedCompanies(c.filter((comp) => comp.status === 'certificada').length);
      })
      .finally(() => setLoading(false));
  }, []);

  const report = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelada');
    return {
      activeCount: active.length,
      completedCount: active.filter((b) => b.status === 'completada').length,
      totalVolume: active.reduce((s, b) => s + b.totalAmount, 0),
    };
  }, [bookings]);

  const handleExport = async (tipo: 'ingresos' | 'reservas' | 'calificaciones' | 'empresas') => {
    if (!actor) return;
    setExporting(tipo);
    try {
      const csv = await adminReportRepo.downloadCsv(actor, tipo);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `poppins-reporte-${tipo}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Reporte de ${tipo} descargado (CSV).`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo descargar el reporte.'), 'error');
    } finally {
      setExporting(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Reservas activas</div>
          <div className="vl">{report.activeCount}</div>
          <div className="dl">{report.completedCount} completadas</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Volumen facturado</div>
          <div className="vl">{formatCurrencyRD(report.totalVolume)}</div>
          <div className="dl">Montos entregados por la API</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Empresas certificadas</div>
          <div className="vl">{certifiedCompanies}</div>
          <div className="dl">Elegibles en el marketplace</div>
        </div>
      </div>

      <div className="proto-card" style={{ marginTop: 16 }}>
        <div className="cardhead">
          <div className="t">Exportar reportes oficiales (CSV desde API)</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {(['ingresos', 'reservas', 'calificaciones', 'empresas'] as const).map((tipo) => (
            <button
              key={tipo}
              className="tbtn pri"
              disabled={exporting === tipo}
              onClick={() => handleExport(tipo)}
            >
              {exporting === tipo ? 'Exportando…' : `⬇ Exportar ${tipo} (CSV)`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminReportsPage;
