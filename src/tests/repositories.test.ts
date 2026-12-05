import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  bookingRepository,
  staffRepository,
  catalogRepository,
  financeRepository,
  companyTicketRepository,
} from '@/repositories';

describe('PW-14 & PW-15 · Repositorios HTTP del Portal de Empresa', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('PW-14/PW-15 · bookingRepository.list convierte centavos a RD$ y respeta estados en minúscula', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          elementos: [
            {
              id: 'res-125',
              estado: 'confirmada',
              fecha: '2026-11-12',
              horaInicio: '10:00',
              duracionMinutos: 180,
              categoria: { id: 'cat-1', nombre: 'Limpieza profunda' },
              hogar: { nombres: 'María', apellidos: 'Rodríguez', telefono: '809-555-0201' },
              direccion: { calle: 'Calle Fantino Falco #45', zona: 'Piantini' },
              desglose: {
                subtotalCentavos: 185000,
                itbisCentavos: 33300,
                totalCentavos: 218300,
                comisionCentavos: 27750,
                netoCentavos: 157250,
              },
              pagoAprobado: true,
              creadoEn: '2026-11-01T08:30:00Z',
            },
          ],
          pagina: 1,
          limite: 20,
          total: 1,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const list = await bookingRepository.list({ status: 'confirmada' });
    expect(list).toHaveLength(1);
    expect(list[0].status).toBe('confirmada');
    expect(list[0].subtotalAmount).toBe(1850);
    expect(list[0].itbisAmount).toBe(333);
    expect(list[0].totalAmount).toBe(2183);
    expect(list[0].commissionAmount).toBe(277.5);
    expect(list[0].netAmount).toBe(1572.5);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/empresa/reservas?estado=confirmada');
  });

  it('PW-14 · bookingRepository.cancelNoStaff envía POST /empresa/reservas/{id}/cancelar con Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ id: 'res-125', estado: 'cancelada' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const cancelled = await bookingRepository.cancelNoStaff('res-125', 'Sin personal disponible');
    expect(cancelled.status).toBe('cancelada');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/empresa/reservas/res-125/cancelar');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy();
  });

  it('PW-14/PW-15 · staffRepository.getVerifiedStaff filtra únicamente verificación aprobada', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          elementos: [
            { id: 'st-1', nombres: 'Ana', apellidos: 'Pérez', estadoVerificacion: 'aprobada', estadoCuenta: 'activa' },
            { id: 'st-2', nombres: 'Eva', apellidos: 'Núñez', estadoVerificacion: 'pendiente', estadoCuenta: 'activa' },
            { id: 'st-3', nombres: 'Rosa', apellidos: 'Martínez', estadoVerificacion: 'rechazada', estadoCuenta: 'suspendida' },
          ],
          pagina: 1,
          limite: 50,
          total: 3,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const verified = await staffRepository.getVerifiedStaff();
    expect(verified).toHaveLength(1);
    expect(verified[0].id).toBe('st-1');
    expect(verified[0].status).toBe('aprobada');
  });

  it('PW-14/PW-15 · catalogRepository convierte precioCentavos a RD$ y envía rdToCentavos al guardar', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          idCategoria: 'profunda',
          categoria: { id: 'profunda', codigo: 'profunda', nombre: 'Limpieza profunda' },
          precioCentavos: 250000,
          duracionMinutos: 180,
          activo: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const created = await catalogRepository.create({
      name: 'Limpieza profunda',
      description: 'Profunda residencial',
      durationHours: 3,
      price: 2500,
      active: true,
      category: 'profunda',
    });
    expect(created.price).toBe(2500);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body)).precioCentavos).toBe(250000);
  });

  it('PW-14/PW-15 · financeRepository.listPayments mapea subtotal, ITBIS, total, comisión y neto desde API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          elementos: [
            {
              id: 'pay-1',
              idReserva: 'res-125',
              fecha: '2026-11-12',
              nombreServicio: 'Limpieza profunda',
              subtotalCentavos: 185000,
              itbisCentavos: 33300,
              totalCentavos: 218300,
              comisionCentavos: 27750,
              netoCentavos: 157250,
              estado: 'aprobado',
            },
          ],
          pagina: 1,
          limite: 20,
          total: 1,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const payments = await financeRepository.listPayments();
    expect(payments).toHaveLength(1);
    expect(payments[0].subtotalAmount).toBe(1850);
    expect(payments[0].itbisAmount).toBe(333);
    expect(payments[0].commissionAmount).toBe(277.5);
    expect(payments[0].netAmount).toBe(1572.5);
  });

  it('PW-14 · companyTicketRepository.create envía POST /empresa/tickets sin campo de prioridad', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'tck-1',
          tipo: 'problema_servicio',
          descripcion: 'Consulta de acceso',
          estado: 'abierto',
          prioridad: 'media',
          creadoEn: '2026-11-12T10:00:00Z',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const ticket = await companyTicketRepository.create({
      tipo: 'problema_servicio',
      descripcion: 'Consulta de acceso',
      idReserva: 'res-125',
    });
    expect(ticket.status).toBe('abierto');
    expect(ticket.priority).toBe('media');
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const sent = JSON.parse(String(init.body));
    expect(sent.prioridad).toBeUndefined();
    expect(sent.tipo).toBe('problema_servicio');
  });
});
