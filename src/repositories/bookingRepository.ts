import { Booking, BookingStatus, ScheduleSlot } from '@/types';
import { IBookingRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialBookingsList, initialScheduleSlots } from '@/mocks/seeds';
// Repositorio de personal para validación de asignaciones (RN-04)
import { staffRepository } from './staffRepository';

export class BookingRepository implements IBookingRepository {
  async list(filters?: {
    status?: BookingStatus | 'todas';
    search?: string;
    serviceId?: string;
  }): Promise<Booking[]> {
    const bookings = LocalStorageAdapter.get<Booking[]>(
      STORAGE_KEYS.BOOKINGS,
      initialBookingsList
    );

    return bookings.filter((b) => {
      if (filters?.status && filters.status !== 'todas' && b.status !== filters.status) {
        return false;
      }
      if (filters?.serviceId && b.serviceId !== filters.serviceId) {
        return false;
      }
      if (filters?.search) {
        const query = filters.search.toLowerCase().trim();
        const matchesName = b.customerName.toLowerCase().includes(query);
        const matchesId = b.id.toLowerCase().includes(query);
        const matchesService = b.serviceName.toLowerCase().includes(query);
        const matchesZone = b.zone.toLowerCase().includes(query);
        if (!matchesName && !matchesId && !matchesService && !matchesZone) {
          return false;
        }
      }
      return true;
    });
  }

  async getById(id: string): Promise<Booking | null> {
    const bookings = await this.list();
    const found = bookings.find((b) => b.id.toLowerCase() === id.toLowerCase());
    return found || null;
  }

  async assignStaff(bookingId: string, staffId: string): Promise<Booking> {
    const staff = await staffRepository.getById(staffId);
    if (!staff) {
      throw new Error(`Personal con ID "${staffId}" no encontrado.`);
    }

    if (staff.status !== 'VERIFICADO' && staff.status !== 'VERIFICADA') {
      throw new Error(
        `No se puede asignar personal con estado "${staff.status}". Solo personal VERIFICADO puede atender reservas.`
      );
    }

    const bookings = LocalStorageAdapter.get<Booking[]>(
      STORAGE_KEYS.BOOKINGS,
      initialBookingsList
    );

    const index = bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      throw new Error(`Reserva "${bookingId}" no encontrada.`);
    }

    const currentBooking = bookings[index];
    const newEvent = {
      id: `evt-${Date.now()}`,
      bookingId,
      timestamp: new Date().toISOString(),
      previousStatus: currentBooking.status,
      newStatus: currentBooking.status,
      note: `Personal asignado: ${staff.name} (${staff.zone})`,
      actor: 'Portal Empresa',
    };

    const updatedBooking: Booking = {
      ...currentBooking,
      assignedStaffId: staff.id,
      assignedStaffName: staff.name,
      events: [newEvent, ...currentBooking.events],
    };

    bookings[index] = updatedBooking;
    LocalStorageAdapter.set(STORAGE_KEYS.BOOKINGS, bookings);
    return updatedBooking;
  }

  async transitionStatus(
    bookingId: string,
    newStatus: BookingStatus,
    note?: string
  ): Promise<Booking> {
    const bookings = LocalStorageAdapter.get<Booking[]>(
      STORAGE_KEYS.BOOKINGS,
      initialBookingsList
    );

    const index = bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      throw new Error(`Reserva "${bookingId}" no encontrada.`);
    }

    const current = bookings[index];

    // Regla: CONFIRMADA -> EN_CAMINO exige personal verificado asignado
    if (newStatus === 'EN_CAMINO' && !current.assignedStaffId) {
      throw new Error('Para cambiar el estado a "EN CAMINO" debe existir personal verificado asignado.');
    }

    const newEvent = {
      id: `evt-${Date.now()}`,
      bookingId,
      timestamp: new Date().toISOString(),
      previousStatus: current.status,
      newStatus,
      note: note || `Estado actualizado a ${newStatus}`,
      actor: 'Portal Empresa',
    };

    const updated: Booking = {
      ...current,
      status: newStatus,
      // RN-06: Al cancelar una reserva se libera la asignación de personal
      assignedStaffId: newStatus === 'CANCELADA' ? null : current.assignedStaffId,
      assignedStaffName: newStatus === 'CANCELADA' ? null : current.assignedStaffName,
      events: [newEvent, ...current.events],
    };

    bookings[index] = updated;
    LocalStorageAdapter.set(STORAGE_KEYS.BOOKINGS, bookings);
    return updated;
  }

  async getScheduleSlots(): Promise<ScheduleSlot[]> {
    return LocalStorageAdapter.get<ScheduleSlot[]>(
      STORAGE_KEYS.SCHEDULE,
      initialScheduleSlots
    );
  }
}

export const bookingRepository = new BookingRepository();
