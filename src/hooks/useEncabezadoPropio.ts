import { useEffect } from 'react';
import { useUIStore } from '@/store/uiStore';

/**
 * Para las pantallas que no usan `PageHead` pero tampoco llevan el título transitorio del portal (la ficha con su
 * `Hero`, el formulario con su `.ehead`): mientras estén montadas, el portal no pinta su título genérico encima.
 */
export function useEncabezadoPropio(): void {
  useEffect(() => {
    useUIStore.getState().setPaginaConEncabezado(true);
    return () => useUIStore.getState().setPaginaConEncabezado(false);
  }, []);
}
