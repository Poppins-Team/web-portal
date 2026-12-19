import React, { useState } from 'react';
import { Ban, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Paginador } from '@/components/ui/Paginador';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { SelectFiltro } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { LIQUIDACION } from '@/components/ui/estadosInsignia';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { getErrorMessage } from '@/lib/api';
import { dineroRD, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { adminAdjustmentRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import { FiltroActivo } from '../components/Filtros';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdjustmentKind, AdminAdjustment, SettlementResult, SettlementStatus } from '../types';
import { TIPO_AJUSTE } from './comun';
import { LiquidarSoloAjustes } from './LiquidarSoloAjustes';
import { ResultadoLiquidacion } from './LiquidarPagos';
import { PanelNuevoAjuste } from './NuevoAjuste';

const TIPOS: AdjustmentKind[] = ['cargo', 'abono'];
const LIQUIDACIONES: Array<[string, string]> = [
  ['', 'Cualquier liquidación'],
  ['por_liquidar', 'Por liquidar'],
  ['liquidada', 'Liquidada'],
];
/** Estado de anulación: «Sin anular» es el de por defecto (`anulado=false`); «Todos» no envía `anulado`; «Anulados» envía `anulado=true`. En la URL: sin parámetro, `todos` o `true`. */
type VistaAnulado = '' | 'todos' | 'true';
const ANULADOS: OpcionEstado[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: '', etiqueta: 'Sin anular' },
  { valor: 'true', etiqueta: 'Anulados' },
];

/**
 * M10-V02 · Ajustes (`/admin/pagos?tab=ajustes`, `finance_adjustments`): cargos y abonos a empresas con filtros del servidor en la URL. «Nuevo
 * ajuste» (M10-A06, panel P03) y «Anular» (M10-A07, diálogo «Motivo del cambio» P04) llevan motivo. «Anular» solo sale en uno por liquidar y
 * sin anular; uno liquidado se corrige con otro ajuste. «Liquidar solo ajustes» (G9) liquida los de las empresas escogidas sin pagos.
 */
