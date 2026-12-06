import { useEffect, useRef } from 'react';

/**
 * D-5 (ORDEN-ALAN-WEB-3): vuelve a pedir los datos al volver a la pestaña y cada `intervaloMs`
 * (60 s por defecto). `alRefrescar` debe ser silenciosa (sin parpadeo de carga).
 */
export function useRefresco(alRefrescar: () => void, intervaloMs = 60_000, activo = true): void {
  const ultima = useRef(alRefrescar);
  useEffect(() => {
    ultima.current = alRefrescar;
  });

  useEffect(() => {
    if (!activo) return;
    const llamar = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        ultima.current();
      }
    };
    const temporizador = window.setInterval(llamar, intervaloMs);
    document.addEventListener('visibilitychange', llamar);
    return () => {
      window.clearInterval(temporizador);
      document.removeEventListener('visibilitychange', llamar);
    };
  }, [intervaloMs, activo]);
}
