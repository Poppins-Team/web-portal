/**
 * Piezas comunes de los ajustes de dinero y de la liquidación (ORDEN-ALAN-WEB-5 Y7.4, BACKEND-3 G8).
 */
import type { AdjustmentKind, AdminAdjustment, AdminPayment, PaymentStatus } from '../types';
import { dineroRD } from '@/utils/formato';

export const TIPO_AJUSTE: Record<AdjustmentKind, string> = { cargo: 'Cargo', abono: 'Abono' };

/** Estado de un pago: etiqueta y tono de la insignia (el mismo en Pagos y finanzas y en el perfil de la empresa). */
export const ESTADO_PAGO: Record<PaymentStatus, readonly [string, 'ok' | 'warn' | 'bad' | 'tang']> = {
  aprobado: ['Aprobado', 'ok'],
  pendiente: ['Pendiente', 'warn'],
  rechazado: ['Rechazado', 'bad'],
  reembolsado: ['Reembolsado', 'tang'],
};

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

/** Cargos y abonos pendientes (por liquidar y sin anular) de una empresa, en centavos. */
function sumarAjustes(ajustes: AdminAdjustment[]) {
  const pendientes = ajustes.filter((a) => !a.voided && a.settlement === 'por_liquidar');
  const cargos = pendientes.filter((a) => a.kind === 'cargo').reduce((t, a) => t + centavos(a.amountRD), 0);
  const abonos = pendientes.filter((a) => a.kind === 'abono').reduce((t, a) => t + centavos(a.amountRD), 0);
  return { pendientes, cargos, abonos };
}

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
    const { pendientes: ajustes, cargos, abonos } = sumarAjustes(pendientes[companyId] ?? []);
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

/**
 * Lo que dejaría "Liquidar solo ajustes" (G9, `idsEmpresa` sin `idsPago`): por empresa, sus ajustes pendientes y sin
 * pagos, así que el total es abonos menos cargos y puede salir negativo.
 */
export function agruparAjustesPendientes(ajustes: AdminAdjustment[]): PrevistoEmpresa[] {
  const porEmpresa = new Map<string, AdminAdjustment[]>();
  for (const a of ajustes) porEmpresa.set(a.companyId, [...(porEmpresa.get(a.companyId) ?? []), a]);
  return [...porEmpresa.entries()].map(([companyId, lista]) => {
    const { pendientes, cargos, abonos } = sumarAjustes(lista);
    return {
      companyId,
      companyName: lista[0].companyName,
      payments: 0,
      paymentsNetRD: 0,
      chargesRD: cargos / 100,
      creditsRD: abonos / 100,
      totalRD: (abonos - cargos) / 100,
      adjustments: pendientes,
    };
  });
}

/** Una línea con lo que hace un ajuste: «Abono de RD$135.00 (reserva POP-2113): motivo». */
export const lineaAjuste = (a: AdminAdjustment) =>
  `${TIPO_AJUSTE[a.kind]} de ${dineroRD(a.amountRD)}${a.bookingCode ? ` (reserva ${a.bookingCode})` : ''}: ${a.reason}`;

/** La advertencia que pide Randy cuando el total de una empresa sale negativo. */
export const avisoSaldoNegativo = (totalRD: number) => `Poppins debe cobrar ${dineroRD(-totalRD)} a la empresa.`;
