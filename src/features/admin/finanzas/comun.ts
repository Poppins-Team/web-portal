/**
 * Piezas comunes de los ajustes de dinero y de la liquidación (ORDEN-ALAN-WEB-5 Y7.4, BACKEND-3 G8).
 */
import type { AdjustmentKind, AdminAdjustment, AdminPayment } from '../types';
import { formatCurrencyRD } from '@/utils/format';

export const TIPO_AJUSTE: Record<AdjustmentKind, string> = { cargo: 'Cargo', abono: 'Abono' };

/** Qué hace cada tipo, leído desde la empresa (decisión 47 del backend). */
export const EFECTO_AJUSTE: Record<AdjustmentKind, string> = {
  cargo: 'descuenta de lo que se le paga a la empresa',
  abono: 'suma a lo que se le paga a la empresa',
};

/** Lo que se le pagaría a una empresa si se confirma la liquidación. */
export interface PrevistoEmpresa {
  companyId: string;
  companyName: string;
  payments: number;
  paymentsNetRD: number;
  chargesRD: number;
  creditsRD: number;
  totalRD: number;
  adjustments: AdminAdjustment[];
}

const centavos = (rd: number) => Math.round(rd * 100);

/**
 * La misma cuenta que hace el servidor al liquidar (decisiones 49 y 50): por empresa, el neto de los pagos escogidos
 * menos los cargos más los abonos pendientes y sin anular. Se suma en centavos para no arrastrar decimales.
 */
export function preverLiquidacion(pagos: AdminPayment[], pendientes: Record<string, AdminAdjustment[]>): PrevistoEmpresa[] {
  const porEmpresa = new Map<string, { nombre: string; pagos: number; neto: number }>();
  for (const p of pagos) {
    const e = porEmpresa.get(p.companyId) ?? { nombre: p.companyName, pagos: 0, neto: 0 };
    e.pagos += 1;
    e.neto += centavos(p.netRD);
    porEmpresa.set(p.companyId, e);
  }
  return [...porEmpresa.entries()].map(([companyId, e]) => {
    const ajustes = (pendientes[companyId] ?? []).filter((a) => !a.voided && a.settlement === 'por_liquidar');
    const cargos = ajustes.filter((a) => a.kind === 'cargo').reduce((t, a) => t + centavos(a.amountRD), 0);
    const abonos = ajustes.filter((a) => a.kind === 'abono').reduce((t, a) => t + centavos(a.amountRD), 0);
    return {
      companyId,
      companyName: e.nombre,
      payments: e.pagos,
      paymentsNetRD: e.neto / 100,
      chargesRD: cargos / 100,
      creditsRD: abonos / 100,
      totalRD: (e.neto - cargos + abonos) / 100,
      adjustments: ajustes,
    };
  });
}

/** La advertencia que pide Randy cuando el total de una empresa sale negativo. */
export const avisoSaldoNegativo = (totalRD: number) => `Poppins debe cobrar ${formatCurrencyRD(-totalRD)} a la empresa.`;
