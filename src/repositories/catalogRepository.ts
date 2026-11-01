import { ServiceItem } from '@/types';
import { ICatalogRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialServicesList } from '@/mocks/seeds';

export class CatalogRepository implements ICatalogRepository {
  async list(): Promise<ServiceItem[]> {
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
    const list = await this.list();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Servicio "${id}" no encontrado.`);
    }

    const updatedItem: ServiceItem = {
      ...list[index],
      active: !list[index].active,
    };
    list[index] = updatedItem;
    LocalStorageAdapter.set(STORAGE_KEYS.SERVICES, list);
    return updatedItem;
  }
}

export const catalogRepository = new CatalogRepository();
