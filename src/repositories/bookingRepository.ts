import type { Booking, BookingDetail, BookingFilters, Page } from '@/types';
import { IBookingRepository } from './contracts';
import {
  apiClient,
  centavosToRD,
  clampPageLimit,
  construirRuta,
  RUTAS,
} from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { refPersonal } from '@/lib/api/mapeo';
import { fechaSD, horaSD } from '@/utils/dates';

type ApiLista = Respuesta<'/empresa/reservas', 'get'>;
type ApiResumen = ApiLista['elementos'][number];
export type ApiReservaDetalle = Respuesta<'/empresa/reservas/{id}', 'get'>;

export function mapResumenReserva(r: ApiResumen): Booking {
  const personal = refPersonal(r.personal);
  return {
    id: r.idReserva,
    code: r.codigo,
    status: r.estado,
    startsAt: r.fechaHora,
    date: fechaSD(r.fechaHora),
    time: horaSD(r.fechaHora),
    serviceName: r.categoria,
    zone: r.sector,
    totalAmount: centavosToRD(r.totalCentavos),
    assignedStaffId: personal?.id ?? null,
    assignedStaffName: personal?.name ?? null,
    requiresReview: r.requiereRevision ?? false,
    reviewReason: r.motivoRevision ?? null,
  };
}

export function mapDetalleReserva(r: ApiReservaDetalle): BookingDetail {
  return {
    ...mapResumenReserva(r),
    serviceId: r.idCategoria,
    slot: { id: r.cupo.idCupo, start: r.cupo.inicio, end: r.cupo.fin },
    address: {
      alias: r.direccion.alias,
      street: r.direccion.calle,
      sector: r.direccion.sector,
      city: r.direccion.ciudad,
      latitude: r.direccion.latitud,
      longitude: r.direccion.longitud,
    },
    rooms: r.cantidadHabitaciones,
    notes: r.notas,
    breakdown: {
      categoryPrice: centavosToRD(r.desglose.precioCategoriaCentavos),
      extras: r.desglose.adicionales.map((a) => ({
        name: a.nombre,
        price: centavosToRD(a.precioCentavos),
      })),
      subtotal: centavosToRD(r.desglose.subtotalCentavos),
      itbis: centavosToRD(r.desglose.itbisCentavos),
      total: centavosToRD(r.desglose.totalCentavos),
    },
    payment: r.pago
      ? {
          status: r.pago.estado,
          charged: centavosToRD(r.pago.montoCobradoCentavos),
          commission: centavosToRD(r.pago.comisionCentavos),
          net: centavosToRD(r.pago.netoCentavos),
          refunded: centavosToRD(r.pago.reembolsadoCentavos),
        }
      : null,
    createdAt: r.fechaCreacion,
    onTheWayAt: r.fechaEnCamino,
    finishedAt: r.horaFin,
    assignedAt: r.fechaAsignacion,
    receptionConfirmedAt: r.fechaConfirmacionRecepcion,
    arrivedAt: r.horaLlegada,
    startedAt: r.horaInicio,
    cancelReason: r.motivoCancelacion,
    suggestedStaff: r.personalSugerido.map((p) => refPersonal(p)!),
  };
}

export class BookingRepository implements IBookingRepository {
  async list(filters?: BookingFilters): Promise<Page<Booking>> {
    const res = await apiClient.get<ApiLista>(construirRuta(RUTAS.empresaReservas), {
      query: {
        estado: filters?.status && filters.status !== 'todas' ? filters.status : undefined,
        requiereRevision: filters?.requiresReview ? 'true' : undefined,
        q: filters?.q?.trim() || undefined,
        idCategoria: filters?.categoryId || undefined,
        idPersonal: filters?.staffId || undefined,
        sinPersonal: filters?.unassigned ? 'true' : undefined,
        desde: filters?.from || undefined,
        hasta: filters?.to || undefined,
        pagina: filters?.pagina ?? 1,
        limite: clampPageLimit(filters?.limite),
      },
    });
    return {
      items: res.elementos.map(mapResumenReserva),
      page: res.pagina,
      limit: res.limite,
      total: res.total,
    };
  }

  async getById(id: string): Promise<BookingDetail> {
    const res = await apiClient.get<ApiReservaDetalle>(
      construirRuta(RUTAS.empresaReservaDetalle, { id })
    );
    return mapDetalleReserva(res);
  }

  async assignStaff(bookingId: string, staffId: string): Promise<BookingDetail> {
    const body: Peticion<'/empresa/reservas/{id}/asignar', 'post'> = { idPersonal: staffId };
    const res = await apiClient.post<ApiReservaDetalle>(
      construirRuta(RUTAS.empresaReservaAsignar, { id: bookingId }),
      body,
      { idempotencyKey: true }
    );
    return mapDetalleReserva(res);
  }

  async reassignStaff(bookingId: string, staffId: string, motivo: string): Promise<BookingDetail> {
    const body: Peticion<'/empresa/reservas/{id}/reasignar', 'post'> = {
      idPersonal: staffId,
      motivo: motivo.trim(),
    };
    const res = await apiClient.post<ApiReservaDetalle>(
      construirRuta(RUTAS.empresaReservaReasignar, { id: bookingId }),
      body,
      { idempotencyKey: true }
    );
    return mapDetalleReserva(res);
  }

  async cancelNoStaff(bookingId: string, motivo: string): Promise<BookingDetail> {
    const motivoLimpio = motivo.trim();
    if (!motivoLimpio) {
      throw new Error('Debes indicar el motivo de la cancelación.');
    }
    const body: Peticion<'/empresa/reservas/{id}/cancelar', 'post'> = { motivo: motivoLimpio };
    const res = await apiClient.post<ApiReservaDetalle>(
      construirRuta(RUTAS.empresaReservaCancelar, { id: bookingId }),
      body,
      { idempotencyKey: true }
    );
    return mapDetalleReserva(res);
  }
}

export const bookingRepository = new BookingRepository();
