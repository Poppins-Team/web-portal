import React from 'react';
import { Link } from 'react-router-dom';

interface PestanaItem {
  clave: string;
  etiqueta: string;
  icono: React.ReactNode;
  contador?: number | null;
}

export const Pestanas: React.FC<{ items: PestanaItem[]; activa: string }> = ({
  items,
  activa,
}) => {
  return (
    <nav className="tabs" role="tablist">
      {items.map((item) => (
        <Link
          key={item.clave}
          className={`tab ${item.clave === activa ? 'on' : ''}`}
          role="tab"
          aria-selected={item.clave === activa}
          to={{ search: `?tab=${item.clave}` }}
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
