import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * PW-20 (ORDEN-ALAN-WEB-4): en pantallas de 960 px o menos el menú lateral se esconde y se abre con
 * el botón de la barra superior. Se cierra al cambiar de página, con Escape o tocando fuera.
 */
export function useMenuMovil() {
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierto]);

  return { abierto, alternar: () => setAbierto((a) => !a), cerrar: () => setAbierto(false) };
}
