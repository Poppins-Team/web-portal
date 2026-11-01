import { Staff } from '@/types';
import { IStaffRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialStaffList } from '@/mocks/seeds';

export class StaffRepository implements IStaffRepository {
  async list(): Promise<Staff[]> {
    return LocalStorageAdapter.get<Staff[]>(
      STORAGE_KEYS.STAFF,
      initialStaffList
    );
  }

  async getById(id: string): Promise<Staff | null> {
    const list = await this.list();
    return list.find((s) => s.id === id) || null;
  }

  async getVerifiedStaff(): Promise<Staff[]> {
    const list = await this.list();
    return list.filter((s) => s.status === 'VERIFICADO' || s.status === 'VERIFICADA');
  }

  async create(data: Omit<Staff, 'id' | 'completedJobs' | 'activeAssignments'>): Promise<Staff> {
    const list = await this.list();
    const newStaff: Staff = {
      ...data,
      id: `staff-${Date.now().toString().slice(-4)}`,
      completedJobs: 0,
      activeAssignments: 0,
    };

    const updated = [newStaff, ...list];
    LocalStorageAdapter.set(STORAGE_KEYS.STAFF, updated);
    return newStaff;
  }

  async updateStatus(id: string, status: Staff['status']): Promise<Staff> {
    const list = await this.list();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Personal "${id}" no encontrado.`);
    }

    const updatedItem: Staff = {
      ...list[index],
      status,
    };
    list[index] = updatedItem;
    LocalStorageAdapter.set(STORAGE_KEYS.STAFF, list);
    return updatedItem;
  }
}

export const staffRepository = new StaffRepository();
