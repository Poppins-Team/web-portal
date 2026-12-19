import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, Download, Info, Receipt, Repeat, Timer } from 'lucide-react';
import { financeRepository } from '@/repositories';
import { useConsulta } from '@/hooks/useConsulta';
import { PageHead } from '@/components/ui/PageHead';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { GraficoBarras } from '@/components/ui/graficos/GraficoBarras';
import { GraficoLinea } from '@/components/ui/graficos/GraficoLinea';
import { dineroRD, fechaCorta } from '@/utils/formato';
import { downloadText } from '@/utils/csv';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';
import { rangoPeriodo, type Periodo } from '@/utils/dates';

const PERIODOS: { valor: Periodo; etiqueta: string }[] = [
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
  { valor: 'trimestre', etiqueta: 'Trimestre' },
  { valor: 'todo', etiqueta: 'Todo' },
];

/** La API entrega tasas como proporción (0 a 1); aquí solo se les da formato. */
function porcentaje(tasa: number | null): string {
  return tasa === null ? '—' : `${Math.round(tasa * 100)}%`;
}

const sinPrefijo = (nombre: string): string => nombre.replace(/^Limpieza\s+/, '');

function Contenido({ periodo }: { periodo: Periodo }) {
  const consulta = useConsulta(() => financeRepository.getMetrics(rangoPeriodo(periodo)));
  if (consulta.cargando && !consulta.dato) return <LoadingSkeleton rows={5} />;
  if (consulta.error || !consulta.dato) {
    return <ErrorState message={getErrorMessage(consulta.error, 'No fue posible cargar las métricas.')} onRetry={consulta.recargar} />;
  }
  const m = consulta.dato;
  const totalResenas = m.ratingTrend.reduce((suma, p) => suma + p.reviews, 0);
  return (
    <>
      <Mosaicos
        items={[
          {
            icono: <Banknote />,
            color: 'wine',
            valor: dineroRD(m.grossIncome),
            etiqueta: 'Ingresos brutos',
            sub: `${dineroRD(m.netIncome)} netos`,
            tonoSub: 'ok',
          },
          {
            icono: <Receipt />,
            color: 'tang',
            valor: dineroRD(m.averageTicket),
            etiqueta: 'Ticket promedio',
            sub: 'por reserva pagada',
            tonoSub: 'neu',
          },
          {
            icono: <Timer />,
            color: 'info',
            valor: porcentaje(m.punctuality.rate),
            etiqueta: 'Puntualidad',
            sub: (
              <>
                {m.punctuality.onTime} de {m.punctuality.measured} a tiempo
                <small style={{ display: 'block', marginTop: 2, fontWeight: 400, opacity: 0.8 }}>
                  Tolerancia: {m.punctualityToleranceMinutes} min
                </small>
              </>
            ),
            tonoSub: 'neu',
          },
          {
            icono: <Repeat />,
            color: 'ok',
            valor: porcentaje(m.repurchase.rate),
            etiqueta: 'Recompra',
            sub: `${m.repurchase.repeating} de ${m.repurchase.households} hogares`,
            tonoSub: 'neu',
          },
        ]}
      />
      <div className="grid2">
        <Tarjeta titulo="Servicios completados por categoría" descripcion="Catálogo de Poppins">
          {m.servicesByCategory.length === 0 ? (
            <EmptyState title="Sin servicios" description="No hay servicios completados en este periodo." />
          ) : (
            <GraficoBarras datos={m.servicesByCategory.map((c) => ({ etiqueta: sinPrefijo(c.name), valor: c.completed }))} />
          )}
        </Tarjeta>
        <Tarjeta titulo="Tendencia de calificación (por semana)" descripcion={`${totalResenas} reseñas en total`}>
          {m.ratingTrend.length === 0 ? (
            <EmptyState title="Sin reseñas" description="No hay reseñas en este periodo." />
          ) : (
            <>
              <GraficoLinea
                datos={m.ratingTrend.map((p) => ({ etiqueta: fechaCorta(p.week), valor: p.average }))}
                max={5}
                formato={(v) => v.toFixed(1)}
              />
              <p className="note" style={{ margin: '8px 0 0' }}>
                <Info />
                Las semanas sin reseñas se muestran en cero.
              </p>
            </>
          )}
        </Tarjeta>
      </div>
    </>
  );
}

/**
 * Métricas del negocio (/empresa/metricas). Todo sale de `GET /empresa/metricas?desde&hasta`; el periodo vive
 * en la URL (`?periodo=`) y «Exportar reporte (CSV)» pide la misma ruta con `formato=csv`. El navegador no
 * recalcula nada.
 */
export const MetricsView: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const pedido = params.get('periodo');
  const periodo: Periodo = PERIODOS.some((p) => p.valor === pedido) ? (pedido as Periodo) : 'mes';
  const [exportando, setExportando] = useState(false);

  const exportar = async () => {
    setExportando(true);
    try {
      const csv = await financeRepository.exportMetricsCsv(rangoPeriodo(periodo));
      downloadText(`poppins-metricas-${periodo}.csv`, csv);
      showToast('Reporte de métricas exportado (CSV).', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo exportar el reporte.'), 'error');
    } finally {
      setExportando(false);
    }
  };

  return (
    <>
      <PageHead titulo="Métricas" subtitulo="Cómo va tu empresa en el periodo">
        <FiltrosEstado
          etiquetaAria="Periodo"
          opciones={PERIODOS}
          valor={periodo}
          onCambiar={(v) => setParams({ periodo: v }, { replace: true })}
        />
        <Button variant="secondary" icon={<Download />} isLoading={exportando} onClick={exportar}>
          Exportar reporte (CSV)
        </Button>
      </PageHead>
      <Contenido key={periodo} periodo={periodo} />
    </>
  );
};

export default MetricsView;
