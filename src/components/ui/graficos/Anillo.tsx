import React from 'react';

interface AnilloProps {
  porcentaje?: number | null;
  titulo: string;
  subtitulo: string;
}

export const Anillo: React.FC<AnilloProps> = ({ porcentaje, titulo, subtitulo }) => {
  return (
    <div className="ind">
      <div
        className="ring"
        style={{ '--p': porcentaje ?? 0 } as React.CSSProperties}
      >
        <span>{porcentaje == null ? '—' : porcentaje + '%'}</span>
      </div>
      <div>
        <div className="t">{titulo}</div>
        <div className="s">{subtitulo}</div>
      </div>
    </div>
  );
};