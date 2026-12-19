import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';

interface PestanaItem {
  clave: string;
  etiqueta: string;
  icono: React.ReactNode;
  contador?: number | null;
}

export const Pestanas: React.FC<{
  items: PestanaItem[];
  activa: string;
  /** Al cambiar de pestaña conserva los demás parámetros de la URL (p. ej. el rango de fechas de Reportes). */
  conservar?: boolean;
}> = ({ items, activa, conservar }) => {
  const [actuales] = useSearchParams();
  const hacia = (clave: string): string => {
    const p = new URLSearchParams(conservar ? actuales : undefined);
    p.set('tab', clave);
    return `?${p.toString()}`;
  };
  return (
    <nav className="tabs" role="tablist">
      {items.map((item) => (
        <Link
          key={item.clave}
          className={`tab ${item.clave === activa ? 'on' : ''}`}
          role="tab"
          aria-selected={item.clave === activa}
          to={{ search: hacia(item.clave) }}
          replace
        >
          {item.icono}
          {item.etiqueta}
          {typeof item.contador === 'number' && <span className="ct">{item.contador}</span>}
        </Link>
      ))}
    </nav>
  );
};
