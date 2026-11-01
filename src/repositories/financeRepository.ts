import { FinanceSummary } from '@/types';
import { IFinanceRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialFinanceSummary } from '@/mocks/seeds';

export class FinanceRepository implements IFinanceRepository {
  async getSummary(): Promise<FinanceSummary> {
    return LocalStorageAdapter.get<FinanceSummary>(
      STORAGE_KEYS.FINANCES,
      initialFinanceSummary
    );
  }
}

export const financeRepository = new FinanceRepository();
