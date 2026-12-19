import type { CompanyTicket, Page, TicketStatus, TicketType } from '@/types';
import { ICompanyTicketRepository } from './contracts';
import { apiClient, clampPageLimit, construirRuta, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';

type ApiLista = Respuesta<'/empresa/tickets', 'get'>;
type ApiResumen = ApiLista['elementos'][number];
type ApiTicket = Respuesta<'/empresa/tickets/{id}', 'get'>;

function mapResumen(t: ApiResumen): CompanyTicket {
  return {
    id: t.idTicket,
    code: t.codigo,
    bookingId: t.idReserva,
    type: t.tipo,
    priority: t.prioridad,
    status: t.estado,
    slaDueAt: t.slaVencimiento,
    createdAt: t.fechaCreacion,
    updatedAt: t.fechaActualizacion,
    messages: [],
  };
}

function mapTicket(t: ApiTicket): CompanyTicket {
  return {
    ...mapResumen({ ...t, idReserva: t.idReserva ?? null }),
    resolution: t.resolucion,
    resolvedAt: t.fechaResolucion ?? null,
    messages: t.mensajes.map((m) => ({
      id: m.idMensaje,
      author: m.autor,
      body: m.contenido,
      timestamp: m.fecha,
    })),
  };
}

export class CompanyTicketRepository implements ICompanyTicketRepository {
  /** BE-010: `estado` y `q` (código o tipo) los filtra el servidor. */
  async list(params?: { pagina?: number; limite?: number; estado?: TicketStatus; q?: string }): Promise<Page<CompanyTicket>> {
    const res = await apiClient.get<ApiLista>(construirRuta(RUTAS.empresaTickets), {
      query: { pagina: params?.pagina ?? 1, limite: clampPageLimit(params?.limite), estado: params?.estado, q: params?.q?.trim() || undefined },
    });
    return {
      items: res.elementos.map(mapResumen),
      page: res.pagina,
      limit: res.limite,
      total: res.total,
    };
  }

  async getById(id: string): Promise<CompanyTicket> {
    const res = await apiClient.get<ApiTicket>(construirRuta(RUTAS.empresaTicketDetalle, { id }));
    return mapTicket(res);
  }

  async create(payload: {
    tipo: TicketType;
    descripcion: string;
    idReserva?: string;
  }): Promise<CompanyTicket> {
    const descripcion = payload.descripcion.trim();
    if (!descripcion) {
      throw new Error('Describe el motivo o detalle del ticket.');
    }
    const body: Peticion<'/empresa/tickets', 'post'> = {
      tipo: payload.tipo,
      descripcion,
      ...(payload.idReserva?.trim() ? { idReserva: payload.idReserva.trim() } : {}),
    };
    const res = await apiClient.post<ApiTicket>(construirRuta(RUTAS.empresaTicketCrear), body, {
      idempotencyKey: true,
    });
    return mapTicket(res);
  }

  async reply(id: string, contenido: string): Promise<CompanyTicket> {
    const texto = contenido.trim();
    if (!texto) {
      throw new Error('Escribe un mensaje antes de enviar.');
    }
    const body: Peticion<'/empresa/tickets/{id}/mensajes', 'post'> = { contenido: texto };
    await apiClient.post(construirRuta(RUTAS.empresaTicketMensaje, { id }), body, {
      idempotencyKey: true,
    });
    return this.getById(id);
  }
}

export const companyTicketRepository = new CompanyTicketRepository();
