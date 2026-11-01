import { CompanyProfile } from '@/types';
import { ICompanyRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialCompanyProfile } from '@/mocks/seeds';

export class CompanyRepository implements ICompanyRepository {
  async getProfile(): Promise<CompanyProfile> {
    return LocalStorageAdapter.get<CompanyProfile>(
      STORAGE_KEYS.COMPANY,
      initialCompanyProfile
    );
  }

  async updateProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile> {
    const current = await this.getProfile();
    const updated: CompanyProfile = {
      ...current,
      ...data,
    };
    LocalStorageAdapter.set(STORAGE_KEYS.COMPANY, updated);
    return updated;
  }

  async resetToDefaults(): Promise<void> {
    LocalStorageAdapter.set(STORAGE_KEYS.COMPANY, initialCompanyProfile);
  }
}

export const companyRepository = new CompanyRepository();
