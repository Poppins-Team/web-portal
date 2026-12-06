import type { CompanyProfile, CompanyZone } from '@/types';
import { CompanyRegistrationInput, ICompanyRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { validarArchivosPeticion } from '@/config/limites';

type ApiPerfil = Respuesta<'/empresa/perfil', 'get'>;

export function mapPerfil(p: ApiPerfil): CompanyProfile {
  return {
    id: p.idEmpresa,
    legalName: p.razonSocial,
    commercialName: p.nombreComercial,
    rnc: p.rnc,
    email: p.correoEmpresarial,
    phone: p.telefonoContacto,
    address: p.direccionFiscal,
    description: p.descripcion,
    logoUrl: p.logoUrl,
    bank: p.banco,
    maskedAccountNumber: p.numeroCuentaEnmascarado,
    status: p.estado,
    certifiedAt: p.fechaCertificacion ?? null,
    commissionRate: p.tasaComision,
    rating: p.calificacionPromedio,
    totalReviews: p.totalResenas,
  };
}

export class CompanyRepository implements ICompanyRepository {
  async getProfile(): Promise<CompanyProfile> {
    const res = await apiClient.get<ApiPerfil>(construirRuta(RUTAS.empresaPerfil));
    return mapPerfil(res);
  }

  async updateProfile(data: {
    commercialName?: string;
    description?: string | null;
    phone?: string;
    bank?: string | null;
    /** Solo se envía cuando hay una cuenta nueva; nunca se manda `null` ni vacío. */
    accountNumber?: string;
  }): Promise<CompanyProfile> {
    const body: Peticion<'/empresa/perfil', 'patch'> = {};
    if (data.commercialName !== undefined) body.nombreComercial = data.commercialName;
    if (data.description !== undefined) body.descripcion = data.description;
    if (data.phone !== undefined) body.telefonoContacto = data.phone;
    if (data.bank !== undefined) body.banco = data.bank;
    if (data.accountNumber) body.numeroCuenta = data.accountNumber;
    const res = await apiClient.patch<ApiPerfil>(construirRuta(RUTAS.empresaPerfilActualizar), body);
    return mapPerfil(res);
  }

  async listZones(): Promise<CompanyZone[]> {
    const res = await apiClient.get<Respuesta<'/empresa/zonas', 'get'>>(construirRuta(RUTAS.empresaZonas));
    return res.map((z) => ({
      id: z.idZona,
      zone: z.zona,
      province: z.provincia,
      staffCount: z.personal,
    }));
  }

  async registerCompany(
    input: CompanyRegistrationInput
  ): Promise<{ id: string; responsibleId: string }> {
    const cleanRnc = input.empresa.rnc.replace(/\D/g, '');
    if (cleanRnc.length !== 9 && cleanRnc.length !== 11) {
      throw new Error('El RNC debe contener exactamente 9 u 11 dígitos sin guiones.');
    }

    if (!input.documentos.rnc || !input.documentos.poliza || !input.documentos.representanteLegal) {
      throw new Error(
        'Debes adjuntar los tres documentos obligatorios: Certificado RNC, Póliza y Representante Legal.'
      );
    }
    if (input.zonas.length === 0) {
      throw new Error('Agrega al menos una zona de cobertura.');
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
        empresa: { ...input.empresa, rnc: cleanRnc },
        zonas: input.zonas,
        responsable: input.responsable,
        versionPolitica: input.versionPolitica,
      })
    );
    formData.append('rnc', input.documentos.rnc);
    formData.append('poliza', input.documentos.poliza);
    formData.append('representante_legal', input.documentos.representanteLegal);

    const res = await apiClient.post<Respuesta<'/registro/empresa', 'post'>>(
      construirRuta(RUTAS.registroEmpresa),
      formData,
      { skipAuth: true, idempotencyKey: true }
    );
    return { id: res.idEmpresa, responsibleId: res.idResponsable };
  }
}

export const companyRepository = new CompanyRepository();
