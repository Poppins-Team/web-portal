import { useCallback, useEffect, useRef, useState } from 'react';
import { MAXIMO_EN_PARALELO } from '@/utils/enTandas';

let enVuelo = 0;
const enEspera: (() => void)[] = [];

/** Deja pasar como mucho `MAXIMO_EN_PARALELO` consultas a la vez en toda la aplicación; las demás esperan su turno. */
async function conCupo<T>(tarea: () => Promise<T>): Promise<T> {
  if (enVuelo >= MAXIMO_EN_PARALELO) await new Promise<void>((turno) => enEspera.push(turno));
  else enVuelo += 1;
  try {
    return await tarea();
  } finally {
    const siguiente = enEspera.shift();
    if (siguiente) siguiente();
    else enVuelo -= 1;
  }
}

export interface EstadoConsulta<T> {
  cargando: boolean;
  error: unknown | null;
  dato: T | null;
  /** Vuelve a pedir solo esta consulta (el botón «Reintentar» de su tarjeta o mosaico). */
  recargar: () => void;
}

/**
 * Una consulta independiente con su propio estado de carga y de error: si falla, solo el bloque que la usa
 * muestra el error con «Reintentar»; los demás siguen. Descarta respuestas de pedidos viejos y no escribe
 * estado después de desmontar. `activa=false` no pide nada.
 * `enCola=true` limita las consultas simultáneas (el dashboard del administrador pide hasta once a la vez).
 */
export function useConsulta<T>(consulta: () => Promise<T>, activa = true, enCola = false): EstadoConsulta<T> {
  const [estado, setEstado] = useState<{ cargando: boolean; error: unknown | null; dato: T | null }>({
    cargando: activa,
    error: null,
    dato: null,
  });
  const ultima = useRef(0);
  const consultaRef = useRef(consulta);
  consultaRef.current = consulta;

  const pedir = useCallback(() => {
    const numero = ++ultima.current;
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    const tarea = consultaRef.current;
    (enCola ? conCupo(tarea) : tarea())
      .then((dato) => {
        if (numero === ultima.current) setEstado({ cargando: false, error: null, dato });
      })
      .catch((error: unknown) => {
        if (numero === ultima.current) setEstado({ cargando: false, error: error ?? new Error('Error'), dato: null });
      });
  }, [enCola]);

  useEffect(() => {
    if (!activa) return;
    pedir();
    return () => {
      ultima.current += 1;
    };
  }, [activa, pedir]);

  return { ...estado, recargar: pedir };
}
