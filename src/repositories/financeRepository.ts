import { FinanceSummary, FinanceTransaction } from '@/types';
import { IFinanceRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialFinanceSummary } from '@/mocks/seeds';
import { apiClient, centavosToRD, clampPageLimit, type PaginatedResponse } from '@/lib/api';
import { isMockMode } from '@/lib/env';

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
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiEmpresaPago>>('/empresa/pagos', {
        query: {
          pagina: params?.pagina ?? 1,
          limite: clampPageLimit(params?.limite),
        },
      });
      return (res.elementos ?? []).map(mapApiPayment);
    }

    const summary = LocalStorageAdapter.get<FinanceSummary>(
      STORAGE_KEYS.FINANCES,
      initialFinanceSummary
    );
    return summary.transactions;
  }

  async getSummary(): Promise<FinanceSummary> {
    if (!isMockMode()) {
      const transactions = await this.listPayments({ pagina: 1, limite: 50 });
      const subtotalIncome = transactions.reduce((s, t) => s + t.subtotalAmount, 0);
      const itbisTotal = transactions.reduce((s, t) => s + t.itbisAmount, 0);
      const grossIncome = transactions.reduce((s, t) => s + t.grossAmount, 0);
      const commission = transactions.reduce((s, t) => s + t.commissionAmount, 0);
      const netIncome = transactions.reduce((s, t) => s + t.netAmount, 0);
      return {
        subtotalIncome,
        itbisTotal,
        grossIncome,
        commission,
        netIncome,
        weeklyChart: [],
        transactions,
      };
    }

    return LocalStorageAdapter.get<FinanceSummary>(
      STORAGE_KEYS.FINANCES,
      initialFinanceSummary
    );
  }
}

export const financeRepository = new FinanceRepository();
