import React from 'react';
import { Star } from 'lucide-react';

interface EstrellasProps {
  valor: number;
}

export const Estrellas: React.FC<EstrellasProps> = ({ valor }) => {
  return (
    <span className="stars" aria-label={`${valor} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={i > Math.round(valor) ? 'e' : ''} />
      ))}
    </span>
  );
};