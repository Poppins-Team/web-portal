import { apiClient, construirRuta, RUTAS } from '@/lib/api';
import type { Respuesta } from '@/lib/api/tipos';
import type { Sector } from '@/types';

/**
 * Lista pública de sectores (`GET /catalogo/sectores`, DEC-08): solo los activos, por nombre. La búsqueda y la
 * provincia las aplica el servidor. Es pública: también la usa el registro, sin sesión.
 */
export const sectorRepository = {
  async buscar(filtros: { q?: string; provincia?: string } = {}): Promise<Sector[]> {
    const query: Record<string, string> = {};
    if (filtros.q?.trim()) query.q = filtros.q.trim();
    if (filtros.provincia?.trim()) query.provincia = filtros.provincia.trim();
    const res = await apiClient.get<Respuesta<'/catalogo/sectores', 'get'>>(construirRuta(RUTAS.catalogoSectores), {
      query,
      skipAuth: true,
    });
    return res.elementos.map((s) => ({ id: s.idSector, name: s.nombre, province: s.provincia }));
  },
};
