import type { Agenda, AgendaBooking, AgendaSlot } from '@/types';
import { IAvailabilityRepository } from './contracts';
import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { refPersonal } from '@/lib/api/mapeo';
import { addDays, fechaSD, horaSD, isoSD, parseLocalDate, toISODate } from '@/utils/dates';
import { ConDestino } from './destinoEmpresa';

type ApiAgenda = Respuesta<'/empresa/agenda', 'get'>;
type ApiReservaAgenda = ApiAgenda['sinAsignar'][number];
type ApiCupo = Respuesta<'/admin/empresas/{id}/cupos', 'post'>;

/** Cupo de la lista del backoffice (`GET /admin/empresas/{id}/cupos`). */
export interface CupoLista {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  occupied: number;
  free: number;
  /** Reservas que lo referencian: con alguna no se borra ni cambia de horario. */
  bookings: number;
}

/** Resultado de crear o editar un cupo: la API avisa (no bloquea) si la capacidad supera al personal (DEC-16). */
export interface CupoGuardado {
  id: string;
  advertencia: string | null;
}

function mapCupoLista(c: ApiCupo): CupoLista {
  return {
    id: c.idCupo,
    date: fechaSD(c.inicio),
    startTime: horaSD(c.inicio),
    endTime: horaSD(c.fin),
    capacity: c.capacidad,
    occupied: c.ocupados,
    free: c.libres,
    bookings: c.reservas,
  };
}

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

/** `GET /empresa/agenda` acepta como máximo 31 días por consulta (400 con un rango mayor). */
const DIAS_MAXIMOS_POR_CONSULTA = 31;

/** Parte un rango de fechas (YYYY-MM-DD, ambas incluidas) en tramos de 31 días como mucho. */
export function tramosDeAgenda(from: string, to: string): Array<{ from: string; to: string }> {
  const tramos: Array<{ from: string; to: string }> = [];
  const fin = parseLocalDate(to);
  let inicio = parseLocalDate(from);
  while (inicio <= fin) {
    const final = addDays(inicio, DIAS_MAXIMOS_POR_CONSULTA - 1);
    const hasta = final < fin ? final : fin;
    tramos.push({ from: toISODate(inicio), to: toISODate(hasta) });
    inicio = addDays(hasta, 1);
  }
  // Un rango al revés se pide tal cual: la API responde con su 400 y la pantalla lo muestra.
  return tramos.length ? tramos : [{ from, to }];
}

/**
 * Agenda y cupos de la empresa (`/empresa/agenda`, `/empresa/cupos`). Los instantes se envían con el
 * desplazamiento de Santo Domingo (el contrato exige zona horaria).
 */
export class AvailabilityRepository extends ConDestino implements IAvailabilityRepository {
  /**
   * La agenda del rango pedido. Un rango de más de 31 días (la cuadrícula de seis semanas de la vista Mes) se pide en
   * tramos y se junta: la API rechaza un rango mayor.
   */
  async getAgenda(range: { from: string; to: string; view: 'dia' | 'semana' | 'mes' }): Promise<Agenda> {
    const respuestas = await Promise.all(
      tramosDeAgenda(range.from, range.to).map((tramo) =>
        apiClient.get<ApiAgenda>(construirRuta(RUTAS.empresaAgenda), {
          query: {
            desde: isoSD(tramo.from, '00:00'),
            hasta: isoSD(tramo.to, '23:59'),
            vista: range.view,
          },
        })
      )
    );
    const primera = respuestas[0];
    const ultima = respuestas[respuestas.length - 1];
    return {
      from: primera.desde,
      to: ultima.hasta,
      view: primera.vista,
      slots: respuestas.flatMap((r) => r.cupos.map(mapCupo)),
      unassigned: respuestas.flatMap((r) => r.sinAsignar.map(mapReservaAgenda)),
    };
  }

  /** Cupos de una página, del más próximo al más lejano (rango de hasta 31 días). */
  async listSlots(range: { from: string; to: string; page: number; limit: number }): Promise<{ items: CupoLista[]; total: number }> {
    const res = await apiClient.get<Respuesta<'/admin/empresas/{id}/cupos', 'get'>>(this.ruta(RUTAS.empresaCupos, RUTAS.adminEmpresaCupos), {
      query: { desde: isoSD(range.from, '00:00'), hasta: isoSD(range.to, '23:59'), pagina: range.page, limite: range.limit },
    });
    return { items: res.elementos.map(mapCupoLista), total: res.total };
  }

  async createSlot(
    input: { date: string; startTime: string; endTime: string; capacity: number },
    motivoEscrito?: string
  ): Promise<CupoGuardado> {
    const motivo = await this.motivo({ titulo: 'Abrir cupo', consecuencias: ['Los hogares pueden reservar en esa franja.'] }, motivoEscrito);
    const body: Peticion<'/empresa/cupos', 'post'> = {
      ...motivo,
      inicio: isoSD(input.date, input.startTime),
      fin: isoSD(input.date, input.endTime),
      capacidad: input.capacity,
    };
    const res = await apiClient.post<ApiCupo | undefined>(this.ruta(RUTAS.empresaCupoCrear, RUTAS.adminEmpresaCupoCrear), body);
    return { id: res?.idCupo ?? '', advertencia: res?.advertencia ?? null };
  }

  async updateSlot(
    id: string,
    input: { date?: string; startTime?: string; endTime?: string; capacity?: number },
    motivoEscrito?: string
  ): Promise<CupoGuardado> {
    const motivo = await this.motivo({ titulo: 'Editar cupo', consecuencias: ['El cupo cambia para las reservas nuevas.'] }, motivoEscrito);
    const body: Peticion<'/empresa/cupos/{id}', 'patch'> & { motivo?: string } = { ...motivo };
    if (input.date && input.startTime) body.inicio = isoSD(input.date, input.startTime);
    if (input.date && input.endTime) body.fin = isoSD(input.date, input.endTime);
    if (input.capacity !== undefined) body.capacidad = input.capacity;
    const res = await apiClient.patch<ApiCupo | undefined>(
      this.ruta(RUTAS.empresaCupoActualizar, RUTAS.adminEmpresaCupoActualizar, { portal: { id }, admin: { idCupo: id } }),
      body
    );
    return { id, advertencia: res?.advertencia ?? null };
  }

  async deleteSlot(id: string, motivoEscrito?: string): Promise<void> {
    const motivo = await this.motivo(
      { titulo: 'Borrar cupo', consecuencias: ['Los hogares dejan de ver esa franja.', 'Si tiene reservas, no se borra.'], peligrosa: true },
      motivoEscrito
    );
    await apiClient.delete(
      this.ruta(RUTAS.empresaCupoEliminar, RUTAS.adminEmpresaCupoEliminar, { portal: { id }, admin: { idCupo: id } }),
      undefined,
      motivo.motivo ? motivo : undefined
    );
  }
}

export const availabilityRepository = new AvailabilityRepository();
