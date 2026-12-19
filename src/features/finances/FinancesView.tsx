import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, Download, Hourglass, Percent, Undo2, Wallet } from 'lucide-react';
import { financeRepository } from '@/repositories';
import { useAuthStore } from '@/store/authStore';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { PageHead } from '@/components/ui/PageHead';
import { Buscador } from '@/components/ui/Buscador';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { Resaltado } from '@/components/ui/Persona';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { LIQUIDACION } from '@/components/ui/estadosInsignia';
import { useListaServidor, useParamsUrl } from '@/features/admin/hooks';
import { mensajeError } from '@/features/admin/components/Lista';
import type { FinanceTransaction } from '@/types';
import { dineroRD, fechaCorta, fechaLarga } from '@/utils/formato';
import { downloadCSV, montoCSV } from '@/utils/csv';
import { rangoPeriodo, type Periodo } from '@/utils/dates';
import { clampPageLimit, getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

type PeriodoVisible = Exclude<Periodo, 'trimestre'>;
type Liquidacion = '' | 'por_liquidar' | 'liquidada';

const PERIODOS: { valor: PeriodoVisible; etiqueta: string }[] = [
  { valor: 'semana', etiqueta: 'Esta semana' },
  { valor: 'mes', etiqueta: 'Este mes' },
  { valor: 'todo', etiqueta: 'Todo el historial' },
];
const CHIPS: Array<[Exclude<Liquidacion, ''>, string]> = [
  ['por_liquidar', 'Por liquidar'],
  ['liquidada', 'Liquidadas'],
];

/** Los cuatro mosaicos del periodo: los totales los calcula la API (`GET /empresa/metricas`); el portal solo les da formato. */
const MosaicosIngresos: React.FC<{ periodo: PeriodoVisible }> = ({ periodo }) => {
  const consulta = useConsulta(() => financeRepository.getMetrics(rangoPeriodo(periodo)));
  const m = consulta.dato;
  const comun = { cargando: consulta.cargando && !m, error: Boolean(consulta.error) && !m, alReintentar: consulta.recargar };
  return (
    <Mosaicos
      items={[
        { icono: <Banknote />, color: 'wine', valor: m ? dineroRD(m.grossIncome) : '—', etiqueta: 'Ingresos brutos', sub: m ? `${m.paidBookings} reservas pagadas` : undefined, tonoSub: 'neu', ...comun },
        { icono: <Percent />, color: 'tang', valor: m ? dineroRD(m.commission) : '—', etiqueta: 'Comisión Poppins', sub: 'Calculada por la plataforma', tonoSub: 'neu', ...comun },
        { icono: <Wallet />, color: 'ok', valor: m ? dineroRD(m.netIncome) : '—', etiqueta: 'Ingresos netos', sub: 'Lo que se te liquida', tonoSub: 'ok', ...comun },
        { icono: <Undo2 />, color: 'bad', valor: m ? dineroRD(m.refunded) : '—', etiqueta: 'Reembolsado a hogares', sub: 'En el periodo seleccionado', tonoSub: 'neu', ...comun },
      ]}
    />
  );
};

const nombreArchivo = (nombre: string): string => {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `pagos_${limpio || 'empresa'}.csv`;
};

/**
 * M10-V05 · Pagos e ingresos de la empresa (`/empresa/ingresos`). El periodo (Esta semana, Este mes o Todo el historial) aplica `desde` y `hasta` a
 * `GET /empresa/metricas` y a `GET /empresa/pagos`, que también recibe la liquidación (chips con número real) y el buscador por código (BE-009, de 2
 * caracteres). «Neto por liquidar» sale de `resumen.netoPorLiquidarCentavos` (BE-014) y puede ser negativo. «Exportar CSV» (M10-A01) recorre todas las
 * páginas con los filtros activos: la ruta no ofrece `formato=csv`. El navegador no suma ni calcula montos.
 */
export const FinancesView: React.FC = () => {
  const navigate = useNavigate();
  const url = useParamsUrl();
  const nombreEmpresa = useAuthStore((s) => s.user?.empresa?.nombreComercial ?? s.user?.name ?? '');
  const [exportando, setExportando] = useState(false);

  const periodoUrl = url.get('periodo');
  const periodo: PeriodoVisible = PERIODOS.some((p) => p.valor === periodoUrl) ? (periodoUrl as PeriodoVisible) : 'mes';
  const liquidacion = (url.get('estadoLiquidacion') === 'por_liquidar' || url.get('estadoLiquidacion') === 'liquidada' ? url.get('estadoLiquidacion') : '') as Liquidacion;
  const q = url.get('q');

  const pedir = (liq: Liquidacion, pagina: number, limite: number) =>
    financeRepository.listPayments({ settlement: liq || undefined, q, range: rangoPeriodo(periodo), pagina, limite });

  const filtrosClave = [periodo, q].join('|');
  const lista = useListaServidor(() => pedir(liquidacion, url.pagina, TAMANO_PAGINA), [liquidacion, filtrosClave, url.pagina].join('|'));
  const { contadores } = useContadoresEstado({
    estados: ['', 'por_liquidar', 'liquidada'],
    clave: `empresa-pagos|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as Liquidacion, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: contadores[''] ?? null },
    ...CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];

  const exportar = async () => {
    setExportando(true);
    try {
      const limite = clampPageLimit(50);
      const filas: unknown[][] = [];
      for (let pagina = 1; ; pagina += 1) {
        const res = await pedir(liquidacion, pagina, limite);
        filas.push(
          ...res.items.map((t) => [t.bookingCode, t.bookingDate, montoCSV(t.charged), montoCSV(t.commission), montoCSV(t.net), montoCSV(t.refunded), LIQUIDACION[t.settlement][0]])
        );
        if (res.items.length === 0 || pagina * res.limit >= res.total) break;
      }
      if (filas.length === 0) {
        showToast('No hay pagos para exportar con estos filtros.', 'warning');
        return;
      }
      downloadCSV(nombreArchivo(nombreEmpresa), ['Reserva', 'Fecha', 'Cobrado', 'Comisión', 'Neto', 'Reembolsado', 'Liquidación'], filas);
      showToast('Reporte CSV descargado.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo exportar el reporte.'), 'error');
    } finally {
      setExportando(false);
    }
  };

  const columnas: ColumnaTabla<FinanceTransaction>[] = [
    { clave: 'reserva', titulo: 'Reserva', celda: (t) => <b className="mono"><Resaltado texto={t.bookingCode} buscado={q} /></b> },
    { clave: 'fecha', titulo: 'Fecha', celda: (t) => fechaLarga(t.bookingDate) },
    { clave: 'cobrado', titulo: 'Cobrado', num: true, celda: (t) => dineroRD(t.charged) },
    { clave: 'comision', titulo: 'Comisión', num: true, celda: (t) => dineroRD(t.commission) },
    { clave: 'neto', titulo: 'Neto', num: true, celda: (t) => <b>{dineroRD(t.net)}</b> },
    { clave: 'reembolsado', titulo: 'Reembolsado', num: true, celda: (t) => (t.refunded > 0 ? <span className="t-bad">{dineroRD(t.refunded)}</span> : dineroRD(0)) },
    {
      clave: 'liquidacion',
      titulo: 'Liquidación',
      celda: (t) => (
        <>
          <Badge tono={LIQUIDACION[t.settlement][1]}>{LIQUIDACION[t.settlement][0]}</Badge>
          {t.settlement === 'liquidada' && t.settledAt && (
            <>
              {' '}
              <span className="muted" style={{ fontSize: 11 }}>
                {fechaCorta(t.settledAt)}
              </span>
            </>
          )}
        </>
      ),
    },
  ];

  const items = lista.data?.items ?? [];

  return (
    <>
      <PageHead titulo="Pagos e ingresos" subtitulo="Lo que cobraste, lo que retuvo Poppins y lo que se te liquida">
        <FiltrosEstado
          opciones={PERIODOS.map((p) => ({ valor: p.valor, etiqueta: p.etiqueta }))}
          valor={periodo}
          onCambiar={(v) => url.set({ periodo: v === 'mes' ? undefined : v })}
          etiquetaAria="Periodo"
        />
        <button type="button" className="btn" onClick={() => void exportar()} disabled={exportando}>
          <Download className="i14" />
          Exportar CSV
        </button>
      </PageHead>

      <MosaicosIngresos key={periodo} periodo={periodo} />

      {lista.data && (
        <div
          className="card"
          style={{ margin: '-4px 0 16px', padding: '12px 14px', background: '#fff', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <span className="ti c-ok" style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center' }}>
            <Hourglass />
          </span>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{dineroRD(lista.data.netToSettle)}</div>
            <div className="muted" style={{ fontSize: 11.5 }}>
              Neto por liquidar · lo que Poppins te transfiere en la próxima liquidación
            </div>
          </div>
        </div>
      )}

      <section className="card">
        <div className="ch" style={{ flexWrap: 'wrap', gap: 10 }}>
          <FiltrosEstado opciones={opciones} valor={liquidacion} onCambiar={(v) => url.set({ estadoLiquidacion: v })} etiquetaAria="Filtrar por estado" />
          <div className="r" style={{ flex: 1, justifyContent: 'flex-end', gap: 8 }}>
            <Buscador valor={q} onBuscar={(texto) => url.set({ q: texto })} etiqueta="Buscar pagos" placeholder="Código de reserva…" minimo={2} ocupado={lista.loading && Boolean(q)} />
          </div>
        </div>
        <div className="cb flush">
          {lista.loading && !lista.data ? (
            <TarjetaTablaEsqueleto filas={6} />
          ) : lista.error || !lista.data ? (
            <ErrorState message={mensajeError(lista.error, 'No fue posible cargar los movimientos financieros.')} onRetry={() => void lista.recargar()} />
          ) : items.length === 0 ? (
            <EmptyState title="No hay pagos con el filtro seleccionado" description="" />
          ) : (
            <>
              <Tabla columnas={columnas} filas={items} idFila={(t) => t.id} alAbrir={(t) => navigate(`/empresa/reservas/${t.bookingId}`)} />
              {lista.data.total > lista.data.limit && (
                <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="pagos" onCambiar={url.setPagina} />
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default FinancesView;
