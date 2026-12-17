import React from 'react';
import { Link } from 'react-router-dom';

interface FilaAlerta {
  texto: string;
  cantidad: React.ReactNode;
  tono: 'bad' | 'warn' | 'tang' | 'info' | 'wine' | 'ok';
  ruta: string;
  icono: React.ReactNode;
}

export const FilasAlerta: React.FC<{ filas: FilaAlerta[] }> = ({ filas }) => {
  return (
    <div className="alist">
      {filas.map((fila, index) => (
        <Link key={index} className={`arowi ${fila.tono}`} to={fila.ruta}>
          {fila.icono}
          <span>{fila.texto}</span>
          <span className="n">{fila.cantidad}</span>
        </Link>
      ))}
    </div>
  );
};