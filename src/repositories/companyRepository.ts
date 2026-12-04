import { CompanyProfile, CompanyStatus } from '@/types';
import { CompanyRegistrationInput, ICompanyRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialCompanyProfile } from '@/mocks/seeds';
import { apiClient } from '@/lib/api';
import { isMockMode } from '@/lib/env';

interface ApiEmpresaPerfil {
  id: string;
  razonSocial?: string;
  nombreComercial: string;
  rnc: string;
  correoEmpresarial?: string;
  correo?: string;
  telefono?: string;
  direccionFiscal?: string;
  estado?: CompanyStatus;
  calificacionPromedio?: number;
  totalResenas?: number;
  serviciosCompletados?: number;
  zonas?: Array<{ zona: string; provincia?: string }>;
}

function mapApiProfile(p: ApiEmpresaPerfil): CompanyProfile {
  const status = p.estado ?? 'certificada';
  return {
    id: p.id,
    commercialName: p.nombreComercial,
    legalName: p.razonSocial,
    rnc: p.rnc,
    email: p.correoEmpresarial || p.correo || '',
    phone: p.telefono || '',
    coverageZone: p.zonas?.[0]?.zona || 'Distrito Nacional',
    address: p.direccionFiscal || '',
    status,
    isVerified: status === 'certificada',
    rating: p.calificacionPromedio ?? 0,
    totalReviews: p.totalResenas ?? 0,
    completedServicesCount: p.serviciosCompletados ?? 0,
  };
}

export class CompanyRepository implements ICompanyRepository {
  async getProfile(): Promise<CompanyProfile> {
    if (!isMockMode()) {
      const res = await apiClient.get<ApiEmpresaPerfil>('/empresa/perfil');
      return mapApiProfile(res);
    }

    return LocalStorageAdapter.get<CompanyProfile>(
      STORAGE_KEYS.COMPANY,
      initialCompanyProfile
    );
  }

  async updateProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile> {
    if (!isMockMode()) {
      const res = await apiClient.patch<ApiEmpresaPerfil>('/empresa/perfil', {
        nombreComercial: data.commercialName,
        correoEmpresarial: data.email,
        telefono: data.phone,
        direccionFiscal: data.address,
      });
      return mapApiProfile(res);
    }

    const current = await this.getProfile();
    const updated: CompanyProfile = {
      ...current,
      ...data,
    };
    LocalStorageAdapter.set(STORAGE_KEYS.COMPANY, updated);
    return updated;
  }

  async registerCompany(input: CompanyRegistrationInput): Promise<{ id: string; estado: string }> {
    const cleanRnc = input.empresa.rnc.replace(/\D/g, '');
    if (cleanRnc.length !== 9 && cleanRnc.length !== 11) {
      throw new Error('El RNC debe contener exactamente 9 u 11 dígitos sin guiones.');
    }

    if (!isMockMode()) {
      if (!input.documentos.rnc || !input.documentos.poliza || !input.documentos.representanteLegal) {
        throw new Error(
          'Debes adjuntar los tres documentos obligatorios: Certificado RNC, Póliza y Representante Legal.'
        );
      }

      const formData = new FormData();
      formData.append(
        'datos',
        JSON.stringify({
          empresa: {
            ...input.empresa,
            rnc: cleanRnc,
          },
          zonas: input.zonas,
          responsable: input.responsable,
          versionPolitica: input.versionPolitica,
        })
      );
      formData.append('rnc', input.documentos.rnc);
      formData.append('poliza', input.documentos.poliza);
      formData.append('representante_legal', input.documentos.representanteLegal);

      const res = await apiClient.post<{ id?: string; empresa?: { id: string; estado: string }; estado?: string }>(
        '/registro/empresa',
        formData,
        { skipAuth: true, idempotencyKey: true }
      );
      return {
        id: res.empresa?.id || res.id || 'registrada',
        estado: res.empresa?.estado || res.estado || 'pendiente',
      };
    }

    return {
      id: `EMP-${Date.now().toString().slice(-4)}`,
      estado: 'pendiente',
    };
  }

  async resetToDefaults(): Promise<void> {
    LocalStorageAdapter.set(STORAGE_KEYS.COMPANY, initialCompanyProfile);
  }
}

export const companyRepository = new CompanyRepository();
