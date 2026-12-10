import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRefresco } from '@/hooks/useRefresco';
import { useAvisosStore } from './avisosStore';

/**
 * Campana del encabezado (X3, WEB-015): muestra el contador real `sinLeer` de `GET /notificaciones`,
 * se actualiza cada 60 s y al volver a la pestaña, y lleva a la bandeja.
 */
export const Campana: React.FC<{ bandeja: string }> = ({ bandeja }) => {
  const navigate = useNavigate();
  const { sinLeer, error, refrescar } = useAvisosStore();

  useEffect(() => {
    void refrescar();
  }, [refrescar]);
  useRefresco(() => void refrescar());

  const etiqueta = error
    ? 'Avisos (no se pudo leer el contador)'
    : sinLeer
      ? `Avisos: ${sinLeer} sin leer`
      : 'Avisos: ninguno sin leer';

  return (
    <button
      type="button"
      className="iconbtn"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={() => navigate(bandeja)}
    >
      <span aria-hidden="true">🔔</span>
      {!error && sinLeer ? (
        <span className="cnt" data-testid="contador-avisos">
          {sinLeer > 99 ? '99+' : sinLeer}
        </span>
      ) : null}
    </button>
  );
};
