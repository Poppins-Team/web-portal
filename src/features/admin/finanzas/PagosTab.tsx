import React, { useState } from 'react';
import { Banknote, Percent, Send, SquareCheck, Undo2, Wallet } from 'lucide-react';
import { Buscador } from '@/components/ui/Buscador';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Paginador } from '@/components/ui/Paginador';
import { Resaltado } from '@/components/ui/Persona';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { BotonLimpiar, CampoFiltro, FechaFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { LIQUIDACION } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { dineroRD, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { adminFinanceRepo, adminReportRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import { FiltroActivo } from '../components/Filtros';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdminPayment, PaymentStatus, SettlementResult, SettlementStatus } from '../types';
import { DetallePago } from './DetallePago';
import { DialogoReembolso } from './DialogoReembolso';
import { LiquidarPagos, ResultadoLiquidacion } from './LiquidarPagos';
import { ESTADO_PAGO } from './comun';
import { useEmpresas } from './useEmpresas';

const ESTADOS: PaymentStatus[] = ['aprobado', 'pendiente', 'rechazado', 'reembolsado'];
const CHIPS: Array<[string, string]> = [
  ['aprobado', 'Aprobados'],
  ['pendiente', 'Pendientes'],
  ['rechazado', 'Rechazados'],
  ['reembolsado', 'Reembolsados'],
];
const LIQUIDACIONES: Array<[string, string]> = [
  ['', 'Cualquiera'],
  ['por_liquidar', 'Por liquidar'],
  ['liquidada', 'Liquidada'],
];

/** Los cuatro mosaicos del periodo (`GET /admin/reportes/ingresos` con «desde» y «hasta»); se vuelven a pedir al cambiar el periodo (`key`). */
const MosaicosPagos: React.FC<{ desde: string; hasta: string; pendientes: number | null }> = ({ desde, hasta, pendientes }) => {
  const consulta = useConsulta(() => adminReportRepo.get('ingresos', { desde: desde || undefined, hasta: hasta || undefined }));
  const t = consulta.dato?.totals ?? null;
  const comun = { cargando: consulta.cargando && !consulta.dato, error: Boolean(consulta.error) && !consulta.dato, alReintentar: consulta.recargar };
  return (
    <Mosaicos
      items={[
        {
          icono: <Banknote />,
          color: 'wine',
          valor: t ? dineroRD(t.grossRD) : '—',
          etiqueta: 'Ingreso bruto del periodo',
          sub: t ? `${t.payments} ${t.payments === 1 ? 'pago' : 'pagos'}` : undefined,
          tonoSub: 'neu',
          ...comun,
        },
        {
          icono: <Percent />,
          color: 'tang',
          valor: t ? dineroRD(t.commissionRD) : '—',
          etiqueta: 'Comisión de Poppins',
          sub: 'Comisión por empresa en Empresas',
          tonoSub: 'neu',
          ruta: '/admin/empresas',
          ...comun,
        },
        { icono: <Wallet />, color: 'ok', valor: t ? dineroRD(t.netRD) : '—', etiqueta: 'Neto para empresas', ...comun },
        {
          icono: <Undo2 />,
          color: 'bad',
          valor: t ? dineroRD(t.refundedRD) : '—',
          etiqueta: 'Reembolsado',
          sub: pendientes === null ? undefined : `${pendientes} ${pendientes === 1 ? 'reembolso pendiente' : 'reembolsos pendientes'}`,
          tonoSub: 'bad',
          ...comun,
        },
      ]}
    />
  );
};

/**
 * M10-V01 · Pagos y liquidaciones (`/admin/pagos`). Filtros del servidor en la URL (código, empresa, liquidación, desde, hasta y estado); el
 * número de cada chip es el `total` real. Con `finance_operations`: selección de filas (aprobadas y por liquidar), barra de selección con
 * «Quitar selección» (M10-A08) y «Liquidar seleccionados» (M10-A09, `POST /admin/liquidaciones`), y «Reembolsar» por fila (M10-A03, P01).
 */
export const PagosTab: React.FC<{ pendientes: number | null; alCambiarPendientes: () => void }> = ({ pendientes, alCambiarPendientes }) => {
  const url = useParamsUrl();
  const puede = usePuede();
  const canManage = puede('finance_operations');
  const verReportes = puede('view_reports');

  const estado = url.get('estado') as '' | PaymentStatus;
  const codigo = url.get('codigo');
  const idEmpresa = url.get('idEmpresa');
  const estadoLiquidacion = url.get('estadoLiquidacion') as '' | SettlementStatus;
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  // El diseño no trae el orden, pero ya existía: se sigue respetando cuando viene en la URL.
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const pedir = (e: '' | PaymentStatus, pagina: number, limite: number) =>
    adminFinanceRepo.listPayments({
      estado: e || undefined,
      desde,
      hasta,
      codigo,
      idEmpresa,
      estadoLiquidacion: estadoLiquidacion || undefined,
      orden: (orden || undefined) as 'monto' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const filtrosClave = [desde, hasta, codigo, idEmpresa, estadoLiquidacion, orden, direccion].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, url.pagina].join('|'));
  const { contadores, recargar: recargarContadores } = useContadoresEstado({
    estados: ['', ...ESTADOS],
    clave: `admin-pagos|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as '' | PaymentStatus, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todos', contador: contadores[''] ?? null },
    ...CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];

  const empresas = useEmpresas();
  const opcionesEmpresa: Array<[string, string]> = [['', 'Todas las empresas'], ...empresas.opciones];
  if (idEmpresa && !opcionesEmpresa.some(([v]) => v === idEmpresa)) opcionesEmpresa.push([idEmpresa, 'Empresa filtrada']);

  const [seleccion, setSeleccion] = useState<Map<string, AdminPayment>>(new Map());
  const [liquidando, setLiquidando] = useState(false);
  const [liquidacion, setLiquidacion] = useState<{ resultado: SettlementResult; nombres: Record<string, string> } | null>(null);
  const [reembolsando, setReembolsando] = useState<AdminPayment | null>(null);
  const [version, setVersion] = useState(0);

  const alternar = (p: AdminPayment) =>
    setSeleccion((antes) => {
      const ahora = new Map(antes);
      if (ahora.has(p.id)) ahora.delete(p.id);
      else ahora.set(p.id, p);
      return ahora;
    });

  const refrescar = () => {
    void lista.recargar();
    recargarContadores();
    alCambiarPendientes();
    setVersion((v) => v + 1);
  };

  const trasLiquidar = (resultado: SettlementResult) => {
    const nombres = Object.fromEntries([...seleccion.values()].map((p) => [p.companyId, p.companyName]));
    setLiquidacion({ resultado, nombres });
    setLiquidando(false);
    setSeleccion(new Map());
    showToast('Liquidación registrada.', 'success');
    refrescar();
  };

  const hayFiltros = Boolean(estado || codigo || idEmpresa || estadoLiquidacion || desde || hasta);
  const limpiar = () =>
    url.set({ estado: undefined, codigo: undefined, idEmpresa: undefined, estadoLiquidacion: undefined, desde: undefined, hasta: undefined, orden: undefined, direccion: undefined });

  const elegibles = (p: AdminPayment) => canManage && p.status === 'aprobado' && p.settlement === 'por_liquidar';
  const columnas: ColumnaTabla<AdminPayment>[] = [
    ...(canManage
      ? [
          {
            clave: 'seleccion',
            titulo: '',
            sinEtiqueta: true,
            celda: (p: AdminPayment) =>
              elegibles(p) ? (
                <input
                  type="checkbox"
                  className="cbx"
                  aria-label={`Seleccionar ${p.bookingCode}`}
                  checked={seleccion.has(p.id)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => alternar(p)}
                />
              ) : null,
          },
        ]
      : []),
    { clave: 'reserva', titulo: 'Reserva', celda: (p) => <b className="mono"><Resaltado texto={p.bookingCode} buscado={codigo} /></b> },
    { clave: 'empresa', titulo: 'Empresa', celda: (p) => p.companyName },
    { clave: 'fecha', titulo: 'Fecha', celda: (p) => fechaLarga(fechaSD(p.transactionAt ?? p.createdAt)) },
    { clave: 'cobrado', titulo: 'Cobrado', num: true, celda: (p) => dineroRD(p.chargedRD) },
    { clave: 'comision', titulo: 'Comisión', num: true, celda: (p) => dineroRD(p.commissionRD) },
    { clave: 'neto', titulo: 'Neto', num: true, celda: (p) => <b>{dineroRD(p.netRD)}</b> },
    { clave: 'reembolsado', titulo: 'Reembolsado', num: true, celda: (p) => (p.refundedRD > 0 ? <span className="t-bad">{dineroRD(p.refundedRD)}</span> : dineroRD(0)) },
    { clave: 'estado', titulo: 'Estado', celda: (p) => <Badge tono={ESTADO_PAGO[p.status][1]}>{ESTADO_PAGO[p.status][0]}</Badge> },
    { clave: 'liquidacion', titulo: 'Liquidación', celda: (p) => <Badge tono={LIQUIDACION[p.settlement][1]}>{LIQUIDACION[p.settlement][0]}</Badge> },
    {
      clave: 'accion',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (p) =>
        canManage && p.status === 'aprobado' ? (
          <button
            type="button"
            className="btn sm"
            onClick={(e) => {
              e.stopPropagation();
              setReembolsando(p);
            }}
          >
            <Undo2 className="i14" />
            Reembolsar
          </button>
        ) : null,
    },
  ];

  const items = lista.data?.items ?? [];
  const elegidos = [...seleccion.values()];
  const netoElegido = elegidos.reduce((t, p) => t + Math.round(p.netRD * 100), 0) / 100;

  return (
    <>
      {verReportes && <MosaicosPagos key={`${desde}|${hasta}`} desde={desde} hasta={hasta} pendientes={pendientes} />}

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Código de reserva" ancho2>
              <Buscador valor={codigo} onBuscar={(texto) => url.set({ codigo: texto })} etiqueta="Buscar pagos por código de reserva" placeholder="POP-…" ocupado={lista.loading && Boolean(codigo)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Empresa">
              <SelectFiltro valor={idEmpresa} etiquetaAria="Empresa" opciones={opcionesEmpresa} onCambiar={(v) => url.set({ idEmpresa: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Liquidación">
              <SelectFiltro valor={estadoLiquidacion} etiquetaAria="Liquidación" opciones={LIQUIDACIONES} onCambiar={(v) => url.set({ estadoLiquidacion: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor={desde} etiquetaAria="Desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Hasta">
              <FechaFiltro valor={hasta} etiquetaAria="Hasta" onCambiar={(v) => url.set({ hasta: v })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ estado: v })} etiquetaAria="Filtrar por estado" />
            {idEmpresa && empresas.opciones.length === 0 && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      {liquidacion && <ResultadoLiquidacion resultado={liquidacion.resultado} nombres={liquidacion.nombres} onCerrar={() => setLiquidacion(null)} />}

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={8} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los pagos.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No hay pagos con estos filtros"
            description={hayFiltros ? 'Cambia el estado o la liquidación.' : 'Cuando haya cobros aparecerán aquí.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(p) => p.id} alAbrir={(p) => url.abrir(p.id)} />
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="pagos" onCambiar={url.setPagina} />
            )}
          </>
        )}
        {canManage && elegidos.length > 0 && (
          <div className="selbar">
            <SquareCheck />
            <b>
              {elegidos.length} {elegidos.length === 1 ? 'pago seleccionado' : 'pagos seleccionados'}
            </b>
            <span>{dineroRD(netoElegido)} netos</span>
            <span className="sp" />
            <button
              type="button"
              className="btn sm"
              style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}
              onClick={() => setSeleccion(new Map())}
            >
              Quitar selección
            </button>
            <button type="button" className="btn sm pri" onClick={() => setLiquidando(true)}>
              <Send className="i14" />
              Liquidar seleccionados
            </button>
          </div>
        )}
      </section>

      {canManage && <LiquidarPagos pagos={elegidos} abierto={liquidando} onCerrar={() => setLiquidando(false)} onHecho={trasLiquidar} />}
      {reembolsando && (
        <DialogoReembolso
          pago={reembolsando}
          alCerrar={() => setReembolsando(null)}
          alTerminar={() => {
            setReembolsando(null);
            refrescar();
          }}
        />
      )}
      <DetallePago puedeReembolsar={canManage} alReembolsar={setReembolsando} version={version} />
    </>
  );
};
