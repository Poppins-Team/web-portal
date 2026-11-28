import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialBlockedSlots } from '@/mocks/seeds';

/** Capacidad máxima de servicios simultáneos por franja de 2 horas (demo). */
export const SLOT_CAPACITY = 2;

export const slotKey = (date: string, hour: number) => `${date}|${hour}`;

/**
 * Disponibilidad demo de la agenda (W05).
 * Las franjas bloqueadas por la empresa se guardan en localStorage.
 */
export class AvailabilityRepository {
  async listBlocked(): Promise<string[]> {
    return LocalStorageAdapter.get<string[]>(STORAGE_KEYS.AVAILABILITY, initialBlockedSlots);
  }

  async toggleBlocked(key: string): Promise<string[]> {
    const current = await this.listBlocked();
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    LocalStorageAdapter.set(STORAGE_KEYS.AVAILABILITY, next);
    return next;
  }
}

export const availabilityRepository = new AvailabilityRepository();
