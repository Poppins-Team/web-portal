import { describe, it, expect, beforeEach } from 'vitest';
import {
  bookingRepository,
  staffRepository,
  catalogRepository,
  financeRepository,
  companyTicketRepository,
  LocalStorageAdapter,
} from '@/repositories';

describe('Poppins Enterprise Portal - Repositorios y Reglas de Negocio', () => {
  beforeEach(() => {
    LocalStorageAdapter.resetAll();
  });

  it('RN-01 & RN-05: Las reservas confirmadas usan estados en minúscula y cuentan con pago aprobado', async () => {
    const booking = await bookingRepository.getById('POP-125');
    expect(booking).not.toBeNull();
    expect(booking?.status).toBe('confirmada');
    expect(booking?.paymentApproved).toBe(true);
    expect(booking?.subtotalAmount).toBe(1850);
    expect(booking?.itbisAmount).toBe(333);
    expect(booking?.totalAmount).toBe(2183);
    expect(booking?.commissionAmount).toBe(277.5);
    expect(booking?.netAmount).toBe(1572.5);
  });

  it('RN-04: Bloquea la asignación de personal con verificación pendiente o rechazada', async () => {
    const pendingStaff = await staffRepository.getById('staff-03'); // Eva Núñez · pendiente
    expect(pendingStaff).not.toBeNull();
    expect(pendingStaff?.status).toBe('pendiente');

    await expect(
      bookingRepository.assignStaff('POP-125', 'staff-03')
    ).rejects.toThrow(/verificación aprobada/);
  });

  it('RN-04 & WEB-06: Permite asignar personal aprobado y registra el evento', async () => {
    const verifiedStaff = await staffRepository.getById('staff-01'); // Ana Pérez · aprobada
    expect(verifiedStaff?.status).toBe('aprobada');

    const updated = await bookingRepository.assignStaff('POP-125', 'staff-01');
    expect(updated.assignedStaffId).toBe('staff-01');
    expect(updated.assignedStaffName).toBe('Ana Pérez');

    const hasEvent = updated.events.some((e) => e.note.includes('Ana Pérez'));
    expect(hasEvent).toBe(true);
  });

  it('W04: Permite cancelar una reserva confirmada por falta de personal con motivo', async () => {
    const cancelled = await bookingRepository.cancelNoStaff('POP-125', 'Sin personal disponible');
    expect(cancelled.status).toBe('cancelada');
    expect(cancelled.assignedStaffId).toBeNull();
  });

  it('W06: El catálogo solo incluye categorías oficiales (express, profunda, mudanza)', async () => {
    const services = await catalogRepository.list();
    const categories = services.map((s) => s.category);
    expect(categories.every((c) => ['express', 'profunda', 'mudanza'].includes(c))).toBe(true);
    expect(services.some((s) => s.name.toLowerCase().includes('oficina'))).toBe(false);
  });

  it('W08: El resumen financiero entrega subtotal, ITBIS, total, comisión y neto desde los datos', async () => {
    const summary = await financeRepository.getSummary();
    expect(summary.subtotalIncome).toBe(5200);
    expect(summary.itbisTotal).toBe(936);
    expect(summary.grossIncome).toBe(6136);
    expect(summary.commission).toBe(780);
    expect(summary.netIncome).toBe(4420);
  });

  it('Tickets empresa: crea tickets en estado abierto con prioridad asignada por servidor y permite responder', async () => {
    const created = await companyTicketRepository.create({
      tipo: 'problema_servicio',
      descripcion: 'Consulta de acceso al edificio',
      idReserva: 'POP-125',
    });
    expect(created.status).toBe('abierto');
    expect(['alta', 'media', 'baja']).toContain(created.priority);

    const replied = await companyTicketRepository.reply(created.id, 'Seguimiento desde empresa');
    expect(replied.messages.length).toBeGreaterThan(1);
    expect(['abierto', 'en_proceso', 'respondido', 'resuelto']).toContain(replied.status);
  });
});
