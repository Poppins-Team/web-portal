import { Booking, BookingEvent, BookingStatus, ScheduleSlot } from '@/types';
import { IBookingRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialBookingsList, initialScheduleSlots } from '@/mocks/seeds';
import { staffRepository } from './staffRepository';
import { apiClient, centavosToRD, clampPageLimit, type PaginatedResponse } from '@/lib/api';
import { isMockMode } from '@/lib/env';

interface ApiReserva {
  id: string;
  estado: BookingStatus;
  fecha?: string;
  horaInicio?: string;
  duracionMinutos?: number;
  categoria?: { id?: string; nombre?: string } | null;
  nombreServicio?: string;
  hogar?: { nombres?: string; apellidos?: string; telefono?: string } | null;
  direccion?: { calle?: string; sector?: string; zona?: string; notas?: string } | null;
  personal?: { id?: string; nombres?: string; apellidos?: string } | null;
  subtotalCentavos?: number;
  itbisCentavos?: number;
  totalCentavos?: number;
  comisionCentavos?: number;
  netoCentavos?: number;
  desglose?: {
    subtotalCentavos?: number;
    itbisCentavos?: number;
    totalCentavos?: number;
    comisionCentavos?: number;
    netoCentavos?: number;
  } | null;
  pagoAprobado?: boolean;
  notas?: string;
  creadoEn?: string;
  eventos?: Array<{
    id?: string;
    estadoAnterior?: BookingStatus | null;
    estadoNuevo?: BookingStatus;
    nota?: string;
    actor?: string;
    creadoEn?: string;
  }>;
}

function mapApiReserva(r: ApiReserva): Booking {
  const desglose = r.desglose ?? r;
  const subtotal = centavosToRD(desglose.subtotalCentavos ?? r.subtotalCentavos ?? 0);
  const itbis = centavosToRD(desglose.itbisCentavos ?? r.itbisCentavos ?? 0);
  const total = centavosToRD(desglose.totalCentavos ?? r.totalCentavos ?? 0);
  const commission = centavosToRD(desglose.comisionCentavos ?? r.comisionCentavos ?? 0);
  const net = centavosToRD(desglose.netoCentavos ?? r.netoCentavos ?? 0);

  const customerName = r.hogar
    ? `${r.hogar.nombres ?? ''} ${r.hogar.apellidos ?? ''}`.trim() || 'Cliente'
    : 'Cliente';
  const staffName = r.personal
    ? `${r.personal.nombres ?? ''} ${r.personal.apellidos ?? ''}`.trim() || null
    : null;

  const events: BookingEvent[] = (r.eventos ?? []).map((e, idx) => ({
    id: e.id || `evt-${idx}`,
    bookingId: r.id,
    timestamp: e.creadoEn || r.creadoEn || new Date().toISOString(),
    previousStatus: e.estadoAnterior ?? null,
    newStatus: e.estadoNuevo ?? r.estado,
    note: e.nota || `Estado: ${e.estadoNuevo ?? r.estado}`,
    actor: e.actor || 'Sistema Poppins',
  }));

  return {
    id: r.id,
    customerName,
    customerPhone: r.hogar?.telefono || '',
    address: r.direccion?.calle || '',
    zone: r.direccion?.zona || r.direccion?.sector || '',
    serviceId: r.categoria?.id || '',
    serviceName: r.categoria?.nombre || r.nombreServicio || 'Servicio',
    date: (r.fecha || '').slice(0, 10),
    time: r.horaInicio || '',
    durationHours: r.duracionMinutos ? Math.round((r.duracionMinutos / 60) * 10) / 10 : 2,
    subtotalAmount: subtotal,
    itbisAmount: itbis,
    totalAmount: total,
    commissionAmount: commission,
    netAmount: net,
    status: r.estado,
    assignedStaffId: r.personal?.id ?? null,
    assignedStaffName: staffName,
    paymentApproved: r.pagoAprobado ?? r.estado !== 'agendada',
    events,
    notes: r.notas || r.direccion?.notas,
    createdAt: r.creadoEn || new Date().toISOString(),
  };
}

