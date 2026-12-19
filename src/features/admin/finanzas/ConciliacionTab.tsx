import React, { useState } from 'react';
import { CheckCheck, Info, ListChecks, Scale, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { CampoFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { useConsulta } from '@/hooks/useConsulta';
import { dineroRD, fechaLarga } from '@/utils/formato';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { adminFinanceRepo } from '../services';
import { mensajeError } from '../components/Lista';
import { useParamsUrl } from '../hooks';
import type { AdminAdjustment, PaymentStatus, Reconciliation } from '../types';
import { ESTADO_PAGO, TIPO_AJUSTE } from './comun';

type Diferencia = Reconciliation['differences'][number];

const TIPO_DIFERENCIA: Record<Diferencia['kind'], readonly [string, 'warn' | 'bad']> = {
  desconocido_en_pasarela: ['No existe en la pasarela', 'bad'],
  estado_distinto: ['Estado distinto', 'warn'],
  monto_distinto: ['Monto distinto', 'warn'],
};

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const estadoLocal = (e: string) => (e in ESTADO_PAGO ? ESTADO_PAGO[e as PaymentStatus][0] : mayuscula(e));

/** El último día que se puede conciliar: ayer (solo se concilian días cerrados). */
const ayer = (): string => toISODate(addDays(parseLocalDate(hoyEnSantoDomingo()), -1));

const columnasDiferencias: ColumnaTabla<Diferencia>[] = [
  { clave: 'reserva', titulo: 'Reserva', celda: (d) => <b className="mono">{d.bookingCode}</b> },
  { clave: 'referencia', titulo: 'Referencia', celda: (d) => (d.reference ? <span className="mono">{d.reference}</span> : <span className="faint">—</span>) },
  { clave: 'diferencia', titulo: 'Diferencia', celda: (d) => <Badge tono={TIPO_DIFERENCIA[d.kind][1]}>{TIPO_DIFERENCIA[d.kind][0]}</Badge> },
  { clave: 'poppins', titulo: 'En Poppins', celda: (d) => `${estadoLocal(d.localStatus)} · ${dineroRD(d.localAmountRD)}` },
  {
    clave: 'pasarela',
    titulo: 'En la pasarela',
    celda: (d) => (d.gatewayResult ? `${mayuscula(d.gatewayResult)} · ${dineroRD(d.gatewayAmountRD ?? 0)}` : <span className="faint">—</span>),
  },
];

const columnasAjustes: ColumnaTabla<AdminAdjustment>[] = [
  { clave: 'empresa', titulo: 'Empresa', celda: (a) => a.companyName },
  { clave: 'tipo', titulo: 'Tipo', celda: (a) => <Badge tono={a.kind === 'cargo' ? 'bad' : 'ok'} sinPunto>{TIPO_AJUSTE[a.kind]}</Badge> },
  { clave: 'monto', titulo: 'Monto', num: true, celda: (a) => dineroRD(a.amountRD) },
  { clave: 'motivo', titulo: 'Motivo', envolver: true, celda: (a) => a.reason },
  {
    clave: 'estado',
    titulo: 'Liquidación',
    celda: (a) => (a.voided ? <Badge tono="neu">Anulado</Badge> : a.settlement === 'liquidada' ? <Badge tono="ok">Liquidada</Badge> : <Badge tono="warn">Por liquidar</Badge>),
  },
];

/** Lo que devuelve la conciliación de un día: mosaicos, diferencias con la pasarela y, aparte, los ajustes del día. */
const Resultado: React.FC<{ fecha: string }> = ({ fecha }) => {
  const consulta = useConsulta(() => adminFinanceRepo.getReconciliation(fecha));
  if (consulta.cargando && !consulta.dato) return <TarjetaTablaEsqueleto filas={4} />;
  if (consulta.error || !consulta.dato) {
    return <ErrorState message={mensajeError(consulta.error, 'No se pudo consultar la conciliación.')} onRetry={consulta.recargar} />;
  }
  const c = consulta.dato;
  return (
    <>
      <Mosaicos
        items={[
          { icono: <ListChecks />, color: 'info', valor: c.reviewed, etiqueta: 'Pagos revisados' },
          { icono: <CheckCheck />, color: 'ok', valor: c.matches, etiqueta: 'Coincidencias', sub: 'con la pasarela', tonoSub: 'neu' },
          { icono: <TriangleAlert />, color: 'bad', valor: c.differences.length, etiqueta: 'Diferencias' },
        ]}
      />
      {c.truncated && (
        <p className="note" style={{ marginBottom: 16 }}>
          <Info />
          El resultado quedó truncado: hay más pagos en esa fecha de los que la consulta devuelve.
        </p>
      )}
      <Tarjeta titulo="Diferencias" icono={<Scale />} plana>
        {c.differences.length === 0 ? (
          <EmptyState title="Sin diferencias" description="Todos los pagos de ese día coinciden con la pasarela." />
        ) : (
          <Tabla columnas={columnasDiferencias} filas={c.differences} idFila={(d) => d.paymentId} />
        )}
      </Tarjeta>
      {c.adjustments.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Tarjeta titulo="Ajustes del día" icono={<Scale />}>
            <p className="note" style={{ margin: 0 }}>
              <Info />
              Aparte: los ajustes no pasan por la pasarela.
            </p>
            <Tabla columnas={columnasAjustes} filas={c.adjustments} idFila={(a) => a.id} />
          </Tarjeta>
        </div>
      )}
    </>
  );
};

/**
 * M10-V03 · Conciliación diaria (`/admin/pagos?tab=conciliacion`, `finance_operations`). La fecha (`fecha` en la URL, por defecto ayer) solo admite
 * días cerrados. «Consultar» (M10-A05, `GET /admin/pagos/conciliacion?fecha=`) avisa «Consultamos la conciliación del …».
 */
export const ConciliacionTab: React.FC = () => {
  const url = useParamsUrl();
  const maxima = ayer();
  const aplicada = url.get('fecha') || maxima;
  const [escrita, setEscrita] = useState(aplicada);
  const [intento, setIntento] = useState(0);

  const consultar = () => {
    if (!escrita) {
      showToast('Escoge la fecha.', 'error');
      return;
    }
    if (escrita > maxima) {
      showToast('Solo se concilian días cerrados (hasta ayer).', 'warning');
      return;
    }
    url.set({ fecha: escrita === maxima ? undefined : escrita });
    setIntento((n) => n + 1);
    showToast(`Consultamos la conciliación del ${fechaLarga(escrita)}.`, 'info');
  };

  return (
    <>
      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Fecha a conciliar">
              <input
                className="inp"
                type="date"
                id="conc-f"
                aria-label="Fecha a conciliar"
                value={escrita}
                max={maxima}
                onChange={(e) => setEscrita(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && consultar()}
              />
            </CampoFiltro>
            <div className="field" style={{ flex: '0 0 auto' }}>
              <button type="button" className="btn pri" style={{ height: 36 }} onClick={consultar}>
                <Scale className="i14" />
                Consultar
              </button>
            </div>
            <div className="field" style={{ flex: 1, alignSelf: 'center' }}>
              <span className="muted" style={{ fontSize: 12 }}>
                Mostrando el {fechaLarga(aplicada)}
              </span>
            </div>
          </>
        }
      />
      <Resultado key={`${aplicada}|${intento}`} fecha={aplicada} />
    </>
  );
};
