import { ServiceCategory, ServiceItem } from '@/types';
import { ICatalogRepository } from './contracts';
import { apiClient, centavosToRD, construirRuta, rdToCentavos, RUTAS } from '@/lib/api';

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
    const res = await apiClient.get<{ elementos?: ApiServicioEmpresa[] } | ApiServicioEmpresa[]>(
      construirRuta(RUTAS.empresaServicios)
    );
    const items = Array.isArray(res) ? res : res.elementos ?? [];
    return items.map(mapApiService);
  }

  async getById(id: string): Promise<ServiceItem | null> {
    const list = await this.list();
    return list.find((s) => s.id === id) || null;
  }

  async create(data: Omit<ServiceItem, 'id'>): Promise<ServiceItem> {
    const res = await apiClient.put<ApiServicioEmpresa>(
      construirRuta(RUTAS.empresaServicioGuardar, { id: data.category }),
      {
        precioCentavos: rdToCentavos(data.price),
        duracionMinutos: Math.round(data.durationHours * 60),
        descripcion: data.description,
        activo: data.active,
      }
    );
    return mapApiService(res);
  }

  async update(id: string, data: Partial<ServiceItem>): Promise<ServiceItem> {
    const current = await this.getById(id);
    const res = await apiClient.put<ApiServicioEmpresa>(
      construirRuta(RUTAS.empresaServicioGuardar, { id }),
      {
        precioCentavos: rdToCentavos(data.price ?? current?.price ?? 0),
        duracionMinutos: Math.round((data.durationHours ?? current?.durationHours ?? 2) * 60),
        descripcion: data.description ?? current?.description ?? '',
        activo: data.active ?? current?.active ?? true,
      }
    );
    return mapApiService(res);
  }

  async toggleActive(id: string): Promise<ServiceItem> {
    const current = await this.getById(id);
    if (!current) throw new Error(`Servicio "${id}" no encontrado.`);
    return this.update(id, { active: !current.active });
  }
}

export const catalogRepository = new CatalogRepository();
