import { describe, it, expect, beforeEach } from 'vitest';
import {
  bookingRepository,
  staffRepository,
  catalogRepository,
  financeRepository,
  LocalStorageAdapter,
} from '@/repositories';

describe('Poppins Enterprise Portal - Repositorios y Reglas de Negocio', () => {
  beforeEach(() => {
    LocalStorageAdapter.resetAll();
  });

  it('RN-01 & RN-05: Las reservas confirmadas ya cuentan con pago aprobado por la plataforma', async () => {
    const booking = await bookingRepository.getById('POP-125');
    expect(booking).not.toBeNull();
    expect(booking?.status).toBe('CONFIRMADA');
    expect(booking?.paymentApproved).toBe(true);
  });

  it('RN-04: Bloquea la asignación de personal no verificado (PENDIENTE / SUSPENDIDO)', async () => {
    const pendingStaff = await staffRepository.getById('staff-03'); // Eva Núñez · PENDIENTE
    expect(pendingStaff).not.toBeNull();
    expect(pendingStaff?.status).toBe('PENDIENTE');

    await expect(
      bookingRepository.assignStaff('POP-125', 'staff-03')
    ).rejects.toThrow(/Solo personal VERIFICADO/);
  });

  it('RN-04 & WEB-06: Permite asignar personal verificado y registra el evento de auditoría', async () => {
    const verifiedStaff = await staffRepository.getById('staff-01'); // Ana Pérez · VERIFICADO
    expect(verifiedStaff?.status).toBe('VERIFICADO');

    const updated = await bookingRepository.assignStaff('POP-125', 'staff-01');
    expect(updated.assignedStaffId).toBe('staff-01');
    expect(updated.assignedStaffName).toBe('Ana Pérez');

    // Verifica que se haya registrado el evento de auditoría
    const hasEvent = updated.events.some((e) => e.note.includes('Ana Pérez'));
    expect(hasEvent).toBe(true);
  });

  it('RN-07: Un cambio de precio en el catálogo afecta servicios futuros pero no reservas existentes', async () => {
    const initialBooking = await bookingRepository.getById('POP-125');
    const initialBookingPrice = initialBooking?.totalAmount;

    // Actualizamos precio del servicio en catálogo
    await catalogRepository.update('srv-01', { price: 2500 });

    const updatedService = await catalogRepository.getById('srv-01');
    expect(updatedService?.price).toBe(2500);

    // La reserva histórica debe mantener su precio congelado
    const checkBooking = await bookingRepository.getById('POP-125');
    expect(checkBooking?.totalAmount).toBe(initialBookingPrice);
  });

  it('WEB-09: El cálculo financiero bruto, comisión (15%) y neto cuadra con exactitud', async () => {
    const summary = await financeRepository.getSummary();
    expect(summary.grossIncome).toBe(54200);
    expect(summary.commission).toBe(8130);
    expect(summary.netIncome).toBe(46070);
    expect(summary.grossIncome - summary.commission).toBe(summary.netIncome);
  });

  it('WEB-11: Restablecimiento de escenario devuelve todos los datos a sus semillas iniciales', async () => {
    // Modificamos datos
    await catalogRepository.update('srv-01', { price: 9999 });
    const modified = await catalogRepository.getById('srv-01');
    expect(modified?.price).toBe(9999);

    // Ejecutamos reset
    LocalStorageAdapter.resetAll();

    const restored = await catalogRepository.getById('srv-01');
    expect(restored?.price).toBe(1850);
  });
});