export const AjustesFinanzas: React.FC = () => {
  const url = useParamsUrl();
  const puede = usePuede();
  const tipo = url.get('tipo') as '' | AdjustmentKind;
  const estadoLiquidacion = url.get('estadoLiquidacion') as '' | SettlementStatus;
  const anuladoUrl = url.get('anulado');
  const anulado: VistaAnulado = anuladoUrl === 'true' || anuladoUrl === 'todos' ? anuladoUrl : '';
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');

  const pedir = (t: '' | AdjustmentKind, pagina: number, limite: number) =>
    adminAdjustmentRepo.list({
      tipo: t || undefined,
      estadoLiquidacion: estadoLiquidacion || undefined,
      anulado: anulado === 'todos' ? undefined : anulado === 'true' ? 'true' : 'false',
      idEmpresa,
      desde,
      hasta,
      pagina,
      limite,
    });

  const filtrosClave = [estadoLiquidacion, anulado, idEmpresa, desde, hasta].join('|');
  const lista = useListaServidor(() => pedir(tipo, url.pagina, TAMANO_PAGINA_ADMIN), [tipo, filtrosClave, url.pagina].join('|'));
  const { contadores, recargar: recargarContadores } = useContadoresEstado({
    estados: ['', ...TIPOS],
    clave: `admin-ajustes|${filtrosClave}`,
    consultar: async (t) => (await pedir(t as '' | AdjustmentKind, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todos', contador: contadores[''] ?? null },
    { valor: 'cargo', etiqueta: 'Cargos', contador: contadores.cargo ?? null },
    { valor: 'abono', etiqueta: 'Abonos', contador: contadores.abono ?? null },
  ];

  const [nuevo, setNuevo] = useState(false);
  const [anulando, setAnulando] = useState<AdminAdjustment | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [liquidacion, setLiquidacion] = useState<{ resultado: SettlementResult; nombres: Record<string, string> } | null>(null);
  const conAjustes = puede('finance_adjustments');

  const refrescar = () => {
    void lista.recargar();
    recargarContadores();
  };

  const anular = async (motivo: string) => {
    if (!anulando || trabajando) return;
    setTrabajando(true);
    try {
      await adminAdjustmentRepo.void(anulando.id, motivo);
      showToast('Anulamos el ajuste.', 'warning');
      setAnulando(null);
      refrescar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo anular el ajuste.'), 'error');
    } finally {
      setTrabajando(false);
    }
  };

  const columnas: ColumnaTabla<AdminAdjustment>[] = [
    { clave: 'fecha', titulo: 'Fecha', celda: (a) => fechaLarga(fechaSD(a.createdAt)) },
    {
      clave: 'empresa',
      titulo: 'Empresa',
      celda: (a) => (
        <button
          type="button"
          onClick={() => url.set({ idEmpresa: a.companyId })}
          style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'left' }}
        >
          {a.companyName}
        </button>
      ),
    },
    { clave: 'reserva', titulo: 'Reserva', celda: (a) => (a.bookingCode ? <span className="mono">{a.bookingCode}</span> : <span className="faint">—</span>) },
    { clave: 'tipo', titulo: 'Tipo', celda: (a) => <Badge tono={a.kind === 'cargo' ? 'bad' : 'ok'} sinPunto>{TIPO_AJUSTE[a.kind]}</Badge> },
    { clave: 'monto', titulo: 'Monto', num: true, celda: (a) => dineroRD(a.amountRD) },
    { clave: 'motivo', titulo: 'Motivo', envolver: true, celda: (a) => <span className="muted">{a.reason}</span> },
    {
      clave: 'liquidacion',
      titulo: 'Liquidación',
      celda: (a) => (a.voided ? <Badge tono="neu">Anulado</Badge> : <Badge tono={LIQUIDACION[a.settlement][1]}>{LIQUIDACION[a.settlement][0]}</Badge>),
    },
    {
      clave: 'accion',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (a) =>
        conAjustes && !a.voided && a.settlement === 'por_liquidar' ? (
          <button type="button" className="btn sm dg" onClick={() => setAnulando(a)}>
            <Ban className="i14" />
            Anular
          </button>
        ) : null,
    },
  ];

  const items = lista.data?.items ?? [];
  const hayFiltros = Boolean(tipo || estadoLiquidacion || anulado !== '' || idEmpresa || desde || hasta);

  return (
    <>
      <div className="toolbar">
        <FiltrosEstado opciones={opciones} valor={tipo} onCambiar={(v) => url.set({ tipo: v })} etiquetaAria="Filtrar por tipo" />
        <SelectFiltro valor={estadoLiquidacion} etiquetaAria="Liquidación" opciones={LIQUIDACIONES} onCambiar={(v) => url.set({ estadoLiquidacion: v })} />
        <FiltrosEstado opciones={ANULADOS} valor={anulado} onCambiar={(v) => url.set({ anulado: v })} etiquetaAria="Filtrar por anulación" />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
        {desde && <FiltroActivo etiqueta="Quitar filtro «desde»" onQuitar={() => url.set({ desde: undefined })} />}
        {hasta && <FiltroActivo etiqueta="Quitar filtro «hasta»" onQuitar={() => url.set({ hasta: undefined })} />}
        <span className="sp" />
        <LiquidarSoloAjustes
          onHecho={(resultado, nombres) => {
            setLiquidacion({ resultado, nombres });
            refrescar();
          }}
        />
        {conAjustes && (
          <button type="button" className="btn pri" onClick={() => setNuevo(true)}>
            <Plus className="i14" />
            Nuevo ajuste
          </button>
        )}
      </div>

      {liquidacion && <ResultadoLiquidacion resultado={liquidacion.resultado} nombres={liquidacion.nombres} onCerrar={() => setLiquidacion(null)} />}

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={4} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los ajustes.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No hay ajustes con estos filtros"
            description={hayFiltros ? 'Cambia el tipo o la liquidación.' : 'Crea el primero con «Nuevo ajuste».'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(a) => a.id} />
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="ajustes" onCambiar={url.setPagina} />
            )}
          </>
        )}
      </section>

      {nuevo && (
        <PanelNuevoAjuste
          alCerrar={() => setNuevo(false)}
          alCrear={() => {
            setNuevo(false);
            refrescar();
          }}
        />
      )}
      <PedirMotivo
        isOpen={Boolean(anulando)}
        accion={anulando ? `Vas a anular el ${TIPO_AJUSTE[anulando.kind].toLowerCase()} de ${dineroRD(anulando.amountRD)} a ${anulando.companyName}` : ''}
        onGuardar={(motivo) => void anular(motivo)}
        onCancelar={() => !trabajando && setAnulando(null)}
      />
    </>
  );
};
