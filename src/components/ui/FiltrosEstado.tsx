import React, { useRef, useEffect, useState } from 'react';
import { cn } from '@/utils/cn';

export interface OpcionEstado {
  valor: string;
  etiqueta: string;
  contador?: number | null;
}

interface FiltrosEstadoProps {
  opciones: OpcionEstado[];
  valor: string;
  onCambiar: (valor: string) => void;
  etiquetaAria?: string;
}

export function FiltrosEstado({
  opciones,
  valor,
  onCambiar,
  etiquetaAria = 'Filtrar por estado',
}: FiltrosEstadoProps): JSX.Element {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [clientWidth, setClientWidth] = useState(0);
  const [scrollWidth, setScrollWidth] = useState(0);

  useEffect(() => {
    const sc = contenedorRef.current;
    if (!sc) return;

    const actualizar = () => {
      setScrollLeft(sc.scrollLeft);
      setClientWidth(sc.clientWidth);
      setScrollWidth(sc.scrollWidth);
    };

    actualizar();

    const handleScroll = () => {
      if (sc) setScrollLeft(sc.scrollLeft);
    };

    const handleResize = () => {
      actualizar();
    };

    sc.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      sc.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [opciones]);

  // Centro el chip activo
  useEffect(() => {
    const sc = contenedorRef.current;
    if (!sc) return;

    const btn = sc.querySelector('button[data-v="' + valor + '"]') as HTMLButtonElement;
    if (!btn) return;

    if (sc.scrollWidth > sc.clientWidth + 2) {
      const to = btn.offsetLeft - (sc.clientWidth - btn.offsetWidth) / 2;
      if (typeof sc.scrollTo === 'function') {
        sc.scrollTo({
          left: Math.max(0, to),
          behavior: sc.scrollLeft > 2 ? 'smooth' : 'auto',
        });
      }
    }
  }, [valor]);

  const sl = scrollLeft > 2;
  const sr = scrollLeft + clientWidth < scrollWidth - 2;

  return (
    <div
      className={cn('fchips', sl && 'sl', sr && 'sr')}
      role="group"
      aria-label={etiquetaAria}
    >
      <div className="fc-in" ref={contenedorRef}>
        {opciones.map((o) => {
          const activo = o.valor === valor;
          return (
            <button
              type="button"
              key={o.valor}
              data-v={o.valor}
              aria-pressed={activo ? 'true' : 'false'}
              className={activo ? 'on' : undefined}
              onClick={() => onCambiar(o.valor)}
            >
              <span className="lb">{o.etiqueta}</span>
              {typeof o.contador === 'number' && (
                <span className="ct">{o.contador}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}