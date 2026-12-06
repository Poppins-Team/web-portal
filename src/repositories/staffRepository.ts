import type { NewStaffInput, Staff, StaffDetail } from '@/types';
import { IStaffRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Esq, Respuesta } from '@/lib/api/tipos';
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
}

export const staffRepository = new StaffRepository();
