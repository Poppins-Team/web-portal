import React, { useEffect, useState } from 'react';
import { Send, TriangleAlert } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/ErrorState';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { ListaDatos, Tarjeta } from '@/components/ui/Tarjeta';
import { dineroRD } from '@/utils/formato';
import { adminAdjustmentRepo, adminFinanceRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdminAdjustment, AdminPayment, SettlementResult } from '../types';
import { mensajeError } from '../components/Lista';
import { avisoSaldoNegativo, lineaAjuste, preverLiquidacion, type PrevistoEmpresa } from './comun';

type FilaEmpresa = Pick<PrevistoEmpresa, 'companyId' | 'companyName' | 'payments' | 'paymentsNetRD' | 'chargesRD' | 'creditsRD' | 'totalRD'>;

/** Tabla por empresa: neto de los pagos, cargos, abonos y total; un total negativo lleva la advertencia. */
export const TablaPorEmpresa: React.FC<{ filas: FilaEmpresa[]; etiqueta: string }> = ({ filas, etiqueta }) => {
  const columnas: ColumnaTabla<FilaEmpresa>[] = [
    { clave: 'empresa', titulo: 'Empresa', celda: (f) => f.companyName },
    { clave: 'pagos', titulo: 'Pagos', num: true, celda: (f) => f.payments },
    { clave: 'neto', titulo: 'Neto', num: true, celda: (f) => dineroRD(f.paymentsNetRD) },
    { clave: 'cargos', titulo: 'Cargos', num: true, celda: (f) => (f.chargesRD ? `− ${dineroRD(f.chargesRD)}` : '—') },
    { clave: 'abonos', titulo: 'Abonos', num: true, celda: (f) => (f.creditsRD ? `+ ${dineroRD(f.creditsRD)}` : '—') },
    { clave: 'total', titulo: 'Total', num: true, celda: (f) => <b className={f.totalRD < 0 ? 't-bad' : undefined}>{dineroRD(f.totalRD)}</b> },
  ];
  const negativas = filas.filter((f) => f.totalRD < 0);
  return (
    <div aria-label={etiqueta} role="group">
      <Tabla columnas={columnas} filas={filas} idFila={(f) => f.companyId} />
      {negativas.map((f) => (
        <p key={f.companyId} className="note" role="alert" style={{ margin: '8px 0 0' }}>
          <TriangleAlert />
          {f.companyName}: {avisoSaldoNegativo(f.totalRD)}
        </p>
      ))}
    </div>
  );
};

interface Props {
  /** Los pagos escogidos en la lista (aprobados y por liquidar). */
  pagos: AdminPayment[];
  abierto: boolean;
  onCerrar: () => void;
  onHecho: (resultado: SettlementResult) => void;
}

/**
 * M10-A09 · «Confirmar liquidación». Antes de confirmar lee los ajustes pendientes de las empresas de esos pagos (`GET /admin/ajustes`, en el
 * servidor) y muestra, por empresa, lo mismo que calculará la liquidación: neto de los pagos − cargos + abonos. Si una empresa queda en
 * negativo, lo advierte. La ruta no pide motivo (decisión 49).
 */
export const LiquidarPagos: React.FC<Props> = ({ pagos, abierto, onCerrar, onHecho }) => {
  const puede = usePuede();
  const [previsto, setPrevisto] = useState<PrevistoEmpresa[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const veAjustes = puede('finance_adjustments');

  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    setError(null);
    setPrevisto(null);
    setCargando(true);
    void (async () => {
      try {
        const empresas = [...new Set(pagos.map((p) => p.companyId))];
        const pendientes: Record<string, AdminAdjustment[]> = {};
        if (veAjustes) {
          const listas = await Promise.all(empresas.map((id) => adminAdjustmentRepo.pendingFor(id)));
          empresas.forEach((id, i) => (pendientes[id] = listas[i]));
        }
        if (vigente) setPrevisto(preverLiquidacion(pagos, pendientes));
      } catch (err) {
        if (vigente) setError(mensajeError(err, 'No se pudieron leer los ajustes pendientes de esas empresas.'));
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    return () => {
      vigente = false;
    };
    // Los pagos no cambian mientras el diálogo está abierto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const confirmar = async () => {
    if (cargando || !previsto) return;
    setEnviando(true);
    setError(null);
    try {
      const resultado = await adminFinanceRepo.settle(pagos.map((p) => p.id));
      onHecho(resultado);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar la liquidación.'));
    } finally {
      setEnviando(false);
    }
  };

  const ajustes = previsto?.flatMap((e) => e.adjustments) ?? [];
  const negativas = (previsto ?? []).filter((e) => e.totalRD < 0);

  return (
    <ConfirmDialog
      isOpen={abierto}
      icon={<Send />}
      title="Confirmar liquidación"
      description="A cada empresa se le paga el neto de sus pagos, menos los cargos, más los abonos."
      confirmLabel="Confirmar liquidación"
      isLoading={enviando || cargando}
      onCancel={() => !enviando && onCerrar()}
      onConfirm={() => void confirmar()}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cargando && <p className="muted" style={{ fontSize: 12, margin: 0 }}>Leyendo los ajustes pendientes…</p>}
        {previsto && (
          <ListaDatos filas={previsto.map((f) => [f.companyName, <b key={f.companyId} className={f.totalRD < 0 ? 't-bad' : undefined}>{dineroRD(f.totalRD)}</b>])} />
        )}
        {negativas.map((f) => (
          <p key={f.companyId} className="note" role="alert" style={{ margin: 0 }}>
            <TriangleAlert />
            {f.companyName}: {avisoSaldoNegativo(f.totalRD)} La liquidación sigue y el saldo se cobra fuera del sistema.
          </p>
        ))}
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
            <span className="muted">Quedan liquidados y ya no se podrán anular.</span>
          </div>
        )}
        {!veAjustes && (
          <p className="muted" style={{ fontSize: 12, margin: 0 }}>
            Tu nivel no ve los ajustes: el total no los incluye, pero el servidor los liquida igual.
          </p>
        )}
        <FormError message={error ?? undefined} />
      </div>
    </ConfirmDialog>
  );
};

/** Resultado de la liquidación, con los números del servidor y los ajustes incluidos. */
export const ResultadoLiquidacion: React.FC<{ resultado: SettlementResult; nombres: Record<string, string>; onCerrar: () => void }> = ({
  resultado,
  nombres,
  onCerrar,
}) => (
  <section aria-label="Liquidación registrada" style={{ marginBottom: 16 }}>
    <Tarjeta
      titulo={
        resultado.settled === 0
          ? `Liquidación de ajustes registrada: ${resultado.adjustments.length} ${resultado.adjustments.length === 1 ? 'ajuste' : 'ajustes'}`
          : `Liquidación registrada: ${resultado.settled} ${resultado.settled === 1 ? 'pago' : 'pagos'}`
      }
      derecha={
        <button type="button" className="btn sm" onClick={onCerrar}>
          Cerrar
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {resultado.companies.length > 0 && (
          <TablaPorEmpresa
            etiqueta="Pagado a cada empresa"
            filas={resultado.companies.map((c) => ({ ...c, companyName: nombres[c.companyId] ?? c.companyId }))}
          />
        )}
        <div style={{ fontSize: 12.5 }}>
          <b>Ajustes incluidos</b>
          {resultado.adjustments.length === 0 ? (
            <p className="muted" style={{ margin: '4px 0 0' }}>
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
      </div>
    </Tarjeta>
  </section>
);
