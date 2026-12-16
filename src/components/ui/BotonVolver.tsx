import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface BotonVolverProps {
  ruta: string;
  texto?: string;
}

export const BotonVolver: React.FC<BotonVolverProps> = ({ ruta, texto = 'Volver' }) => {
  return (
    <Link className="btn sm back" to={ruta}>
      <ArrowLeft className="i14" />
      {texto}
    </Link>
  );
};