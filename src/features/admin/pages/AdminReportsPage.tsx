import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, CalendarDays, Building2, Download, Percent, Receipt, Star, Wallet } from 'lucide-react';
import { adminReportRepo } from '../services';
import type { AdminReport, ReportType } from '../types';
import { mensajeError } from '../components/Lista';
import { useConsulta } from '@/hooks/useConsulta';
import { usePestana } from '@/hooks/usePestana';
import { PageHead } from '@/components/ui/PageHead';
import { Pestanas } from '@/components/ui/Pestanas';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Tarjeta, ListaDatos } from '@/components/ui/Tarjeta';
import { Tabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { GraficoBarras } from '@/components/ui/graficos/GraficoBarras';
import { GraficoLinea } from '@/components/ui/graficos/GraficoLinea';
import { ESTADO_EMPRESA, ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { dineroRD, kRD, mesCorto, mesLargo } from '@/utils/formato';
import { downloadText } from '@/utils/csv';
import { rangoPeriodo } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';

const PESTANAS: ReportType[] = ['ingresos', 'reservas', 'calificaciones', 'empresas'];

const ITEMS_PESTANAS = [
  { clave: 'ingresos', etiqueta: 'Ingresos', icono: <Banknote /> },
  { clave: 'reservas', etiqueta: 'Reservas', icono: <CalendarDays /> },
  { clave: 'calificaciones', etiqueta: 'Calificaciones', icono: <Star /> },
  { clave: 'empresas', etiqueta: 'Empresas', icono: <Building2 /> },
];

const NOTA_CATEGORIA =
  'Cada reserva cuenta con el nombre que tenía la categoría al reservarse, aunque después se haya renombrado o retirado.';

const sinPrefijo = (nombre: string): string => nombre.replace(/^Limpieza\s+/, '');

/** Estado (clave de la API) → insignia con el texto y el color del prototipo; una clave desconocida se muestra tal cual. */
function InsigniaEstado({
  clave,
  mapa,
}: {
  clave: string;
  mapa: Record<string, readonly [string, 'neu' | 'info' | 'tang' | 'warn' | 'ok' | 'bad' | 'wine']>;
}) {
  const [etiqueta, tono] = mapa[clave] ?? [clave, 'neu' as const];
  return <Badge tono={tono}>{etiqueta}</Badge>;
}

function Ingresos({ r }: { r: AdminReport }) {
  const t = r.totals;
  return (
    <>
      <Mosaicos
        items={[
          { icono: <Receipt />, color: 'info', valor: t?.payments ?? 0, etiqueta: 'Pagos' },
          {
            icono: <Banknote />,
            color: 'wine',
            valor: dineroRD(t?.grossRD ?? 0),
            etiqueta: 'Ingreso bruto',
            // Solo cuando hubo reembolsos: el prototipo no lo muestra, pero la cifra existía y no se pierde.
            sub: t && t.refundedRD > 0 ? `Reembolsado: ${dineroRD(t.refundedRD)}` : undefined,
            tonoSub: 'bad',
          },
          { icono: <Percent />, color: 'tang', valor: dineroRD(t?.commissionRD ?? 0), etiqueta: 'Comisión de Poppins' },
          { icono: <Wallet />, color: 'ok', valor: dineroRD(t?.netRD ?? 0), etiqueta: 'Neto para empresas' },
        ]}
      />
      <div className="grid2 eq">
        <Tarjeta titulo="Por categoría" descripcion={NOTA_CATEGORIA} plana>
          {r.byCategory.length === 0 ? (
            <EmptyState title="Sin cobros" description="No hay cobros por categoría en este periodo." />
          ) : (
            <Tabla
              centrar
              filas={r.byCategory}
              idFila={(f) => f.key}
              columnas={[
                { clave: 'clave', titulo: 'Clave', celda: (f) => <b>{f.key}</b> },
                { clave: 'pagos', titulo: 'Pagos', num: true, celda: (f) => f.payments },
                { clave: 'bruto', titulo: 'Bruto', num: true, celda: (f) => dineroRD(f.grossRD) },
                { clave: 'comision', titulo: 'Comisión', num: true, celda: (f) => dineroRD(f.commissionRD) },
                { clave: 'neto', titulo: 'Neto', num: true, celda: (f) => dineroRD(f.netRD) },
              ]}
            />
          )}
        </Tarjeta>
        <Tarjeta titulo="Bruto por categoría">
          {r.byCategory.length === 0 ? (
            <EmptyState title="Sin datos" description="No hay cobros para graficar en este periodo." />
          ) : (
            <GraficoBarras
              datos={r.byCategory.map((f) => ({ etiqueta: sinPrefijo(f.key), valor: f.grossRD }))}
              formato={kRD}
            />
          )}
        </Tarjeta>
      </div>
      {r.byMethod.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Tarjeta titulo="Por método de pago" plana>
            <Tabla
              centrar
              filas={r.byMethod}
              idFila={(f) => f.key}
              columnas={[
                { clave: 'clave', titulo: 'Clave', celda: (f) => <b>{f.key}</b> },
                { clave: 'pagos', titulo: 'Pagos', num: true, celda: (f) => f.payments },
                { clave: 'bruto', titulo: 'Bruto', num: true, celda: (f) => dineroRD(f.grossRD) },
                { clave: 'comision', titulo: 'Comisión', num: true, celda: (f) => dineroRD(f.commissionRD) },
                { clave: 'neto', titulo: 'Neto', num: true, celda: (f) => dineroRD(f.netRD) },
              ]}
            />
          </Tarjeta>
        </div>
      )}
      {r.adjustments && (
        <div style={{ marginTop: 16 }}>
          <Tarjeta titulo="Ajustes del periodo" descripcion="Aparte de los cobros">
            <ListaDatos
              filas={[
                ['Cargos', `${r.adjustments.charges.count} por ${dineroRD(r.adjustments.charges.amountRD)}`],
                ['Abonos', `${r.adjustments.credits.count} por ${dineroRD(r.adjustments.credits.amountRD)}`],
              ]}
            />
          </Tarjeta>
        </div>
      )}
    </>
  );
}

function Reservas({ r }: { r: AdminReport }) {
  const etiqueta = (clave: string) => (ESTADO_RESERVA as Record<string, readonly [string, string]>)[clave]?.[0] ?? clave;
  if (r.rows.length === 0) {
    return <EmptyState title="Sin reservas" description="No hay reservas en este periodo." />;
  }
  return (
    <div className="grid2">
      <Tarjeta titulo="Reservas por estado">
        <GraficoBarras datos={r.rows.map((f) => ({ etiqueta: etiqueta(f.key), valor: f.count }))} />
      </Tarjeta>
      <Tarjeta titulo="Detalle" plana>
        <Tabla
          filas={r.rows}
          idFila={(f) => f.key}
          columnas={[
            { clave: 'estado', titulo: 'Estado', celda: (f) => <InsigniaEstado clave={f.key} mapa={ESTADO_RESERVA} /> },
            { clave: 'cantidad', titulo: 'Cantidad', num: true, celda: (f) => <b>{f.count}</b> },
          ]}
        />
      </Tarjeta>
    </div>
  );
}

function Calificaciones({ r }: { r: AdminReport }) {
  if (r.trend.length === 0) {
    return <EmptyState title="Sin reseñas" description="No hay calificaciones en este periodo." />;
  }
  return (
    <div className="grid2">
      <Tarjeta titulo="Tendencia de calificaciones">
        <GraficoLinea
          datos={r.trend.map((t) => ({ etiqueta: mesCorto(t.month), valor: t.average }))}
          max={5}
          formato={(v) => v.toFixed(1)}
        />
      </Tarjeta>
      <Tarjeta titulo="Por mes" plana>
        <Tabla
          filas={r.trend}
          idFila={(t) => t.month}
          columnas={[
            { clave: 'mes', titulo: 'Mes', celda: (t) => mesLargo(t.month) },
            { clave: 'resenas', titulo: 'Reseñas', num: true, celda: (t) => t.reviews },
            { clave: 'promedio', titulo: 'Promedio', num: true, celda: (t) => <b>{t.average}</b> },
          ]}
        />
      </Tarjeta>
    </div>
  );
}

function Empresas({ r }: { r: AdminReport }) {
  if (r.rows.length === 0) {
    return <EmptyState title="Sin empresas" description="No hay empresas para mostrar en este periodo." />;
  }
  return (
    <Tarjeta titulo="Empresas por estado" plana>
      <Tabla
        filas={r.rows}
        idFila={(f) => f.key}
        columnas={[
          { clave: 'estado', titulo: 'Estado', celda: (f) => <InsigniaEstado clave={f.key} mapa={ESTADO_EMPRESA} /> },
          { clave: 'cantidad', titulo: 'Cantidad', num: true, celda: (f) => <b>{f.count}</b> },
        ]}
      />
    </Tarjeta>
  );
}

/** El contenido de una pestaña con su propio rango; se vuelve a montar al cambiar pestaña o fechas. */
function Contenido({ tipo, desde, hasta }: { tipo: ReportType; desde: string; hasta: string }) {
  const consulta = useConsulta(() => adminReportRepo.get(tipo, { desde, hasta }));
  if (consulta.cargando && !consulta.dato) return <LoadingSkeleton rows={4} />;
  if (consulta.error || !consulta.dato) {
    return <ErrorState message={mensajeError(consulta.error, 'No se pudo cargar el reporte.')} onRetry={consulta.recargar} />;
  }
  const r = consulta.dato;
  if (tipo === 'ingresos') return <Ingresos r={r} />;
  if (tipo === 'reservas') return <Reservas r={r} />;
  if (tipo === 'calificaciones') return <Calificaciones r={r} />;
  return <Empresas r={r} />;
}

/**
 * A11 · Reportes (/admin/reportes). Pestañas y fechas viven en la URL (`?tab=&desde=&hasta=`). Todas las
 * cifras salen de `GET /admin/reportes/{tipo}?desde&hasta`; el navegador no suma ni recalcula nada. «Exportar CSV»
 * pide la misma ruta con `formato=csv`.
 */
export const AdminReportsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const tipo = usePestana(PESTANAS, 'ingresos') as ReportType;
  const inicial = rangoPeriodo('mes');
  const desde = params.get('desde') || inicial.from;
  const hasta = params.get('hasta') || inicial.to;
  const [exportando, setExportando] = useState(false);

  const cambiarFecha = (clave: 'desde' | 'hasta', valor: string) => {
    const nuevos = new URLSearchParams(params);
    if (valor) nuevos.set(clave, valor);
    else nuevos.delete(clave);
    setParams(nuevos, { replace: true });
  };

  const exportar = async () => {
    setExportando(true);
    try {
      const csv = await adminReportRepo.downloadCsv(tipo, { desde, hasta });
      downloadText(`poppins-reporte-${tipo}.csv`, csv);
      showToast(`Reporte de ${tipo} descargado (CSV).`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo descargar el reporte.'), 'error');
    } finally {
      setExportando(false);
    }
  };

  const rangoValido = desde <= hasta;

  return (
    <>
      <PageHead titulo="Reportes" subtitulo="Ingresos, reservas, calificaciones y empresas por periodo">
        <input
          className="inp"
          type="date"
          value={desde}
          aria-label="Desde"
          style={{ height: 36, width: 150 }}
          onChange={(e) => cambiarFecha('desde', e.target.value)}
        />
        <input
          className="inp"
          type="date"
          value={hasta}
          aria-label="Hasta"
          style={{ height: 36, width: 150 }}
          onChange={(e) => cambiarFecha('hasta', e.target.value)}
        />
        <Button variant="secondary" icon={<Download />} isLoading={exportando} disabled={!rangoValido} onClick={exportar}>
          Exportar CSV
        </Button>
      </PageHead>
      <Pestanas items={ITEMS_PESTANAS} activa={tipo} conservar />
      {rangoValido ? (
        <Contenido key={`${tipo}|${desde}|${hasta}`} tipo={tipo} desde={desde} hasta={hasta} />
      ) : (
        <EmptyState title="Rango de fechas no válido" description="La fecha «Desde» debe ser anterior o igual a «Hasta»." />
      )}
    </>
  );
};

export default AdminReportsPage;
