import React, { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrencyRD } from '@/utils/format';
import { adminAdjustmentRepo, adminFinanceRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdminAdjustment, AdminPayment, SettlementResult } from '../types';
import { mensajeError } from '../components/Lista';
import { avisoSaldoNegativo, preverLiquidacion, TIPO_AJUSTE, type PrevistoEmpresa } from './comun';

interface Props {
  /** Los pagos escogidos en la lista (aprobados y por liquidar). */
  pagos: AdminPayment[];
  onHecho: (resultado: SettlementResult) => void;
}

/** Tabla por empresa: neto de los pagos, cargos, abonos y total; un total negativo lleva la advertencia. */
export const TablaPorEmpresa: React.FC<{
  filas: Pick<PrevistoEmpresa, 'companyId' | 'companyName' | 'payments' | 'paymentsNetRD' | 'chargesRD' | 'creditsRD' | 'totalRD'>[];
  etiqueta: string;
}> = ({ filas, etiqueta }) => (
  <table className="proto-table" aria-label={etiqueta} style={{ fontSize: 12 }}>
    <thead>
      <tr>
        <th>Empresa</th>
        <th>Pagos</th>
        <th>Neto</th>
        <th>Cargos</th>
        <th>Abonos</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      {filas.map((f) => (
        <React.Fragment key={f.companyId}>
          <tr>
            <td>{f.companyName}</td>
            <td>{f.payments}</td>
            <td>{formatCurrencyRD(f.paymentsNetRD)}</td>
            <td>{f.chargesRD ? `− ${formatCurrencyRD(f.chargesRD)}` : '—'}</td>
            <td>{f.creditsRD ? `+ ${formatCurrencyRD(f.creditsRD)}` : '—'}</td>
            <td>
              <b style={{ color: f.totalRD < 0 ? '#c0392b' : undefined }}>{formatCurrencyRD(f.totalRD)}</b>
            </td>
          </tr>
          {f.totalRD < 0 && (
            <tr>
              <td colSpan={6}>
                <div role="alert" style={{ fontSize: 12, color: '#7a4b00', background: '#fff8ec', borderRadius: 8, padding: '6px 8px' }}>
                  {f.companyName}: {avisoSaldoNegativo(f.totalRD)}
                </div>
              </td>
            </tr>
          )}
        </React.Fragment>
      ))}
    </tbody>
  </table>
);

const lineaAjuste = (a: AdminAdjustment) =>
  `${TIPO_AJUSTE[a.kind]} de ${formatCurrencyRD(a.amountRD)}${a.bookingCode ? ` (reserva ${a.bookingCode})` : ''}: ${a.reason}`;

/**
 * "Liquidar seleccionados" (Y7.4, BACKEND-3 G8). Antes de confirmar lee los ajustes pendientes de las empresas de esos
 * pagos (`GET /admin/ajustes`, en el servidor) y muestra, por empresa, lo mismo que calculará la liquidación: neto de los
 * pagos − cargos + abonos. Si una empresa queda en negativo, lo advierte. La ruta no pide motivo (decisión 49).
 */
