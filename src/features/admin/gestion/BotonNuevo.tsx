import React from 'react';
import { usePuede, type Capacidad } from '../capacidades';

interface BotonNuevoProps {
  /** Capacidad que pide la ruta de alta; sin ella el botón no aparece. */
  capacidad: Capacidad;
  /** Lo que se crea: "Nuevo sector", "Nuevo administrador"… */
  etiqueta: string;
  onClick: () => void;
}

/** Botón de alta de las listas que permiten crear (D-1). */
export const BotonNuevo: React.FC<BotonNuevoProps> = ({ capacidad, etiqueta, onClick }) => {
  const puede = usePuede();
  if (!puede(capacidad)) return null;
  return (
    <button type="button" className="tbtn pri" onClick={onClick}>
      + {etiqueta}
    </button>
  );
};
