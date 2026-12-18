import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Page } from './types';
import { useRefresco } from '@/hooks/useRefresco';

/**
 * Filtros y página en la URL (`?estado=…&p=2`): al recargar o compartir el enlace se conserva la vista.
 * Cambiar un filtro vuelve a la página 1; abrir o cerrar un detalle (`id`, D-1) no cambia la página.
 */
export function useParamsUrl() {
  const [params, setParams] = useSearchParams();
  const get = (clave: string): string => params.get(clave) ?? '';
  const pagina = Math.max(1, Number(params.get('p')) || 1);
  const set = (cambios: Record<string, string | undefined>) => {
    const siguiente = new URLSearchParams(params);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    if (!('p' in cambios) && !('id' in cambios)) siguiente.delete('p');
    setParams(siguiente, { replace: true });
  };
  return {
    get,
    set,
    pagina,
    setPagina: (p: number) => set({ p: p > 1 ? String(p) : undefined }),
    /** `id` del registro abierto en el panel lateral (D-1). */
    abierto: params.get('id') ?? '',
    abrir: (id: string) => set({ id }),
    cerrar: () => set({ id: undefined }),
  };
}

interface ListaServidor<T, P extends Page<T> = Page<T>> {
  data: P | null;
  loading: boolean;
  error: unknown;
  recargar: () => Promise<void>;
}

/**
 * Lista paginada en el servidor (D-4). `clave` identifica filtros + página: al cambiar, se vuelve a
 * pedir. Con `refrescar` (D-5) se actualiza al volver a la pestaña y cada 60 s sin parpadeo.
 * Con `habilitado = false` no pide nada (pestaña oculta o sin la capacidad que exige la ruta).
 */
export function useListaServidor<T, P extends Page<T> = Page<T>>(
  cargar: () => Promise<P>,
  clave: string,
  refrescar = false,
  habilitado = true
): ListaServidor<T, P> {
  const [data, setData] = useState<P | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;
  const solicitud = useRef(0);

  const ejecutar = useCallback(async (silencioso: boolean) => {
    const id = ++solicitud.current;
    try {
      if (!silencioso) setLoading(true);
      const res = await cargarRef.current();
      if (id !== solicitud.current) return;
      setData(res);
      setError(null);
    } catch (err) {
      if (id !== solicitud.current) return;
      if (!silencioso) setError(err);
    } finally {
      if (id === solicitud.current && !silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (habilitado) void ejecutar(false);
  }, [clave, ejecutar, habilitado]);

  useRefresco(() => void ejecutar(true), 60_000, refrescar && habilitado);

  return { data, loading, error, recargar: () => ejecutar(false) };
}
