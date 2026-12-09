import { describe, it, expect, afterEach } from 'vitest';
import { puedeEntrar } from '@/features/admin/capacidades';
import { mapYoToAdminUser } from '@/features/admin/store';
import { yoAdmin } from './sesiones';
import { adminBookingRepo } from '@/features/admin/services';
import { bookingRepository, financeRepository } from '@/repositories';
import { centavosToRD, formatCentavosRD, rdToCentavos } from '@/lib/api';
import { formatCurrencyRD } from '@/utils/format';
import { instalarApiFalsa } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

const ID = uuid(1);
let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => api?.restaurar());

describe('PW-16 · El acceso a rutas sale de las capacidades de GET /yo (X1, DEC-09)', () => {
  it('soporte, operaciones, finanzas y superadmin', () => {
    const nivel = (n: Parameters<typeof yoAdmin>[0]) => mapYoToAdminUser(yoAdmin(n) as never);
    expect(puedeEntrar(nivel('soporte'), '/admin/soporte')).toBe(true);
    expect(puedeEntrar(nivel('soporte'), '/admin/empresas')).toBe(true);
    expect(puedeEntrar(nivel('soporte'), '/admin/verificaciones')).toBe(false);
    expect(puedeEntrar(nivel('operaciones'), '/admin/empresas')).toBe(true);
    expect(puedeEntrar(nivel('operaciones'), '/admin/auditoria')).toBe(false);
    expect(puedeEntrar(nivel('finanzas'), '/admin/pagos')).toBe(true);
    expect(puedeEntrar(nivel('finanzas'), '/admin/auditoria')).toBe(false);
    expect(puedeEntrar(nivel('superadmin'), '/admin/configuracion')).toBe(true);
  });
});

describe('Dinero: la API manda centavos y el portal solo convierte para mostrar', () => {
  it('centavosToRD / rdToCentavos son conversiones; formatCentavosRD y formatCurrencyRD muestran "—" si falta el valor', () => {
    expect(centavosToRD(185000)).toBe(1850);
    expect(rdToCentavos(1850.5)).toBe(185050);
    expect(formatCurrencyRD(null)).toBe('—');
    expect(formatCurrencyRD(1850)).toBe('RD$ 1,850');
    expect(formatCentavosRD(null)).toBe('—');
  });

  it('una reserva en la lista conserva el total que manda la API (sin recalcular)', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': ejemploPagina('GET', '/empresa/reservas', { totalCentavos: 218300 }),
    });
    const lista = await bookingRepository.list();
    expect(lista.items[0].totalAmount).toBe(2183);
  });

  it('los pagos muestran comisión y neto tal como los calcula la API', async () => {
    api = instalarApiFalsa({
      'GET /empresa/pagos': ejemploPagina('GET', '/empresa/pagos', {
        montoCobradoCentavos: 218300,
        comisionCentavos: 27750,
        netoCentavos: 157250,
      }),
    });
    const { items } = await financeRepository.listPayments();
    expect(items[0].commission).toBe(277.5);
    expect(items[0].net).toBe(1572.5);
  });
});

describe('Cancelar por intervención usa Idempotency-Key y muestra el reembolso del servidor', () => {
  it('POST /admin/reservas/{id}/cancelar', async () => {
    api = instalarApiFalsa({
      [`POST /admin/reservas/${ID}/cancelar`]: ejemplo('POST', '/admin/reservas/{id}/cancelar', { reembolsoCentavos: 50000 }),
    });
    const res = await adminBookingRepo.cancelByIntervention(ID, 'Fuerza mayor');
    expect(res.refundRD).toBe(500);
    expect(api.ultima().cabeceras['Idempotency-Key']).toBeTruthy();
  });
});
