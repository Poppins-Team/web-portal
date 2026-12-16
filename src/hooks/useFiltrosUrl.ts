import { useSearchParams } from 'react-router-dom';
import { useMemo, useCallback } from 'react';

export function useFiltrosUrl<T extends Record<string, string>>(porDefecto: T): {
  filtros: T;
  fijar: (cambios: Partial<T>) => void;
  limpiar: () => void;
} {
  const [searchParams, setSearchParams] = useSearchParams();

  // Memoizar los filtros para estabilidad de referencia
  const filtros = useMemo(() => {
    const resultado: Record<string, string> = {};
    for (const clave in porDefecto) {
      const valor = searchParams.get(clave);
      resultado[clave] = valor ?? porDefecto[clave];
    }
    return resultado as T;
  }, [searchParams, porDefecto]);

  const fijar = useCallback(
    (cambios: Partial<T>) => {
      const nuevosParams = new URLSearchParams(searchParams);

      // Actualizar valores y eliminar los que coinciden con el defecto
      for (const clave in porDefecto) {
        const nuevoValor = clave in cambios ? (cambios[clave] ?? porDefecto[clave]) : (searchParams.get(clave) ?? porDefecto[clave]);
        if (nuevoValor !== porDefecto[clave]) {
          nuevosParams.set(clave, nuevoValor);
        } else {
          nuevosParams.delete(clave);
        }
      }

      // Si cambiamos un filtro diferente a 'pagina', reiniciamos pagina a su valor por defecto
      const hayCambioFiltros = Object.keys(cambios).some(
        (k) => k !== 'pagina' && cambios[k] !== undefined
      );

      if (hayCambioFiltros) {
        // Eliminar 'pagina' para que use el valor por defecto
        nuevosParams.delete('pagina');
      }

      // Usamos replace para no añadir a historial
      setSearchParams(nuevosParams, { replace: true });
    },
    [searchParams, porDefecto, setSearchParams]
  );

  const limpiar = useCallback(() => {
    const nuevosParams = new URLSearchParams();

    // Guardar parámetros no en porDefecto
    for (const [clave, valor] of searchParams.entries()) {
      if (!(clave in porDefecto)) {
        nuevosParams.set(clave, valor);
      }
    }

    setSearchParams(nuevosParams, { replace: true });
  }, [searchParams, porDefecto, setSearchParams]);

  return { filtros, fijar, limpiar };
}