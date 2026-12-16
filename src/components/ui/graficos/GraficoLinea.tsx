import React from 'react';

interface DatosLinea {
  etiqueta: string;
  valor: number;
}

interface GraficoLineaProps {
  datos: DatosLinea[];
  alto?: number;
  formato?: (v: number) => string;
  max?: number;
}

export const GraficoLinea: React.FC<GraficoLineaProps> = ({
  datos,
  alto = 190,
  formato = (v) => String(v),
  max: propMax,
}) => {
  const W = 640;
  const pad = 34;
  const maxVal = propMax ?? Math.max(1, ...datos.map((d) => d.valor));
  const max = maxVal;
  const step = (W - pad - 20) / Math.max(1, datos.length - 1);

  // Calcular puntos
  const pts = datos.map((d, i) => [
    pad + 10 + i * step,
    10 + (alto - 20) * (1 - d.valor / max),
  ]);

  // Construir path
  const path = pts
    .map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1))
    .join(' ');

  // Generar ID único para el gradiente
  const gradientId = React.useId().replace(/:/g, '');

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${alto + 24}`}
      role="img"
      aria-label="Gráfico de línea"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FF7F51" stopOpacity=".22" />
          <stop offset="1" stopColor="#FF7F51" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid y ejes Y */}
      {[0, 0.5, 1].map((t) => {
        const y = 10 + (alto - 20) * (1 - t);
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
            <text x={pad - 6} y={y + 3} textAnchor="end">
              {formato(max * t)}
            </text>
          </g>
        );
      })}

      {/* Path con gradiente */}
      <path d={`${path} L ${pts[pts.length - 1][0]} ${alto - 10} L ${pts[0][0]} ${alto - 10} Z`} fill={`url(#${gradientId})`} />
      <path d={path} fill="none" stroke="#FF7F51" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Puntos */}
      {pts.map((p, i) => (
        <g key={datos[i].etiqueta}>
          <title>{`${datos[i].etiqueta}: ${formato(datos[i].valor)}`}</title>
          <circle cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke="#FF7F51" strokeWidth="2" />
          <text x={p[0]} y={alto + 14} textAnchor="middle">
            {datos[i].etiqueta}
          </text>
        </g>
      ))}
    </svg>
  );
};