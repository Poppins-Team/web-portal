import type { CompanyManager, NewStaffInput, Staff, StaffChanges, StaffDetail } from '@/types';
import { IStaffRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Esq, Peticion, Respuesta } from '@/lib/api/tipos';
import { nombreCompleto } from '@/lib/api/mapeo';
import { validarArchivosPeticion } from '@/config/limites';
import { responsablesRepository } from './responsablesRepository';
import { ConDestino } from './destinoEmpresa';

type ApiPersonal = Respuesta<'/empresa/personal', 'get'>[number];
type ApiDetalle = Respuesta<'/empresa/personal/{id}', 'get'>;

function mapPersonal(p: ApiPersonal): Staff {
  return {
    id: p.idPersonal,
    name: nombreCompleto(p),
    firstName: p.nombres,
    lastName: p.apellidos,
    email: p.correo,
    photoUrl: p.fotoUrl,
    zoneId: p.zona.idZona,
    zone: p.zona.nombre,
    accountStatus: p.estadoCuenta,
    status: p.estadoVerificacion,
    availability: p.estadoDisponibilidad,
    assignable: p.asignable,
    createdAt: p.fechaCreacion,
  };
}

/** Foto del personal: JPG o PNG (la API quita los metadatos). */
export const TIPOS_FOTO = ['image/jpeg', 'image/png'];

function mapDetalle(p: ApiDetalle): StaffDetail {
  return {
    ...mapPersonal(p),
    categoryIds: p.categorias,
    schedule: p.horarios.map((h) => ({ day: h.dia, start: h.horaInicio, end: h.horaFin })),
    verifications: p.verificaciones.map((v) => ({
      id: v.idVerificacion,
      status: v.estado,
      notes: v.observaciones,
      sentAt: v.fechaEnvio,
      decidedAt: v.fechaDecision ?? null,
      documents: v.documentos,
    })),
  };
}

const horarios = (s: NewStaffInput['schedule']) => s.map((h) => ({ dia: h.day, horaInicio: h.start, horaFin: h.end }));

/** Alta de personal: en el backoffice, `correoEnviado` dice si salió el correo para fijar la contraseña; en el portal es `null`. */
export interface PersonalCreado {
  personal: StaffDetail;
  correoEnviado: boolean | null;
}

/**
 * Personal de la empresa. En el portal: `/empresa/personal`. En el backoffice (ORDEN-ALAN-WEB-5 Y5, BACKEND-3 G5):
 * `/admin/empresas/{id}/personal` y `/admin/personal/{id}`, siempre con motivo; el alta va sin contraseña ni documentos
 * (Auth le envía el correo y los documentos se suben después desde la ficha). Suspender, reactivar, eliminar y el
 * acceso a la app siguen en Cuentas (`/admin/cuentas/personal/{id}`), no aquí.
 */
export class StaffRepository extends ConDestino implements IStaffRepository {
  /** La lista de personal de una empresa no es paginada en la API. */
  async list(): Promise<Staff[]> {
    const res = await apiClient.get<Respuesta<'/empresa/personal', 'get'>>(this.ruta(RUTAS.empresaPersonal, RUTAS.adminEmpresaPersonal));
    return res.map(mapPersonal);
  }

  async getById(id: string): Promise<StaffDetail> {
    const res = await apiClient.get<ApiDetalle>(this.ruta(RUTAS.empresaPersonalDetalle, RUTAS.adminPersonalDetalle, { portal: { id }, admin: { id } }));
    return mapDetalle(res);
  }

  async create(input: NewStaffInput, motivoEscrito?: string): Promise<PersonalCreado> {
    if (this.admin) {
      const motivo = await this.motivo(
        {
          titulo: 'Registrar personal',
          consecuencias: [
            'La trabajadora queda pendiente de verificación hasta que Poppins apruebe sus documentos.',
            'Le llega un correo para fijar su contraseña de la app.',
          ],
        },
        motivoEscrito
      );
      const body: Peticion<'/admin/empresas/{id}/personal', 'post'> = {
        nombres: input.firstName.trim(),
        apellidos: input.lastName.trim(),
        correo: input.email.trim(),
        versionPolitica: input.policyVersion,
        idZona: input.zoneId,
        categorias: input.categoryIds,
        horarios: horarios(input.schedule),
        motivo: motivo.motivo ?? '',
      };
      const res = await apiClient.post<Respuesta<'/admin/empresas/{id}/personal', 'post'>>(
        this.ruta(RUTAS.empresaPersonalCrear, RUTAS.adminEmpresaPersonalCrear),
        body
      );
      return { personal: mapDetalle(res), correoEnviado: res.correoEnviado ?? null };
    }
    if (!input.idCard || !input.criminalRecord) {
      throw new Error('Adjunta la cédula y el certificado de antecedentes penales.');
    }
    const sizeError = validarArchivosPeticion([input.idCard, input.criminalRecord]);
    if (sizeError) throw new Error(sizeError);

    const datos: Esq<'NuevoPersonal'> = {
      nombres: input.firstName.trim(),
      apellidos: input.lastName.trim(),
      correo: input.email.trim(),
      contrasena: input.password ?? '',
      versionPolitica: input.policyVersion,
      idZona: input.zoneId,
      categorias: input.categoryIds,
      horarios: horarios(input.schedule),
    };
    const formData = new FormData();
    formData.append('datos', JSON.stringify(datos));
    formData.append('cedula', input.idCard);
    formData.append('antecedentes_penales', input.criminalRecord);

    const res = await apiClient.post<ApiDetalle>(construirRuta(RUTAS.empresaPersonalCrear), formData, {
      idempotencyKey: true,
    });
    return { personal: mapDetalle(res), correoEnviado: null };
  }

