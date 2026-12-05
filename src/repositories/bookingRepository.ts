import { Booking, BookingEvent, BookingStatus, ScheduleSlot } from '@/types';
import { IBookingRepository } from './contracts';
import {
  apiClient,
  centavosToRD,
  clampPageLimit,
  construirRuta,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';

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
    const res = await apiClient.get<PaginatedResponse<ApiReserva>>(
      construirRuta(RUTAS.empresaReservas),
      {
        query: {
          estado: filters?.status && filters.status !== 'todas' ? filters.status : undefined,
          pagina: filters?.pagina ?? 1,
          limite: clampPageLimit(filters?.limite),
        },
      }
    );
    const list = (res.elementos ?? []).map(mapApiReserva);
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      return list.filter((b) =>
        `${b.id} ${b.customerName} ${b.zone} ${b.serviceName}`.toLowerCase().includes(q)
      );
    }
    return list;
  }

  async getById(id: string): Promise<Booking | null> {
    try {
      const res = await apiClient.get<ApiReserva>(
        construirRuta(RUTAS.empresaReservaDetalle, { id })
      );
      return mapApiReserva(res);
    } catch {
      return null;
    }
  }

  async assignStaff(
    bookingId: string,
    staffId: string,
    motivoReasignacion?: string
  ): Promise<Booking> {
    const isReassign = Boolean(motivoReasignacion);
    const path = isReassign
      ? construirRuta(RUTAS.empresaReservaReasignar, { id: bookingId })
      : construirRuta(RUTAS.empresaReservaAsignar, { id: bookingId });
    const body = isReassign
      ? { idPersonal: staffId, motivo: motivoReasignacion }
      : { idPersonal: staffId };
    const res = await apiClient.post<ApiReserva>(path, body, { idempotencyKey: true });
    return mapApiReserva(res);
  }

  async cancelNoStaff(bookingId: string, motivo: string): Promise<Booking> {
    const cleanMotivo = motivo.trim();
    if (!cleanMotivo) {
      throw new Error('Debes indicar el motivo de la cancelación.');
    }
    const res = await apiClient.post<ApiReserva>(
      construirRuta(RUTAS.empresaReservaCancelar, { id: bookingId }),
      { motivo: cleanMotivo },
      { idempotencyKey: true }
    );
    return mapApiReserva(res);
  }

  async getScheduleSlots(): Promise<ScheduleSlot[]> {
    const res = await apiClient.get<{ elementos?: ScheduleSlot[] } | ScheduleSlot[]>(
      construirRuta(RUTAS.empresaAgenda)
    );
    return Array.isArray(res) ? res : res.elementos ?? [];
  }
}

export const bookingRepository = new BookingRepository();