export const LiquidarPagos: React.FC<Props> = ({ pagos, onHecho }) => {
  const puede = usePuede();
  const [abierto, setAbierto] = useState(false);
  const [previsto, setPrevisto] = useState<PrevistoEmpresa[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const veAjustes = puede('finance_adjustments');

  const abrir = async () => {
    setAbierto(true);
    setError(null);
    setPrevisto(null);
    setCargando(true);
    try {
      const empresas = [...new Set(pagos.map((p) => p.companyId))];
      const pendientes: Record<string, AdminAdjustment[]> = {};
      if (veAjustes) {
        const listas = await Promise.all(empresas.map((id) => adminAdjustmentRepo.pendingFor(id)));
        empresas.forEach((id, i) => (pendientes[id] = listas[i]));
      }
      setPrevisto(preverLiquidacion(pagos, pendientes));
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron leer los ajustes pendientes de esas empresas.'));
    } finally {
      setCargando(false);
    }
  };

  const confirmar = async () => {
    if (cargando || !previsto) return;
    setEnviando(true);
    setError(null);
    try {
      const resultado = await adminFinanceRepo.settle(pagos.map((p) => p.id));
      setAbierto(false);
      onHecho(resultado);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar la liquidación.'));
    } finally {
      setEnviando(false);
    }
  };

  const ajustes = previsto?.flatMap((e) => e.adjustments) ?? [];
  const empresas = new Set(pagos.map((p) => p.companyId)).size;

  return (
    <>
      <button className="tbtn pri" disabled={pagos.length === 0} onClick={() => void abrir()}>
        Liquidar seleccionados ({pagos.length})
      </button>
      <ConfirmDialog
        isOpen={abierto}
        title={`Liquidar ${pagos.length} ${pagos.length === 1 ? 'pago' : 'pagos'}`}
        description="Revisa lo que se le paga a cada empresa antes de confirmar."
        confirmLabel="Confirmar liquidación"
        isLoading={enviando || cargando}
        onCancel={() => !enviando && setAbierto(false)}
        onConfirm={() => void confirmar()}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
          <ul aria-label="Qué va a pasar" style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5 }}>
            <li>
              Se liquidan {pagos.length} {pagos.length === 1 ? 'pago' : 'pagos'} de {empresas} {empresas === 1 ? 'empresa' : 'empresas'}: todos o
              ninguno.
            </li>
            <li>Entran también los ajustes por liquidar (sin anular) de esas empresas, y ya no se podrán anular.</li>
            <li>A cada empresa se le paga el neto de sus pagos, menos los cargos, más los abonos.</li>
            <li>Si el total de una empresa sale negativo, la liquidación sigue y el saldo se cobra fuera del sistema.</li>
          </ul>
          {cargando && <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>Leyendo los ajustes pendientes…</p>}
          {!veAjustes && (
            <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
              Tu nivel no ve los ajustes: el total no los incluye, pero el servidor los liquida igual.
            </p>
          )}
          {previsto && <TablaPorEmpresa filas={previsto} etiqueta="Lo que se le paga a cada empresa" />}
          {ajustes.length > 0 && (
            <div style={{ fontSize: 12 }}>
              <b>Ajustes que entran</b>
              <ul aria-label="Ajustes que entran" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                {ajustes.map((a) => (
                  <li key={a.id}>
                    {a.companyName} · {lineaAjuste(a)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {error && (
            <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
              {error}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
};

/** Resultado de la liquidación, con los números del servidor y los ajustes incluidos. */
export const ResultadoLiquidacion: React.FC<{ resultado: SettlementResult; nombres: Record<string, string>; onCerrar: () => void }> = ({
  resultado,
  nombres,
  onCerrar,
}) => (
  <section aria-label="Liquidación registrada" className="proto-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
    <div className="cardhead" style={{ marginBottom: 0 }}>
      <div className="t">
        {resultado.settled === 0
          ? `Liquidación de ajustes registrada: ${resultado.adjustments.length} ${resultado.adjustments.length === 1 ? 'ajuste' : 'ajustes'}`
          : `Liquidación registrada: ${resultado.settled} ${resultado.settled === 1 ? 'pago' : 'pagos'}`}
      </div>
      <button type="button" className="tbtn" onClick={onCerrar}>
        Cerrar
      </button>
    </div>
    {resultado.companies.length > 0 && (
      <TablaPorEmpresa
        etiqueta="Pagado a cada empresa"
        filas={resultado.companies.map((c) => ({ ...c, companyName: nombres[c.companyId] ?? c.companyId }))}
      />
    )}
    <div style={{ fontSize: 12.5 }}>
      <b>Ajustes incluidos</b>
      {resultado.adjustments.length === 0 ? (
        <p className="proto-muted" style={{ margin: '4px 0 0' }}>
          Ninguno: esas empresas no tenían ajustes por liquidar.
        </p>
      ) : (
        <ul aria-label="Ajustes incluidos" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
          {resultado.adjustments.map((a) => (
            <li key={a.id}>
              {a.companyName} · {lineaAjuste(a)}
            </li>
          ))}
        </ul>
      )}
    </div>
  </section>
);