  async suspend(id: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaPersonalSuspender, { id }));
  }

  async reactivate(id: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaPersonalReactivar, { id }));
  }

  async update(id: string, changes: StaffChanges, motivoEscrito?: string): Promise<StaffDetail> {
    const body: Peticion<'/empresa/personal/{id}', 'patch'> & { motivo?: string } = {};
    if (changes.firstName !== undefined) body.nombres = changes.firstName.trim();
    if (changes.lastName !== undefined) body.apellidos = changes.lastName.trim();
    if (changes.zoneId !== undefined) body.idZona = changes.zoneId;
    if (changes.availability !== undefined) body.estadoDisponibilidad = changes.availability;
    if (changes.categoryIds !== undefined) body.categorias = changes.categoryIds;
    if (changes.schedule !== undefined) {
      body.horarios = horarios(changes.schedule);
    }
    const consecuencias = ['Los cambios se ven de inmediato en la app de la trabajadora y en el portal de la empresa.'];
    if (changes.zoneId !== undefined) consecuencias.push('Con la zona nueva, solo se le sugieren reservas de esa zona.');
    if (changes.availability !== undefined && changes.availability !== 'disponible') {
      consecuencias.push('Mientras no esté disponible, no se le sugieren reservas nuevas.');
    }
    Object.assign(body, await this.motivo({ titulo: 'Guardar datos del personal', consecuencias }, motivoEscrito));
    const res = await apiClient.patch<ApiDetalle>(
      this.ruta(RUTAS.empresaPersonalActualizar, RUTAS.adminPersonalActualizar, { portal: { id }, admin: { id } }),
      body
    );
    return mapDetalle(res);
  }

  async updateCredentials(id: string, changes: { email?: string; password?: string }): Promise<void> {
    const body: Peticion<'/empresa/personal/{id}/credenciales', 'patch'> = {};
    if (changes.email !== undefined) body.correo = changes.email.trim();
    if (changes.password !== undefined) body.contrasena = changes.password;
    await apiClient.patch<void>(construirRuta(RUTAS.empresaPersonalCredenciales, { id }), body);
  }

  /** DEC-05: con reservas vivas responde 409 `staff_has_assignments` con `detalles.reservas`. */
  async remove(id: string): Promise<'eliminado' | 'anonimizado'> {
    const res = await apiClient.delete<Respuesta<'/empresa/personal/{id}', 'delete'>>(
      construirRuta(RUTAS.empresaPersonalEliminar, { id })
    );
    return res.resultado;
  }

  async uploadPhoto(id: string, file: File): Promise<StaffDetail> {
    if (!TIPOS_FOTO.includes(file.type)) throw new Error('La foto debe ser una imagen JPG o PNG.');
    const sizeError = validarArchivosPeticion([file]);
    if (sizeError) throw new Error(sizeError);
    const { motivo } = await this.motivo({
      titulo: 'Cambiar la foto',
      consecuencias: ['La foto nueva reemplaza la anterior en la app del hogar y en el portal de la empresa.'],
    });
    const formData = new FormData();
    formData.append('foto', file);
    if (motivo) formData.append('motivo', motivo);
    const res = await apiClient.put<ApiDetalle>(
      this.ruta(RUTAS.empresaPersonalFoto, RUTAS.adminPersonalFoto, { portal: { id }, admin: { id } }),
      formData
    );
    return mapDetalle(res);
  }

  /** D-31: reenvío de la cédula y los antecedentes mientras el personal no esté aprobado. */
  async resubmitDocuments(id: string, documents: { idCard: File; criminalRecord: File }): Promise<StaffDetail> {
    const sizeError = validarArchivosPeticion([documents.idCard, documents.criminalRecord]);
    if (sizeError) throw new Error(sizeError);
    const { motivo } = await this.motivo({
      titulo: 'Subir documentos',
      consecuencias: ['Poppins revisa la cédula y los antecedentes; hasta aprobarlos, la trabajadora no recibe reservas.'],
    });
    const formData = new FormData();
    formData.append('cedula', documents.idCard);
    formData.append('antecedentes_penales', documents.criminalRecord);
    if (motivo) {
      formData.append('motivo', motivo);
      const res = await apiClient.post<ApiDetalle>(construirRuta(RUTAS.adminPersonalDocumentos, { id }), formData);
      return mapDetalle(res);
    }
    const res = await apiClient.post<ApiDetalle>(construirRuta(RUTAS.empresaPersonalDocumentos, { id }), formData, {
      idempotencyKey: true,
    });
    return mapDetalle(res);
  }

  /** Delegan en `responsablesRepository` (Y4: el mismo repositorio sirve al portal y al backoffice). */
  async listManagers(): Promise<CompanyManager[]> {
    return responsablesRepository.list();
  }

  async inviteManager(input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    policyVersion: string;
  }): Promise<CompanyManager> {
    return (await responsablesRepository.invite(input)).responsable;
  }
}

export const staffRepository = new StaffRepository();
