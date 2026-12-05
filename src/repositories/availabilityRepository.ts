import { apiClient, construirRuta, RUTAS } from '@/lib/api';

export const SLOT_CAPACITY = 2;

export const slotKey = (date: string, hour: number) => `${date}|${hour}`;

interface ApiCupo {
  id: string;
  fecha: string;
  horaInicio: string;
  capacidad: number;
  bloqueado?: boolean;
}

/**
 * Disponibilidad y cupos de la empresa (/empresa/cupos).
 */
export class AvailabilityRepository {
  async listBlocked(): Promise<string[]> {
    const res = await apiClient.get<{ elementos?: ApiCupo[] } | ApiCupo[]>(
      construirRuta(RUTAS.empresaCupos)
    );
    const items = Array.isArray(res) ? res : res.elementos ?? [];
    return items
      .filter((c) => c.bloqueado || c.capacidad === 0)
      .map((c) => {
        const hour = Number.parseInt((c.horaInicio || '0').split(':')[0], 10) || 8;
        return slotKey((c.fecha || '').slice(0, 10), hour);
      });
  }

  async toggleBlocked(key: string): Promise<string[]> {
    const [fecha, hourStr] = key.split('|');
    const horaInicio = `${String(Number(hourStr)).padStart(2, '0')}:00`;
    const current = await this.listBlocked();
    const isBlocked = current.includes(key);

    await apiClient.post(construirRuta(RUTAS.empresaCupoCrear), {
      fecha,
      horaInicio,
      capacidad: isBlocked ? SLOT_CAPACITY : 0,
    });

    return isBlocked ? current.filter((k) => k !== key) : [...current, key];
  }
}

export const availabilityRepository = new AvailabilityRepository();
