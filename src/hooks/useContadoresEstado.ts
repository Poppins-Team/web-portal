import { useState, useEffect, useRef, useCallback } from 'react';

// Caché en memoria a nivel de módulo: `${clave}|${estado}` → total
const cache = new Map<string, number | null>();

type Contadores = Record<string, number | null>;

export function useContadoresEstado(opts: {
  estados: string[];
  clave: string;
  consultar: (estado: string) => Promise<number>;
  habilitado?: boolean;
}): { contadores: Contadores; recargar: () => void } {
  const { estados, clave, consultar, habilitado = true } = opts;

  // `estados` y `consultar` suelen llegar como valores nuevos en cada render: se
  // estabilizan para que el efecto solo se repita cuando cambian de verdad.
  const llaveEstados = estados.join('|');
  const consultarRef = useRef(consultar);
  consultarRef.current = consultar;

  const [contadores, setContadores] = useState<Contadores>({});
  // Cada carga lleva un número; la respuesta de una carga anterior se descarta.
  const cargaActual = useRef(0);

  const cargar = useCallback(async () => {
    const numero = ++cargaActual.current;
    if (!habilitado) return;

    const lista = llaveEstados ? llaveEstados.split('|') : [];
    // Mientras llegan los números nuevos no se muestran los de otra consulta.
    if (lista.some((e) => !cache.has(`${clave}|${e}`))) setContadores({});

    const resultado: Contadores = {};
    await Promise.all(
      lista.map(async (estado) => {
        const llave = `${clave}|${estado}`;
        if (cache.has(llave)) {
          resultado[estado] = cache.get(llave) ?? null;
          return;
        }
        try {
          const total = await consultarRef.current(estado);
          cache.set(llave, total);
          resultado[estado] = total;
        } catch {
          resultado[estado] = null;
        }
      })
    );

    if (numero === cargaActual.current) setContadores(resultado);
  }, [llaveEstados, clave, habilitado]);

  useEffect(() => {
    const carga = cargaActual;
    void cargar();
    return () => {
      carga.current++;
    };
  }, [cargar]);

  const recargar = useCallback(() => {
    for (const estado of llaveEstados.split('|')) cache.delete(`${clave}|${estado}`);
    void cargar();
  }, [clave, llaveEstados, cargar]);

  return { contadores, recargar };
}
