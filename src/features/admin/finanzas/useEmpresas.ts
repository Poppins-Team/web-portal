import { useConsulta } from '@/hooks/useConsulta';
import { adminCompanyRepo } from '../services';

/** Páginas de 50 que se recorren como máximo (1000 empresas) para armar la lista de un selector. */
const MAX_PAGINAS = 20;

/** Todas las empresas (`id`, nombre) para un selector: se piden de 50 en 50 hasta completar el `total`. `activa=false` no pide nada. */
export function useEmpresas(activa = true) {
  const consulta = useConsulta(async () => {
    const todas: Array<[string, string]> = [];
    for (let pagina = 1; pagina <= MAX_PAGINAS; pagina += 1) {
      const res = await adminCompanyRepo.list({ pagina, limite: 50 });
      todas.push(...res.items.map((e): [string, string] => [e.id, e.name]));
      if (todas.length >= res.total || res.items.length === 0) break;
    }
    return todas;
  }, activa);
  return { opciones: consulta.dato ?? [], cargando: consulta.cargando, error: consulta.error, recargar: consulta.recargar };
}
