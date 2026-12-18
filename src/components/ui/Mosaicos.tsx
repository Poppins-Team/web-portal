import React from 'react';
import { Link } from 'react-router-dom';

type ColorTile = 'wine' | 'ok' | 'warn' | 'bad' | 'info' | 'tang' | 'neu';

interface ItemMosaico {
  icono: React.ReactNode;
  color: ColorTile;
  valor: React.ReactNode;
  etiqueta: string;
  sub?: React.ReactNode;
  tonoSub?: ColorTile;
  ruta?: string;
  /** Mientras llega el dato: el valor y el texto de abajo se muestran como esqueleto. */
  cargando?: boolean;
  /** Si la consulta de este mosaico falla: «—» y «Reintentar», sin afectar a los demás. */
  error?: boolean;
  alReintentar?: () => void;
}

export const Mosaicos: React.FC<{ items: ItemMosaico[] }> = ({ items }) => {
  return (
    <div className="tiles">
      {items.map((item, index) => {
        if (item.cargando) {
          return (
            <div key={index} className="tile" aria-busy="true">
              <div className={`ti c-${item.color}`}>{item.icono}</div>
              <div className="tv">
                <span className="skel" style={{ display: 'block', width: '50%', height: 22 }} />
              </div>
              <div className="tl">{item.etiqueta}</div>
              <span className="skel" style={{ display: 'block', width: '70%', height: 10, marginTop: 8 }} />
            </div>
          );
        }

        if (item.error) {
          return (
            <div key={index} className="tile" role="alert">
              <div className={`ti c-${item.color}`}>{item.icono}</div>
              <div className="tv">—</div>
              <div className="tl">{item.etiqueta}</div>
              <div className="ts t-bad">
                No se pudo consultar.{' '}
                <button type="button" className="btn sm" onClick={item.alReintentar}>
                  Reintentar
                </button>
              </div>
            </div>
          );
        }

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