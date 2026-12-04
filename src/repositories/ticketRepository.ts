import { CompanyTicket, CompanyTicketMessage, TicketPriority, TicketStatus, TicketType } from '@/types';
import { ICompanyTicketRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialCompanyTickets } from '@/mocks/seeds';
import { apiClient, clampPageLimit, type PaginatedResponse } from '@/lib/api';
import { isMockMode } from '@/lib/env';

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
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiEmpresaTicket>>('/empresa/tickets', {
        query: {
          estado: params?.estado && params.estado !== 'todos' ? params.estado : undefined,
          pagina: params?.pagina ?? 1,
          limite: clampPageLimit(params?.limite),
        },
      });
      return (res.elementos ?? []).map(mapApiTicket);
    }

    const list = LocalStorageAdapter.get<CompanyTicket[]>(
      STORAGE_KEYS.TICKETS,
      initialCompanyTickets
    );
    if (params?.estado && params.estado !== 'todos') {
      return list.filter((t) => t.status === params.estado);
    }
    return list;
  }

  async getById(id: string): Promise<CompanyTicket | null> {
    if (!isMockMode()) {
      try {
        const res = await apiClient.get<ApiEmpresaTicket>(
          `/empresa/tickets/${encodeURIComponent(id)}`
        );
        return mapApiTicket(res);
      } catch {
        return null;
      }
    }

    const list = await this.list();
    return list.find((t) => t.id === id) ?? null;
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

    if (!isMockMode()) {
      const res = await apiClient.post<ApiEmpresaTicket>(
        '/empresa/tickets',
        {
          tipo: payload.tipo,
          descripcion: cleanDesc,
          ...(payload.idReserva?.trim() ? { idReserva: payload.idReserva.trim() } : {}),
        },
        { idempotencyKey: true }
      );
      return mapApiTicket(res);
    }

    const list = LocalStorageAdapter.get<CompanyTicket[]>(
      STORAGE_KEYS.TICKETS,
      initialCompanyTickets
    );
    const now = new Date().toISOString();
    const created: CompanyTicket = {
      id: `TCK-${Date.now().toString().slice(-4)}`,
      bookingId: payload.idReserva?.trim() || null,
      type: payload.tipo,
      description: cleanDesc,
      status: 'abierto',
      // En producción la prioridad la asigna el servidor según el tipo
      priority: payload.tipo === 'cobro_incorrecto' ? 'alta' : 'media',
      createdAt: now,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: 'responsable',
          senderName: 'Empresa',
          body: cleanDesc,
          timestamp: now,
        },
      ],
    };
    LocalStorageAdapter.set(STORAGE_KEYS.TICKETS, [created, ...list]);
    return created;
  }

  async reply(id: string, mensaje: string): Promise<CompanyTicket> {
    const cleanMsg = mensaje.trim();
    if (!cleanMsg) {
      throw new Error('Escribe un mensaje antes de enviar.');
    }

    if (!isMockMode()) {
      await apiClient.post(`/empresa/tickets/${encodeURIComponent(id)}/mensajes`, {
        mensaje: cleanMsg,
      });
      const refreshed = await this.getById(id);
      if (!refreshed) throw new Error('No se pudo recargar el ticket.');
      return refreshed;
    }

    const list = LocalStorageAdapter.get<CompanyTicket[]>(
      STORAGE_KEYS.TICKETS,
      initialCompanyTickets
    );
    const idx = list.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Ticket "${id}" no encontrado.`);

    const current = list[idx];
    if (current.status === 'resuelto') {
      throw new Error('Este ticket ya fue resuelto y no admite más mensajes.');
    }

    const updated: CompanyTicket = {
      ...current,
      status: current.status === 'abierto' ? 'en_proceso' : current.status,
      messages: [
        ...current.messages,
        {
          id: `msg-${Date.now()}`,
          senderRole: 'responsable',
          senderName: 'Empresa',
          body: cleanMsg,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    list[idx] = updated;
    LocalStorageAdapter.set(STORAGE_KEYS.TICKETS, list);
    return updated;
  }
}

export const companyTicketRepository = new CompanyTicketRepository();
