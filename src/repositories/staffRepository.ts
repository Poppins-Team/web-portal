import type { CompanyManager, NewStaffInput, Staff, StaffChanges, StaffDetail } from '@/types';
import { IStaffRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Esq, Peticion, Respuesta } from '@/lib/api/tipos';
import { nombreCompleto } from '@/lib/api/mapeo';
import { validarArchivosPeticion } from '@/config/limites';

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

type ApiResponsable = Respuesta<'/empresa/responsables', 'get'>[number];

/** Foto del personal: JPG o PNG (la API quita los metadatos). */
export const TIPOS_FOTO = ['image/jpeg', 'image/png'];

function mapResponsable(r: ApiResponsable): CompanyManager {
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

export class StaffRepository implements IStaffRepository {
  /** La lista de personal de una empresa no es paginada en la API. */
  async list(): Promise<Staff[]> {
    const res = await apiClient.get<Respuesta<'/empresa/personal', 'get'>>(
      construirRuta(RUTAS.empresaPersonal)
    );
    return res.map(mapPersonal);
  }

  async getById(id: string): Promise<StaffDetail> {
    const res = await apiClient.get<ApiDetalle>(construirRuta(RUTAS.empresaPersonalDetalle, { id }));
    return mapDetalle(res);
  }

  async create(input: NewStaffInput): Promise<StaffDetail> {
    if (!input.idCard || !input.criminalRecord) {
      throw new Error('Adjunta la cédula y el certificado de antecedentes penales.');
    }
    const sizeError = validarArchivosPeticion([input.idCard, input.criminalRecord]);
    if (sizeError) throw new Error(sizeError);

    const datos: Esq<'NuevoPersonal'> = {
      nombres: input.firstName.trim(),
      apellidos: input.lastName.trim(),
      correo: input.email.trim(),
      contrasena: input.password,
      versionPolitica: input.policyVersion,
      idZona: input.zoneId,
      categorias: input.categoryIds,
      horarios: input.schedule.map((h) => ({ dia: h.day, horaInicio: h.start, horaFin: h.end })),
    };
    const formData = new FormData();
    formData.append('datos', JSON.stringify(datos));
    formData.append('cedula', input.idCard);
    formData.append('antecedentes_penales', input.criminalRecord);

    const res = await apiClient.post<ApiDetalle>(construirRuta(RUTAS.empresaPersonalCrear), formData, {
      idempotencyKey: true,
    });
    return mapDetalle(res);
  }

  async suspend(id: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaPersonalSuspender, { id }));
  }

  async reactivate(id: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaPersonalReactivar, { id }));
  }

  async update(id: string, changes: StaffChanges): Promise<StaffDetail> {
    const body: Peticion<'/empresa/personal/{id}', 'patch'> = {};
    if (changes.firstName !== undefined) body.nombres = changes.firstName.trim();
    if (changes.lastName !== undefined) body.apellidos = changes.lastName.trim();
    if (changes.zoneId !== undefined) body.idZona = changes.zoneId;
    if (changes.availability !== undefined) body.estadoDisponibilidad = changes.availability;
    if (changes.categoryIds !== undefined) body.categorias = changes.categoryIds;
    if (changes.schedule !== undefined) {
      body.horarios = changes.schedule.map((h) => ({ dia: h.day, horaInicio: h.start, horaFin: h.end }));
    }
    const res = await apiClient.patch<ApiDetalle>(construirRuta(RUTAS.empresaPersonalActualizar, { id }), body);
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
    const formData = new FormData();
    formData.append('foto', file);
    const res = await apiClient.put<ApiDetalle>(construirRuta(RUTAS.empresaPersonalFoto, { id }), formData);
    return mapDetalle(res);
  }

  /** D-31: reenvío de la cédula y los antecedentes mientras el personal no esté aprobado. */
  async resubmitDocuments(id: string, documents: { idCard: File; criminalRecord: File }): Promise<StaffDetail> {
    const sizeError = validarArchivosPeticion([documents.idCard, documents.criminalRecord]);
    if (sizeError) throw new Error(sizeError);
    const formData = new FormData();
    formData.append('cedula', documents.idCard);
    formData.append('antecedentes_penales', documents.criminalRecord);
    const res = await apiClient.post<ApiDetalle>(construirRuta(RUTAS.empresaPersonalDocumentos, { id }), formData, {
      idempotencyKey: true,
    });
    return mapDetalle(res);
  }

  async listManagers(): Promise<CompanyManager[]> {
    const res = await apiClient.get<Respuesta<'/empresa/responsables', 'get'>>(construirRuta(RUTAS.empresaResponsables));
    return res.map(mapResponsable);
  }

  async inviteManager(input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    policyVersion: string;
  }): Promise<CompanyManager> {
    const body: Peticion<'/empresa/responsables', 'post'> = {
      nombres: input.firstName.trim(),
      apellidos: input.lastName.trim(),
      correo: input.email.trim(),
      contrasena: input.password,
      versionPolitica: input.policyVersion,
    };
    const res = await apiClient.post<Respuesta<'/empresa/responsables', 'post'>>(
      construirRuta(RUTAS.empresaResponsableInvitar),
      body,
      { idempotencyKey: true }
    );
    return mapResponsable(res);
  }
}

export const staffRepository = new StaffRepository();