export class BookingRepository implements IBookingRepository {
  async list(filters?: {
    status?: BookingStatus | 'todas';
    search?: string;
    serviceId?: string;
    pagina?: number;
    limite?: number;
  }): Promise<Booking[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiReserva>>('/empresa/reservas', {
        query: {
          estado: filters?.status && filters.status !== 'todas' ? filters.status : undefined,
          pagina: filters?.pagina ?? 1,
          limite: clampPageLimit(filters?.limite),
        },
      });
      const list = (res.elementos ?? []).map(mapApiReserva);
      if (filters?.search) {
        const q = filters.search.toLowerCase().trim();
        return list.filter((b) =>
          `${b.id} ${b.customerName} ${b.zone} ${b.serviceName}`.toLowerCase().includes(q)
        );
      }
      return list;
    }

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
    if (!isMockMode()) {
      try {
        const res = await apiClient.get<ApiReserva>(`/empresa/reservas/${encodeURIComponent(id)}`);
        return mapApiReserva(res);
      } catch {
        return null;
      }
    }

    const bookings = await this.list();
    return bookings.find((b) => b.id.toLowerCase() === id.toLowerCase()) || null;
  }

  async assignStaff(
    bookingId: string,
    staffId: string,
    motivoReasignacion?: string
  ): Promise<Booking> {
    if (!isMockMode()) {
      const current = await this.getById(bookingId);
      const isReassign = Boolean(current?.assignedStaffId);
      const path = isReassign
        ? `/empresa/reservas/${encodeURIComponent(bookingId)}/reasignar`
        : `/empresa/reservas/${encodeURIComponent(bookingId)}/asignar`;
      const body = isReassign
        ? { idPersonal: staffId, motivo: motivoReasignacion || 'Reasignación operativa' }
        : { idPersonal: staffId };
      const res = await apiClient.post<ApiReserva>(path, body, { idempotencyKey: true });
      return mapApiReserva(res);
    }

    const staff = await staffRepository.getById(staffId);
    if (!staff) {
      throw new Error(`Personal con ID "${staffId}" no encontrado.`);
    }

    if (staff.status !== 'aprobada') {
      throw new Error(
        `No se puede asignar personal con estado "${staff.status}". Solo personal con verificación aprobada puede atender reservas.`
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
    const newEvent: BookingEvent = {
      id: `evt-${Date.now()}`,
      bookingId,
      timestamp: new Date().toISOString(),
      previousStatus: currentBooking.status,
      newStatus: currentBooking.status,
      note: currentBooking.assignedStaffId
        ? `Personal reasignado a ${staff.name}${motivoReasignacion ? ` (${motivoReasignacion})` : ''}`
        : `Personal asignado: ${staff.name} (${staff.zone})`,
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

  async cancelNoStaff(bookingId: string, motivo: string): Promise<Booking> {
    const cleanMotivo = motivo.trim();
    if (!cleanMotivo) {
      throw new Error('Debes indicar el motivo de la cancelación.');
    }

    if (!isMockMode()) {
      const res = await apiClient.post<ApiReserva>(
        `/empresa/reservas/${encodeURIComponent(bookingId)}/cancelar`,
        { motivo: cleanMotivo },
        { idempotencyKey: true }
      );
      return mapApiReserva(res);
    }

    const bookings = LocalStorageAdapter.get<Booking[]>(
      STORAGE_KEYS.BOOKINGS,
      initialBookingsList
    );

    const index = bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      throw new Error(`Reserva "${bookingId}" no encontrada.`);
    }

    const current = bookings[index];
    if (current.status !== 'confirmada') {
      throw new Error('Solo se pueden cancelar por falta de personal reservas en estado confirmada.');
    }

    const newEvent: BookingEvent = {
      id: `evt-${Date.now()}`,
      bookingId,
      timestamp: new Date().toISOString(),
      previousStatus: current.status,
      newStatus: 'cancelada',
      note: `Cancelada por falta de personal: ${cleanMotivo}`,
      actor: 'Portal Empresa',
    };

    const updated: Booking = {
      ...current,
      status: 'cancelada',
      assignedStaffId: null,
      assignedStaffName: null,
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
