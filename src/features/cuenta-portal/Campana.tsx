import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useRefresco } from '@/hooks/useRefresco';
import { useAvisosStore } from './avisosStore';

/**
 * Campana del encabezado (X3, WEB-015): muestra el contador real `sinLeer` de `GET /notificaciones`,
 * se actualiza cada 60 s y al volver a la pestaña, y lleva a la bandeja.
 */
export const Campana: React.FC<{ bandeja: string }> = ({ bandeja }) => {
  const { sinLeer, error, refrescar } = useAvisosStore();

  useEffect(() => {
    void refrescar();
  }, [refrescar]);
  useRefresco(() => void refrescar());

  const etiqueta = error
    ? 'Avisos (no se pudo leer el contador)'
    : sinLeer
      ? `Avisos (${sinLeer ?? 0} sin leer)`
      : 'Avisos (0 sin leer)';

  return (
    <Link
      to={bandeja}
      className="ibtn"
      aria-label={etiqueta}
      title={etiqueta}
    >
      <Bell />
      {!error && sinLeer ? <span className="dot" data-testid="contador-avisos" /> : null}
    </Link>
  );
};
