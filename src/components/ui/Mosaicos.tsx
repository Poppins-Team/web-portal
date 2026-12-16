import React from 'react';
import { Link } from 'react-router-dom';

type ColorTile = 'wine' | 'ok' | 'warn' | 'bad' | 'info' | 'tang';

interface ItemMosaico {
  icono: React.ReactNode;
  color: ColorTile;
  valor: React.ReactNode;
  etiqueta: string;
  sub?: React.ReactNode;
  tonoSub?: ColorTile;
  ruta?: string;
}

export const Mosaicos: React.FC<{ items: ItemMosaico[] }> = ({ items }) => {
  return (
    <div className="tiles">
      {items.map((item, index) => {
        if (item.ruta) {
          return (
            <Link key={index} to={item.ruta} className="tile">
              <div className={`ti c-${item.color}`}>{item.icono}</div>
              <div className="tv">{item.valor}</div>
              <div className="tl">{item.etiqueta}</div>
              {item.sub && <div className={`ts t-${item.tonoSub ?? item.color}`}>{item.sub}</div>}
            </Link>
          );
        }

        return (
          <div key={index} className="tile">
            <div className={`ti c-${item.color}`}>{item.icono}</div>
            <div className="tv">{item.valor}</div>
            <div className="tl">{item.etiqueta}</div>
            {item.sub && <div className={`ts t-${item.tonoSub ?? item.color}`}>{item.sub}</div>}
          </div>
        );
      })}
    </div>
  );
};

interface ItemConteo {
  valor: React.ReactNode;
  etiqueta: string;
  tono?: ColorTile;
}

export const Conteos: React.FC<{ items: ItemConteo[] }> = ({ items }) => {
  return (
    <div className="minis">
      {items.map((item, index) => (
        <div key={index} className="mini">
          <div className={`v t-${item.tono ?? 'wine'}`}>{item.valor}</div>
          <div className="l">{item.etiqueta}</div>
        </div>
      ))}
    </div>
  );
};