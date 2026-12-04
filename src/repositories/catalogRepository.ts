import { ServiceCategory, ServiceItem } from '@/types';
import { ICatalogRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialServicesList } from '@/mocks/seeds';
import { apiClient, centavosToRD, rdToCentavos } from '@/lib/api';
import { isMockMode } from '@/lib/env';

interface ApiServicioEmpresa {
  id?: string;
  idCategoria?: string;
  categoria?: { id?: string; codigo?: string; nombre?: string; descripcion?: string } | null;
  nombre?: string;
  descripcion?: string;
  duracionMinutos?: number;
  precioCentavos?: number;
  activo?: boolean;
}

function normalizeCategory(raw?: string): ServiceCategory {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('express')) return 'express';
  if (lower.includes('mudanza')) return 'mudanza';
  return 'profunda';
}

function mapApiService(s: ApiServicioEmpresa): ServiceItem {
  const id = s.idCategoria || s.categoria?.id || s.id || '';
  const name = s.categoria?.nombre || s.nombre || 'Servicio';
  return {
    id,
    name,
    description: s.descripcion || s.categoria?.descripcion || '',
    durationHours: s.duracionMinutos ? Math.round((s.duracionMinutos / 60) * 10) / 10 : 2,
    price: centavosToRD(s.precioCentavos ?? 0),
    active: s.activo ?? true,
    category: normalizeCategory(s.categoria?.codigo || name),
  };
}

export class CatalogRepository implements ICatalogRepository {
  async list(): Promise<ServiceItem[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<{ elementos?: ApiServicioEmpresa[] } | ApiServicioEmpresa[]>(
        '/empresa/servicios'
      );
      const items = Array.isArray(res) ? res : res.elementos ?? [];
      return items.map(mapApiService);
    }

    return LocalStorageAdapter.get<ServiceItem[]>(
      STORAGE_KEYS.SERVICES,
      initialServicesList
    );
  }

  async getById(id: string): Promise<ServiceItem | null> {
    const list = await this.list();
    return list.find((s) => s.id === id) || null;
  }

  async create(data: Omit<ServiceItem, 'id'>): Promise<ServiceItem> {
    if (!isMockMode()) {
      const res = await apiClient.put<ApiServicioEmpresa>(
        `/empresa/servicios/${encodeURIComponent(data.category)}`,
        {
          precioCentavos: rdToCentavos(data.price),
          duracionMinutos: Math.round(data.durationHours * 60),
          descripcion: data.description,
          activo: data.active,
        }
      );
      return mapApiService(res);
    }

    const list = await this.list();
    const newService: ServiceItem = {
      ...data,
      id: `srv-${Date.now().toString().slice(-4)}`,
    };
    const updated = [...list, newService];
    LocalStorageAdapter.set(STORAGE_KEYS.SERVICES, updated);
    return newService;
  }

  async update(id: string, data: Partial<ServiceItem>): Promise<ServiceItem> {
    if (!isMockMode()) {
      const current = await this.getById(id);
      const res = await apiClient.put<ApiServicioEmpresa>(
        `/empresa/servicios/${encodeURIComponent(id)}`,
        {
          precioCentavos: rdToCentavos(data.price ?? current?.price ?? 0),
          duracionMinutos: Math.round((data.durationHours ?? current?.durationHours ?? 2) * 60),
          descripcion: data.description ?? current?.description ?? '',
          activo: data.active ?? current?.active ?? true,
        }
      );
      return mapApiService(res);
    }

    const list = await this.list();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Servicio "${id}" no encontrado.`);
    }

    const updatedItem: ServiceItem = {
      ...list[index],
      ...data,
    };
    list[index] = updatedItem;
    LocalStorageAdapter.set(STORAGE_KEYS.SERVICES, list);
    return updatedItem;
  }

  async toggleActive(id: string): Promise<ServiceItem> {
    const current = await this.getById(id);
    if (!current) throw new Error(`Servicio "${id}" no encontrado.`);
    return this.update(id, { active: !current.active });
  }
}

export const catalogRepository = new CatalogRepository();
