import type { CompanyManager } from '@/types';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { ConDestino } from './destinoEmpresa';

type ApiResponsable = Respuesta<'/empresa/responsables', 'get'>[number];

export function mapResponsable(r: ApiResponsable): CompanyManager {
  return {
    id: r.idResponsable,
    firstName: r.nombres,
    lastName: r.apellidos,
    email: r.correo,
    phone: r.telefono,
    status: r.estado,
    invitedAt: r.fechaInvitacion,
    activatedAt: r.fechaActivacion ?? null,
  };
}

export interface InvitacionResponsable {
  firstName: string;
  lastName: string;
  email: string;
  /** Solo en el portal: el backoffice invita sin contraseña y Auth le envía el correo para fijarla (D-1). */
  password?: string;
  policyVersion: string;
}

/**
 * Responsables de la empresa (usuarios del portal). En el portal: `/empresa/responsables` con contraseña inicial.
 * En el backoffice (Y4): `/admin/empresas/{id}/responsables`, sin contraseña, con motivo y con `correoEnviado`.
 */
export class ResponsablesRepository extends ConDestino {
  async list(): Promise<CompanyManager[]> {
    const res = await apiClient.get<Respuesta<'/empresa/responsables', 'get'>>(this.ruta(RUTAS.empresaResponsables, RUTAS.adminEmpresaResponsables));
    return res.map(mapResponsable);
  }

  /** `correoEnviado` solo llega del backoffice; en el portal es `null`. */
  async invite(input: InvitacionResponsable, motivoEscrito?: string): Promise<{ responsable: CompanyManager; correoEnviado: boolean | null }> {
    const datos = { nombres: input.firstName.trim(), apellidos: input.lastName.trim(), correo: input.email.trim(), versionPolitica: input.policyVersion };
    if (this.admin) {
      const motivo = await this.motivo(
        { titulo: 'Invitar responsable', consecuencias: ['La persona entra al portal de la empresa con el mismo acceso que los demás responsables.'] },
        motivoEscrito
      );
      const body: Peticion<'/admin/empresas/{id}/responsables', 'post'> = { ...datos, motivo: motivo.motivo ?? '' };
      const res = await apiClient.post<Respuesta<'/admin/empresas/{id}/responsables', 'post'>>(this.ruta(RUTAS.empresaResponsableInvitar, RUTAS.adminEmpresaResponsableInvitar), body);
      return { responsable: mapResponsable(res), correoEnviado: res.correoEnviado ?? null };
    }
    const body: Peticion<'/empresa/responsables', 'post'> = { ...datos, contrasena: input.password ?? '' };
    const res = await apiClient.post<Respuesta<'/empresa/responsables', 'post'>>(construirRuta(RUTAS.empresaResponsableInvitar), body, {
      idempotencyKey: true,
    });
    return { responsable: mapResponsable(res), correoEnviado: null };
  }

  /** Backoffice: nombres, apellidos y teléfono (`null` lo borra) con motivo. El cuerpo lo arma `FormularioEntidad`. */
  async update(id: string, cuerpo: Peticion<'/admin/responsables/{id}', 'patch'>): Promise<void> {
    await apiClient.patch<Respuesta<'/admin/responsables/{id}', 'patch'>>(construirRuta(RUTAS.adminResponsableActualizar, { id }), cuerpo);
  }
}

export const responsablesRepository = new ResponsablesRepository();
