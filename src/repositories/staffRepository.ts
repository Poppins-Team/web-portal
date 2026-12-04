import { Staff, StaffVerificationStatus } from '@/types';
import { IStaffRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialStaffList } from '@/mocks/seeds';
import { apiClient, clampPageLimit, type PaginatedResponse } from '@/lib/api';
import { isMockMode } from '@/lib/env';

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
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiPersonal>>('/empresa/personal', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
      return (res.elementos ?? []).map(mapApiPersonal);
    }

    return LocalStorageAdapter.get<Staff[]>(STORAGE_KEYS.STAFF, initialStaffList);
  }

  async getById(id: string): Promise<Staff | null> {
    if (!isMockMode()) {
      try {
        const res = await apiClient.get<ApiPersonal>(`/empresa/personal/${encodeURIComponent(id)}`);
        return mapApiPersonal(res);
      } catch {
        return null;
      }
    }

    const list = await this.list();
    return list.find((s) => s.id === id) || null;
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
    if (!isMockMode()) {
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
      const res = await apiClient.post<ApiPersonal>('/empresa/personal', formData, {
        idempotencyKey: true,
      });
      return mapApiPersonal(res);
    }

    const list = await this.list();
    const newStaff: Staff = {
      id: `staff-${Date.now().toString().slice(-4)}`,
      name: data.name,
      zone: data.zone,
      status: 'pendiente',
      accountStatus: 'activa',
      phone: data.phone,
      email: data.email,
      rating: 0,
      completedJobs: 0,
      activeAssignments: 0,
    };

    const updated = [newStaff, ...list];
    LocalStorageAdapter.set(STORAGE_KEYS.STAFF, updated);
    return newStaff;
  }

  async suspend(id: string, motivo = 'Suspendido por la empresa'): Promise<Staff> {
    if (!isMockMode()) {
      const res = await apiClient.post<ApiPersonal>(
        `/empresa/personal/${encodeURIComponent(id)}/suspender`,
        { motivo }
      );
      return mapApiPersonal(res);
    }

    const list = await this.list();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) throw new Error(`Personal "${id}" no encontrado.`);
    const updated: Staff = { ...list[index], accountStatus: 'suspendida' };
    list[index] = updated;
    LocalStorageAdapter.set(STORAGE_KEYS.STAFF, list);
    return updated;
  }

  async reactivate(id: string): Promise<Staff> {
    if (!isMockMode()) {
      const res = await apiClient.post<ApiPersonal>(
        `/empresa/personal/${encodeURIComponent(id)}/reactivar`,
        {}
      );
      return mapApiPersonal(res);
    }

    const list = await this.list();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) throw new Error(`Personal "${id}" no encontrado.`);
    const updated: Staff = { ...list[index], accountStatus: 'activa' };
    list[index] = updated;
    LocalStorageAdapter.set(STORAGE_KEYS.STAFF, list);
    return updated;
  }
}

export const staffRepository = new StaffRepository();
