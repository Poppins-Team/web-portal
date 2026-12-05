import { Staff, StaffVerificationStatus } from '@/types';
import { IStaffRepository } from './contracts';
import {
  apiClient,
  clampPageLimit,
  construirRuta,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';
import { validarArchivosPeticion } from '@/config/limites';

interface ApiPersonal {
  id: string;
  nombres?: string;
  apellidos?: string;
  nombre?: string;
  correo?: string;
  telefono?: string;
  zona?: string;
  estadoVerificacion?: StaffVerificationStatus;
  estadoCuenta?: 'activa' | 'suspendida' | 'invitada';
  calificacionPromedio?: number;
  serviciosCompletados?: number;
  asignacionesActivas?: number;
}

function mapApiPersonal(p: ApiPersonal): Staff {
  const fullName = p.nombre || `${p.nombres ?? ''} ${p.apellidos ?? ''}`.trim() || 'Personal';
  return {
    id: p.id,
    name: fullName,
    zone: p.zona || 'Santo Domingo',
    status: p.estadoVerificacion ?? 'pendiente',
    accountStatus: p.estadoCuenta ?? 'activa',
    phone: p.telefono || '',
    email: p.correo || '',
    rating: p.calificacionPromedio ?? 0,
    completedJobs: p.serviciosCompletados ?? 0,
    activeAssignments: p.asignacionesActivas ?? 0,
  };
}

export class StaffRepository implements IStaffRepository {
  async list(): Promise<Staff[]> {
    const res = await apiClient.get<PaginatedResponse<ApiPersonal>>(
      construirRuta(RUTAS.empresaPersonal),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map(mapApiPersonal);
  }

  async getById(id: string): Promise<Staff | null> {
    try {
      const res = await apiClient.get<ApiPersonal>(
        construirRuta(RUTAS.empresaPersonalDetalle, { id })
      );
      return mapApiPersonal(res);
    } catch {
      return null;
    }
  }

  async getVerifiedStaff(): Promise<Staff[]> {
    const list = await this.list();
    return list.filter((s) => s.status === 'aprobada' && s.accountStatus !== 'suspendida');
  }

  async create(
    data: Omit<Staff, 'id' | 'completedJobs' | 'activeAssignments'> & {
      contrasena?: string;
      cedula?: File | null;
      antecedentesPenales?: File | null;
    }
  ): Promise<Staff> {
    const sizeError = validarArchivosPeticion([data.cedula, data.antecedentesPenales]);
    if (sizeError) throw new Error(sizeError);

    const [nombres, ...rest] = data.name.trim().split(/\s+/);
    const apellidos = rest.join(' ') || nombres;
    const formData = new FormData();
    formData.append(
      'datos',
      JSON.stringify({
        nombres,
        apellidos,
        correo: data.email,
        telefono: data.phone,
        contrasena: data.contrasena,
      })
    );
    if (data.cedula) formData.append('cedula', data.cedula);
    if (data.antecedentesPenales) {
      formData.append('antecedentes_penales', data.antecedentesPenales);
    }

    const res = await apiClient.post<ApiPersonal>(
      construirRuta(RUTAS.empresaPersonalCrear),
      formData,
      { idempotencyKey: true }
    );
    return mapApiPersonal(res);
  }

  async suspend(id: string, motivo = 'Suspendido por la empresa'): Promise<Staff> {
    const res = await apiClient.post<ApiPersonal>(
      construirRuta(RUTAS.empresaPersonalSuspender, { id }),
      { motivo }
    );
    return mapApiPersonal(res);
  }

  async reactivate(id: string): Promise<Staff> {
    const res = await apiClient.post<ApiPersonal>(
      construirRuta(RUTAS.empresaPersonalReactivar, { id }),
      {}
    );
    return mapApiPersonal(res);
  }
}

export const staffRepository = new StaffRepository();
