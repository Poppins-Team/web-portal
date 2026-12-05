import { FinanceSummary, FinanceTransaction } from '@/types';
import { IFinanceRepository } from './contracts';
import {
  apiClient,
  centavosToRD,
  clampPageLimit,
  construirRuta,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';

interface ApiEmpresaPago {
  id: string;
  idReserva: string;
  fecha?: string;
  creadoEn?: string;
  nombreServicio?: string;
  subtotalCentavos?: number;
  itbisCentavos?: number;
  totalCentavos?: number;
  montoCobradoCentavos?: number;
  comisionCentavos?: number;
  netoCentavos?: number;
  estado?: string;
}

function mapApiPayment(p: ApiEmpresaPago): FinanceTransaction {
  return {
    id: p.id,
    bookingId: p.idReserva,
    date: (p.fecha || p.creadoEn || '').slice(0, 10),
    serviceName: p.nombreServicio || 'Servicio',
    subtotalAmount: centavosToRD(p.subtotalCentavos ?? 0),
    itbisAmount: centavosToRD(p.itbisCentavos ?? 0),
    grossAmount: centavosToRD(p.totalCentavos ?? p.montoCobradoCentavos ?? 0),
    commissionAmount: centavosToRD(p.comisionCentavos ?? 0),
    netAmount: centavosToRD(p.netoCentavos ?? 0),
    paymentStatus: p.estado || 'aprobado',
  };
}

export class FinanceRepository implements IFinanceRepository {
  async listPayments(params?: { pagina?: number; limite?: number }): Promise<FinanceTransaction[]> {
    const res = await apiClient.get<PaginatedResponse<ApiEmpresaPago>>(
      construirRuta(RUTAS.empresaPagos),
      {
        query: {
          pagina: params?.pagina ?? 1,
          limite: clampPageLimit(params?.limite),
        },
      }
    );
    return (res.elementos ?? []).map(mapApiPayment);
  }

  async getSummary(): Promise<FinanceSummary> {
    const transactions = await this.listPayments({ pagina: 1, limite: 50 });
    return {
      subtotalIncome: transactions.reduce((s, t) => s + t.subtotalAmount, 0),
      itbisTotal: transactions.reduce((s, t) => s + t.itbisAmount, 0),
      grossIncome: transactions.reduce((s, t) => s + t.grossAmount, 0),
      commission: transactions.reduce((s, t) => s + t.commissionAmount, 0),
      netIncome: transactions.reduce((s, t) => s + t.netAmount, 0),
      weeklyChart: [],
      transactions,
    };
  }
}

export const financeRepository = new FinanceRepository();
