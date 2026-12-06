import type { CompanyMetrics, FinanceTransaction, Page } from '@/types';
import { IFinanceRepository } from './contracts';
import { apiClient, centavosToRD, clampPageLimit, construirRuta, RUTAS } from '@/lib/api';
import type { Respuesta } from '@/lib/api/tipos';
import { fechaSD, isoSD } from '@/utils/dates';

type ApiPagos = Respuesta<'/empresa/pagos', 'get'>;
type ApiMetricas = Respuesta<'/empresa/metricas', 'get'>;

function rangoConsulta(range?: { from?: string; to?: string }) {
  return {
    desde: range?.from ? isoSD(range.from, '00:00') : undefined,
    hasta: range?.to ? isoSD(range.to, '23:59') : undefined,
  };
}

export class FinanceRepository implements IFinanceRepository {
  async listPayments(params?: {
    settlement?: 'por_liquidar' | 'liquidada';
    pagina?: number;
    limite?: number;
  }): Promise<Page<FinanceTransaction>> {
    const res = await apiClient.get<ApiPagos>(construirRuta(RUTAS.empresaPagos), {
      query: {
        estadoLiquidacion: params?.settlement,
        pagina: params?.pagina ?? 1,
        limite: clampPageLimit(params?.limite),
      },
    });
    return {
      items: res.elementos.map((p) => ({
        id: p.idPago,
        bookingId: p.idReserva,
        bookingCode: p.codigoReserva,
        bookingDate: fechaSD(p.fechaReserva),
        paymentStatus: p.estado,
        charged: centavosToRD(p.montoCobradoCentavos),
        commission: centavosToRD(p.comisionCentavos),
        net: centavosToRD(p.netoCentavos),
        refunded: centavosToRD(p.reembolsadoCentavos),
        settlement: p.estadoLiquidacion,
        settledAt: p.fechaLiquidacion ?? null,
        paidAt: p.fechaTransaccion ?? null,
      })),
      page: res.pagina,
      limit: res.limite,
      total: res.total,
    };
  }

  /** Métricas calculadas por la API (`GET /empresa/metricas`); el portal solo les da formato. */
  async getMetrics(range?: { from?: string; to?: string }): Promise<CompanyMetrics> {
    const m = await apiClient.get<ApiMetricas>(construirRuta(RUTAS.empresaMetricas), {
      query: { ...rangoConsulta(range), formato: 'json' },
    });
    return {
      from: m.desde,
      to: m.hasta,
      punctualityToleranceMinutes: m.toleranciaPuntualidadMinutos,
      servicesByCategory: m.serviciosPorCategoria.map((c) => ({
        id: c.idCategoria,
        name: c.nombre,
        completed: c.completados,
      })),
      grossIncome: centavosToRD(m.ingresosBrutosCentavos),
      netIncome: centavosToRD(m.ingresosNetosCentavos),
      commission: centavosToRD(m.comisionCentavos),
      refunded: centavosToRD(m.reembolsadoCentavos),
      paidBookings: m.reservasPagadas,
      averageTicket: centavosToRD(m.ticketPromedioCentavos),
      ratingTrend: m.tendenciaCalificacion.map((t) => ({
        week: t.semana,
        average: t.promedio,
        reviews: t.resenas,
      })),
      punctuality: {
        measured: m.puntualidad.medidas,
        onTime: m.puntualidad.aTiempo,
        rate: m.puntualidad.tasa,
      },
      repurchase: {
        households: m.recompra.hogares,
        repeating: m.recompra.hogaresQueRepiten,
        rate: m.recompra.tasa,
      },
    };
  }

  async exportMetricsCsv(range?: { from?: string; to?: string }): Promise<string> {
    return apiClient.getText(construirRuta(RUTAS.empresaMetricas), {
      query: { ...rangoConsulta(range), formato: 'csv' },
    });
  }
}

export const financeRepository = new FinanceRepository();
