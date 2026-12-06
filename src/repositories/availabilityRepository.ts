import type { Agenda, AgendaBooking, AgendaSlot } from '@/types';
import { IAvailabilityRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { refPersonal } from '@/lib/api/mapeo';
import { fechaSD, horaSD, isoSD } from '@/utils/dates';

type ApiAgenda = Respuesta<'/empresa/agenda', 'get'>;
type ApiReservaAgenda = ApiAgenda['sinAsignar'][number];

function mapReservaAgenda(r: ApiReservaAgenda): AgendaBooking {
  const personal = refPersonal(r.personal);
  return {
    id: r.idReserva,
    code: r.codigo,
    status: r.estado,
    startsAt: r.fechaHora,
    date: fechaSD(r.fechaHora),
    time: horaSD(r.fechaHora),
    category: r.categoria,
    sector: r.sector,
    staffId: personal?.id ?? null,
    staffName: personal?.name ?? null,
  };
}

function mapCupo(c: ApiAgenda['cupos'][number]): AgendaSlot {
  return {
    id: c.idCupo,
    start: c.inicio,
    end: c.fin,
    date: fechaSD(c.inicio),
    startTime: horaSD(c.inicio),
    endTime: horaSD(c.fin),
    capacity: c.capacidad,
    occupied: c.ocupados,
    free: c.libres,
    bookings: c.reservas.map(mapReservaAgenda),
  };
}

/**
 * Agenda y cupos de la empresa (`/empresa/agenda`, `/empresa/cupos`). Los instantes se envían con el
 * desplazamiento de Santo Domingo (el contrato exige zona horaria).
 */
export class AvailabilityRepository implements IAvailabilityRepository {
  async getAgenda(range: { from: string; to: string; view: 'dia' | 'semana' | 'mes' }): Promise<Agenda> {
    const res = await apiClient.get<ApiAgenda>(construirRuta(RUTAS.empresaAgenda), {
      query: {
        desde: isoSD(range.from, '00:00'),
        hasta: isoSD(range.to, '23:59'),
        vista: range.view,
      },
    });
    return {
      from: res.desde,
      to: res.hasta,
      view: res.vista,
      slots: res.cupos.map(mapCupo),
      unassigned: res.sinAsignar.map(mapReservaAgenda),
    };
  }

  async createSlot(input: {
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
  }): Promise<void> {
    const body: Peticion<'/empresa/cupos', 'post'> = {
      inicio: isoSD(input.date, input.startTime),
      fin: isoSD(input.date, input.endTime),
      capacidad: input.capacity,
    };
    await apiClient.post(construirRuta(RUTAS.empresaCupoCrear), body);
  }

  async updateSlot(
    id: string,
    input: { date?: string; startTime?: string; endTime?: string; capacity?: number }
  ): Promise<void> {
    const body: Peticion<'/empresa/cupos/{id}', 'patch'> = {};
    if (input.date && input.startTime) body.inicio = isoSD(input.date, input.startTime);
    if (input.date && input.endTime) body.fin = isoSD(input.date, input.endTime);
    if (input.capacity !== undefined) body.capacidad = input.capacity;
    await apiClient.patch(construirRuta(RUTAS.empresaCupoActualizar, { id }), body);
  }

  async deleteSlot(id: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.empresaCupoEliminar, { id }));
  }
}

export const availabilityRepository = new AvailabilityRepository();
