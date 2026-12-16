import React from 'react';
import { cn } from '@/utils/cn';

export interface ColumnaTabla<T> {
  clave: string;
  titulo: string;
  num?: boolean;          // th/td con clase "num" (alineado a la derecha)
  sinEtiqueta?: boolean;  // td con clase "nolabel" (en teléfono no muestra la etiqueta)
  envolver?: boolean;     // td con clase "wrap"
  celda: (fila: T) => React.ReactNode;
}

interface TablaProps<T> {
  columnas: ColumnaTabla<T>[];
  filas: T[];
  idFila: (fila: T) => string;
  alAbrir?: (fila: T) => void;   // si existe, la fila es `tr.click` y navega con clic o Enter
  centrar?: boolean;             // agrega "ctr" a .tablewrap
  className?: string;
}

export function Tabla<T>(props: TablaProps<T>): JSX.Element {
  const { columnas, filas, idFila, alAbrir, centrar, className } = props;

  return (
    <div className={cn('tablewrap', centrar ? 'ctr' : undefined, className)}>
      <table className="tbl">
        <thead>
          <tr>
            {columnas.map((col) => (
              <th key={col.clave} className={col.num ? 'num' : undefined}>
                {col.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => {
            const filaId = idFila(fila);
            const esNavegable = !!alAbrir;

            const handleClick = () => {
              if (alAbrir) alAbrir(fila);
            };

            const handleKeyDown = (e: React.KeyboardEvent) => {
              if (alAbrir && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                alAbrir(fila);
              }
            };

            return (
              <tr
                key={filaId}
                className={esNavegable ? 'click' : undefined}
                tabIndex={esNavegable ? 0 : undefined}
                role={esNavegable ? 'link' : undefined}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
              >
                {columnas.map((col) => {
                  const celda = col.celda(fila);
                  return (
                    <td
                      key={col.clave}
                      data-l={col.titulo}
                      className={cn(
                        col.num ? 'num' : undefined,
                        col.sinEtiqueta ? 'nolabel' : undefined,
                        col.envolver ? 'wrap' : undefined
                      )}
                    >
                      <div className="tv">{celda}</div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}