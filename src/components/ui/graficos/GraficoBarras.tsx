import React from 'react';
import { escalaRedonda } from '@/utils/formato';

interface DatosBarras {
  etiqueta: string;
  valor: number;
}

interface GraficoBarrasProps {
  datos: DatosBarras[];
  alto?: number;
  formato?: (v: number) => string;
  color?: string;
  resaltar?: number;
}

export const GraficoBarras: React.FC<GraficoBarrasProps> = ({
  datos,
  alto = 200,
  formato = (v) => String(v),
  color = '#720026',
  resaltar,
}) => {
  const W = 640;
  const mx = Math.max(1, ...datos.map((d) => d.valor));
  const todosEnteros = datos.every((d) => Number.isInteger(d.valor));
  const step = escalaRedonda(mx, todosEnteros);
  const max = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);

  // Calcular padding basado en el ancho de los labels y títulos
  // Considerar también el ancho del label más largo
  const maxLabelWidth = Math.max(...ticks.map((t) => String(formato(t)).length));
  const pad = Math.max(34, maxLabelWidth * 6.4 + 16);

  const bw = (W - pad - 10) / datos.length;

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${alto + 28}`}
      role="img"
      aria-label="Gráfico de barras"
    >
      {/* Grid y ejes Y */}
      {ticks.map((t) => {
        const y = 8 + (alto - 8) * (1 - t / max);
        return (
          <g key={t}>
            <line
              x1={pad}
              x2={W}
              y1={y}
              y2={y}
              stroke="#F3EAE4"
              strokeDasharray="3 4"
            />
            <text x={pad - 8} y={y + 3.5} textAnchor="end">
              {formato(t)}
            </text>
          </g>
        );
      })}

      {/* Barras */}
      {datos.map((d, i) => {
        const bh = Math.max(2, (alto - 8) * d.valor / max);
        const x = pad + 8 + i * bw;
        return (
          <g key={d.etiqueta}>
            <title>{`${d.etiqueta}: ${formato(d.valor)}`}</title>
            <rect
              x={x}
              y={8 + (alto - 8) - bh}
              width={bw - 16}
              height={bh}
              rx="6"
              fill={resaltar === i ? '#FF7F51' : color}
            />
            <text x={x + (bw - 16) / 2} y={alto + 18} textAnchor="middle">
              {d.etiqueta}
            </text>
          </g>
        );
      })}
    </svg>
  );
};