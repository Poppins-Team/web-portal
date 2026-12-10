import type { CompanyDocuments, CompanyProfile, CompanySetupStatus, CompanyVerification, CompanyZone } from '@/types';
import { CompanyRegistrationInput, ICompanyRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { validarArchivosPeticion } from '@/config/limites';
import { addDays, hoyEnSantoDomingo, isoSD, parseLocalDate, toISODate } from '@/utils/dates';

type ApiPerfil = Respuesta<'/empresa/perfil', 'get'>;
type ApiZona = Respuesta<'/empresa/zonas', 'get'>[number];
type ApiVerificacion = Respuesta<'/empresa/verificacion', 'get'>;

/** Logo: JPG o PNG (la API quita los metadatos). */
export const TIPOS_LOGO = ['image/jpeg', 'image/png'];

function mapZona(z: ApiZona): CompanyZone {
  return { id: z.idZona, zone: z.zona, province: z.provincia, staffCount: z.personal, sectorId: z.idSector ?? null };
}

function mapVerificacion(v: ApiVerificacion): CompanyVerification {
  return {
    companyStatus: v.estado,
    history: v.historial.map((h) => ({
      id: h.idVerificacion,
      status: h.estado,
      observations: h.observaciones,
      sentAt: h.fechaEnvio,
      decidedAt: h.fechaDecision ?? null,
      documents: h.documentos ?? [],
    })),
  };
}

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

  /**
   * Lo que le falta a la empresa para recibir reservas: zonas, servicios activos, personal y cupos de
   * los próximos 30 días. Cuatro consultas en paralelo; de los cupos solo se pide el `total`.
   */
  async getSetupStatus(): Promise<CompanySetupStatus> {
    const hoy = hoyEnSantoDomingo();
    const [zonas, servicios, personal, cupos] = await Promise.all([
      apiClient.get<Respuesta<'/empresa/zonas', 'get'>>(construirRuta(RUTAS.empresaZonas)),
      apiClient.get<Respuesta<'/empresa/servicios', 'get'>>(construirRuta(RUTAS.empresaServicios)),
      apiClient.get<Respuesta<'/empresa/personal', 'get'>>(construirRuta(RUTAS.empresaPersonal)),
      apiClient.get<Respuesta<'/empresa/cupos', 'get'>>(construirRuta(RUTAS.empresaCupos), {
        query: {
          desde: isoSD(hoy, '00:00'),
          hasta: isoSD(toISODate(addDays(parseLocalDate(hoy), 30)), '00:00'),
          pagina: 1,
          limite: 1,
        },
      }),
    ]);
    return {
      zones: zonas.length,
      activeServices: servicios.filter((s) => s.activo !== false).length,
      staff: personal.length,
      approvedStaff: personal.filter((p) => p.estadoVerificacion === 'aprobada').length,
      upcomingSlots: cupos.total,
    };
  }

  async listZones(): Promise<CompanyZone[]> {
    const res = await apiClient.get<Respuesta<'/empresa/zonas', 'get'>>(construirRuta(RUTAS.empresaZonas));
    return res.map(mapZona);
  }

  async uploadLogo(file: File): Promise<CompanyProfile> {
    if (!TIPOS_LOGO.includes(file.type)) throw new Error('El logo debe ser una imagen JPG o PNG.');
    const sizeError = validarArchivosPeticion([file]);
    if (sizeError) throw new Error(sizeError);
    const formData = new FormData();
    formData.append('logo', file);
    const res = await apiClient.put<ApiPerfil>(construirRuta(RUTAS.empresaPerfilLogo), formData);
    return mapPerfil(res);
  }

  /** DEC-08 (Y2): la zona se escoge de la lista de sectores; el nombre y la provincia los pone el servidor. */
  async createZone(data: { sectorId: string }): Promise<CompanyZone> {
    const body: Peticion<'/empresa/zonas', 'post'> = { idSector: data.sectorId };
    const res = await apiClient.post<Respuesta<'/empresa/zonas', 'post'>>(construirRuta(RUTAS.empresaZonaCrear), body);
    return mapZona(res);
  }

  /** Cambia el sector de la zona (también para vincular una zona de texto libre de antes de la lista). */
  async updateZone(id: string, data: { sectorId: string }): Promise<CompanyZone> {
    const body: Peticion<'/empresa/zonas/{id}', 'patch'> = { idSector: data.sectorId };
    const res = await apiClient.patch<Respuesta<'/empresa/zonas/{id}', 'patch'>>(
      construirRuta(RUTAS.empresaZonaActualizar, { id }),
      body
    );
    return mapZona(res);
  }

  /** 409 `zone_has_staff` si la zona tiene personal: el mensaje de la API se muestra tal cual. */
  async deleteZone(id: string): Promise<void> {
    await apiClient.delete<void>(construirRuta(RUTAS.empresaZonaEliminar, { id }));
  }

  async getVerification(): Promise<CompanyVerification> {
    const res = await apiClient.get<ApiVerificacion>(construirRuta(RUTAS.empresaVerificacion));
    return mapVerificacion(res);
  }

  /** Reenvío de los tres documentos (solo con la empresa pendiente); cada envío abre una verificación nueva. */
  async resubmitDocuments(documents: CompanyDocuments): Promise<CompanyVerification> {
    const sizeError = validarArchivosPeticion([documents.rnc, documents.poliza, documents.representanteLegal]);
    if (sizeError) throw new Error(sizeError);
    const formData = new FormData();
    formData.append('rnc', documents.rnc);
    formData.append('poliza', documents.poliza);
    formData.append('representante_legal', documents.representanteLegal);
    const res = await apiClient.post<Respuesta<'/empresa/verificacion/documentos', 'post'>>(
      construirRuta(RUTAS.empresaVerificacionDocumentos),
      formData,
      { idempotencyKey: true }
    );
    return mapVerificacion(res);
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
