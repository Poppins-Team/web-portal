import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/** Lleva a otra ruta sin perder `?tab=` ni los demás filtros del enlace (los enlaces de antes siguen funcionando). */
export const RedirigirConservandoBusqueda: React.FC<{ a: string }> = ({ a }) => {
  const { search } = useLocation();
  return <Navigate to={a + search} replace />;
};
