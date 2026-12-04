import { CompanyProfile, CompanyStatus } from '@/types';
import { CompanyRegistrationInput, ICompanyRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import { validarArchivosPeticion } from '@/config/limites';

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
    const res = await apiClient.get<ApiEmpresaPerfil>(construirRuta(RUTAS.empresaPerfil));
    return mapApiProfile(res);
  }

  async updateProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile> {
    const res = await apiClient.patch<ApiEmpresaPerfil>(
      construirRuta(RUTAS.empresaPerfilActualizar),
      {
        nombreComercial: data.commercialName,
        correoEmpresarial: data.email,
        telefono: data.phone,
        direccionFiscal: data.address,
      }
    );
    return mapApiProfile(res);
  }

  async registerCompany(input: CompanyRegistrationInput): Promise<{ id: string; estado: string }> {
    const cleanRnc = input.empresa.rnc.replace(/\D/g, '');
    if (cleanRnc.length !== 9 && cleanRnc.length !== 11) {
      throw new Error('El RNC debe contener exactamente 9 u 11 dígitos sin guiones.');
    }

    if (!input.documentos.rnc || !input.documentos.poliza || !input.documentos.representanteLegal) {
      throw new Error(
        'Debes adjuntar los tres documentos obligatorios: Certificado RNC, Póliza y Representante Legal.'
      );
    }

    // D-14: máximo 5 MB por archivo y 4 MB la petición completa (límite de Vercel)
    const sizeError = validarArchivosPeticion([
      input.documentos.rnc,
      input.documentos.poliza,
      input.documentos.representanteLegal,
    ]);
    if (sizeError) {
      throw new Error(sizeError);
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

    const res = await apiClient.post<{
      id?: string;
      empresa?: { id: string; estado: string };
      estado?: string;
    }>(construirRuta(RUTAS.registroEmpresa), formData, { skipAuth: true, idempotencyKey: true });

    return {
      id: res.empresa?.id || res.id || 'registrada',
      estado: res.empresa?.estado || res.estado || 'pendiente',
    };
  }

  async resetToDefaults(): Promise<void> {
    // No-op: los datos provienen de la API real.
  }
}

export const companyRepository = new CompanyRepository();
