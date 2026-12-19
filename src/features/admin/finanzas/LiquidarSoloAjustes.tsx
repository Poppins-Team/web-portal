import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/ErrorState';
import { adminAdjustmentRepo, adminFinanceRepo, MAX_EMPRESAS_LIQUIDACION } from '../services';
import { usePuede } from '../capacidades';
import type { SettlementResult } from '../types';
import { mensajeError } from '../components/Lista';
import { agruparAjustesPendientes, type PrevistoEmpresa } from './comun';
import { TablaPorEmpresa } from './LiquidarPagos';

interface Props {
  /** El resultado del servidor y el nombre de cada empresa, para mostrarlo bajo los filtros. */
  onHecho: (resultado: SettlementResult, nombres: Record<string, string>) => void;
}

const ajustesDe = (n: number) => `${n} ${n === 1 ? 'ajuste' : 'ajustes'}`;

/**
 * "Liquidar solo ajustes" (Y7, BACKEND-3 G9): liquida los ajustes por liquidar de las empresas escogidas sin ningún pago,
 * con `idsEmpresa` y sin `idsPago`. Sirve para el abono a una empresa que ya no recibe reservas. Se escoge empresa por
 * empresa; si el total de una sale negativo (más cargos que abonos), se advierte antes de confirmar: la liquidación
 * sigue y el saldo se cobra fuera del sistema. La ruta no pide motivo (decisión 49).
 */
export const LiquidarSoloAjustes: React.FC<Props> = ({ onHecho }) => {
  const puede = usePuede();
  const [abierto, setAbierto] = useState(false);
  const [empresas, setEmpresas] = useState<PrevistoEmpresa[] | null>(null);
  const [escogidas, setEscogidas] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!puede('finance_operations') || !puede('finance_adjustments')) return null;

  const abrir = async () => {
    setAbierto(true);
    setError(null);
    setEmpresas(null);
    setEscogidas(new Set());
    setCargando(true);
    try {
      setEmpresas(agruparAjustesPendientes(await adminAdjustmentRepo.pendingFor()));
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron leer los ajustes por liquidar.'));
    } finally {
      setCargando(false);
    }
  };

  const alternar = (id: string) => {
    setError(null);
    setEscogidas((antes) => {
      const ahora = new Set(antes);
      if (ahora.has(id)) ahora.delete(id);
      else if (ahora.size < MAX_EMPRESAS_LIQUIDACION) ahora.add(id);
      return ahora;
    });
  };

  const confirmar = async () => {
    if (cargando || !empresas) return;
    if (escogidas.size === 0) {
      setError('Escoge al menos una empresa.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const resultado = await adminFinanceRepo.settleAdjustments([...escogidas]);
      const nombres = Object.fromEntries(empresas.map((e) => [e.companyId, e.companyName]));
      setAbierto(false);
      onHecho(resultado, nombres);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar la liquidación.'));
    } finally {
      setEnviando(false);
    }
  };

  const elegidas = (empresas ?? []).filter((e) => escogidas.has(e.companyId));
  const totalAjustes = elegidas.reduce((t, e) => t + e.adjustments.length, 0);

  return (
    <>
      <button type="button" className="btn" onClick={() => void abrir()}>
        <Send className="i14" />
        Liquidar solo ajustes
      </button>
      <ConfirmDialog
        isOpen={abierto}
        icon={<Send />}
        title="Liquidar solo ajustes"
        description="Liquida los ajustes por liquidar de las empresas que escojas, sin ningún pago."
        confirmLabel="Confirmar liquidación"
        isLoading={enviando || cargando}
        onCancel={() => !enviando && setAbierto(false)}
        onConfirm={() => void confirmar()}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
          <ul aria-label="Qué va a pasar" style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5 }}>
            <li>No se liquida ningún pago: solo los ajustes por liquidar y sin anular de las empresas que escojas.</li>
            <li>Esos ajustes quedan liquidados y ya no se podrán anular.</li>
            <li>Si los cargos superan a los abonos, el total sale negativo: la liquidación sigue y el saldo se cobra fuera del sistema.</li>
          </ul>
          {cargando && <p className="muted" style={{ fontSize: 12, margin: 0 }}>Leyendo los ajustes por liquidar…</p>}
          {empresas && empresas.length === 0 && (
            <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>
              Ninguna empresa tiene ajustes por liquidar.
            </p>
          )}
          {empresas && empresas.length > 0 && (
            <fieldset style={{ border: '1px solid var(--line, #e5e5e5)', borderRadius: 8, padding: '6px 10px', margin: 0 }}>
              <legend style={{ fontSize: 12, fontWeight: 600 }}>Empresas con ajustes por liquidar</legend>
              {empresas.map((e) => (
                <label key={e.companyId} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, padding: '3px 0' }}>
                  <input
                    type="checkbox"
                    checked={escogidas.has(e.companyId)}
                    onChange={() => alternar(e.companyId)}
                    aria-label={`Liquidar los ajustes de ${e.companyName}`}
                  />
                  <span>
                    <b>{e.companyName}</b> · {ajustesDe(e.adjustments.length)}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {elegidas.length > 0 && (
            <>
              <p style={{ fontSize: 12, margin: 0 }}>
                Se liquidan {ajustesDe(totalAjustes)} de {elegidas.length} {elegidas.length === 1 ? 'empresa' : 'empresas'}.
              </p>
              <TablaPorEmpresa filas={elegidas} etiqueta="Lo que se le paga a cada empresa" />
            </>
          )}
          <FormError message={error ?? undefined} />
        </div>
      </ConfirmDialog>
    </>
  );
};
