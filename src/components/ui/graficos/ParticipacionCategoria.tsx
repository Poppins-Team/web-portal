import React from 'react';
import { Trophy } from 'lucide-react';

export interface CategoriaCompletada {
  id: string;
  name: string;
  completed: number;
}

/** Colores de la dona, en este orden (`catShare` del prototipo). */
const COLORES_CATEGORIA = ['#720026', '#FF7F51', '#CE4257', '#B08968'];

const RADIO = 54;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/**
 * M02 · «Servicios completados por categoría»: dona con el total en el centro, lista con punto de color, cantidad,
 * porcentaje y barra, y la frase de la categoría líder (solo si hay servicios). Es `catShare` del prototipo.
 */
export const ParticipacionCategoria: React.FC<{ lista: CategoriaCompletada[] }> = ({ lista }) => {
  const total = lista.reduce((a, c) => a + c.completed, 0);
  const conServicios = lista.filter((c) => c.completed).length;
  const lider = [...lista].sort((a, b) => b.completed - a.completed)[0];

  let acumulado = 0;
  const arcos = lista.map((c, i) => {
    if (!c.completed) return null;
    const largo = (c.completed / total) * CIRCUNFERENCIA;
    const desplazamiento = -acumulado;
    acumulado += largo;
    return (
      <circle
        key={c.id}
        r={RADIO}
        cx="75"
        cy="75"
        fill="none"
        stroke={COLORES_CATEGORIA[i % 4]}
        strokeWidth="20"
        strokeDasharray={`${Math.max(0, largo - (conServicios > 1 ? 3 : 0))} ${CIRCUNFERENCIA}`}
        strokeDashoffset={desplazamiento}
        transform="rotate(-90 75 75)"
      >
        <title>{`${c.name}: ${c.completed}`}</title>
      </circle>
    );
  });

  return (
    <div className="cshare">
      <div className="cs-d">
        <svg viewBox="0 0 150 150" role="img" aria-label="Servicios completados por categoría">
          <circle r={RADIO} cx="75" cy="75" fill="none" stroke="#F3EAE4" strokeWidth="20" />
          {arcos}
        </svg>
        <div className="cs-c">
          <b>{total}</b>
          <span>completados</span>
        </div>
      </div>
      <div className="cs-l">
        {lista.map((c, i) => {
          const pct = total ? Math.round((c.completed / total) * 100) : 0;
          const color = COLORES_CATEGORIA[i % 4];
          return (
            <div className="cs-r" key={c.id}>
              <span className="dt" style={{ background: color }}></span>
              <span className="n">{c.name}</span>
              <b>{c.completed}</b>
              <span className="pc">{pct}%</span>
              <div className="bar">
                <span style={{ width: `${pct}%`, background: color }}></span>
              </div>
            </div>
          );
        })}
        {total > 0 && lider && (
          <div className="cs-n">
            <Trophy className="i14" />
            <span>
              <b>{lider.name}</b> concentra {Math.round((lider.completed / total) * 100)}% de los servicios del mes.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
