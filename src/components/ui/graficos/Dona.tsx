import React from 'react';

interface Segmento {
  etiqueta: string;
  valor: number;
  color: string;
}

interface DonaProps {
  segmentos: Segmento[];
}

export const Dona: React.FC<DonaProps> = ({ segmentos }) => {
  const tot = segmentos.reduce((a, s) => a + s.valor, 0) || 1;
  const r = 52;
  const c = 2 * Math.PI * r;

  // Calcular porcentajes para la leyenda
  const porcentajes = segmentos.map((s) => Math.round((s.valor / tot) * 100));

  let acc = 0;
  const arcs = segmentos.map((s) => {
    const len = (s.valor / tot) * c;
    const desplazamiento = -acc;
    acc += len;
    return (
      <circle
        key={s.etiqueta}
        r={r}
        cx="70"
        cy="70"
        fill="none"
        stroke={s.color}
        strokeWidth="18"
        strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
        strokeDashoffset={desplazamiento}
        transform="rotate(-90 70 70)"
      >
        <title>{`${s.etiqueta}: ${s.valor}`}</title>
      </circle>
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
      <svg viewBox="0 0 140 140" width="160" height="160" role="img" aria-label="Distribución">
        {arcs}
        <text x="70" y="68" textAnchor="middle" style={{ font: '700 20px Poppins', fill: 'var(--ink)' }}>
          {tot}
        </text>
        <text x="70" y="86" textAnchor="middle" style={{ font: '500 9.5px Poppins', fill: 'var(--muted)' }}>
          en total
        </text>
      </svg>
      <div className="legend" style={{ width: '100%' }}>
        {segmentos.map((s, i) => (
          <div className="li" key={s.etiqueta}>
            <span className="dt" style={{ background: s.color }}></span>
            {s.etiqueta}
            <b>{porcentajes[i]}%</b>
          </div>
        ))}
      </div>
    </div>
  );
};