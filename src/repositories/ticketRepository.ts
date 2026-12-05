import { CompanyTicket, CompanyTicketMessage, TicketPriority, TicketStatus, TicketType } from '@/types';
import { ICompanyTicketRepository } from './contracts';
import {
  apiClient,
  clampPageLimit,
  construirRuta,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';

interface ApiTicketMensaje {
  id: string;
  rolAutor?: string;
  autor?: string;
  mensaje: string;
  creadoEn: string;
}

interface ApiEmpresaTicket {
  id: string;
  idReserva?: string | null;
  tipo: TicketType;
  descripcion: string;
  estado: TicketStatus;
  prioridad: TicketPriority;
  creadoEn: string;
  actualizadoEn?: string;
  mensajes?: ApiTicketMensaje[];
}

function mapApiTicket(t: ApiEmpresaTicket): CompanyTicket {
  const messages: CompanyTicketMessage[] = (t.mensajes ?? []).map((m) => ({
    id: m.id,
    senderRole: m.rolAutor || 'sistema',
    senderName: m.autor || m.rolAutor || 'Poppins',
    body: m.mensaje,
    timestamp: m.creadoEn,
  }));

  return {
    id: t.id,
    bookingId: t.idReserva ?? null,
    type: t.tipo,
    description: t.descripcion,
    status: t.estado,
    priority: t.prioridad,
    createdAt: t.creadoEn,
    updatedAt: t.actualizadoEn,
    messages,
  };
}

export class CompanyTicketRepository implements ICompanyTicketRepository {
  async list(params?: {
    estado?: string;
    pagina?: number;
    limite?: number;
  }): Promise<CompanyTicket[]> {
    const res = await apiClient.get<PaginatedResponse<ApiEmpresaTicket>>(
      construirRuta(RUTAS.empresaTickets),
      {
        query: {
          estado: params?.estado && params.estado !== 'todos' ? params.estado : undefined,
          pagina: params?.pagina ?? 1,
          limite: clampPageLimit(params?.limite),
        },
      }
    );
    return (res.elementos ?? []).map(mapApiTicket);
  }

  async getById(id: string): Promise<CompanyTicket | null> {
    try {
      const res = await apiClient.get<ApiEmpresaTicket>(
        construirRuta(RUTAS.empresaTicketDetalle, { id })
      );
      return mapApiTicket(res);
    } catch {
      return null;
    }
  }

  async create(payload: {
    tipo: TicketType;
    descripcion: string;
    idReserva?: string;
  }): Promise<CompanyTicket> {
    const cleanDesc = payload.descripcion.trim();
    if (!cleanDesc) {
      throw new Error('Describe el motivo o detalle del ticket.');
    }

    const res = await apiClient.post<ApiEmpresaTicket>(
      construirRuta(RUTAS.empresaTicketCrear),
      {
        tipo: payload.tipo,
        descripcion: cleanDesc,
        ...(payload.idReserva?.trim() ? { idReserva: payload.idReserva.trim() } : {}),
      },
      { idempotencyKey: true }
    );
    return mapApiTicket(res);
  }

  async reply(id: string, mensaje: string): Promise<CompanyTicket> {
    const cleanMsg = mensaje.trim();
    if (!cleanMsg) {
      throw new Error('Escribe un mensaje antes de enviar.');
    }

    await apiClient.post(construirRuta(RUTAS.empresaTicketMensaje, { id }), {
      mensaje: cleanMsg,
    });
    const refreshed = await this.getById(id);
    if (!refreshed) throw new Error('No se pudo recargar el ticket.');
    return refreshed;
  }
}

export const companyTicketRepository = new CompanyTicketRepository();
