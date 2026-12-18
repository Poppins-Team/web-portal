import React from 'react';

const Barra: React.FC<{ width?: number | string; height?: number | string }> = ({ width = '100%', height = 14 }) => (
  <div className="skel" style={{ width, height }} />
);

/**
 * Esqueleto de «Servicios» de la empresa con la forma de la pantalla (M05-V03): título, cuatro conteos, tres
 * tarjetas de servicio y la tabla de adicionales. Con `sinCabecera` (el backoffice ya trae la suya) se omite el título.
 */
export const EsqueletoServicios: React.FC<{ sinCabecera?: boolean }> = ({ sinCabecera }) => (
  <div className="sk-page" aria-busy="true" aria-label="Cargando">
    {!sinCabecera && <Barra width={220} height={26} />}
    <div className="sk-row" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="sk-card" style={{ height: 70 }} />
      ))}
    </div>
    <div className="sk-row" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))' }}>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="sk-card" style={{ height: 300 }}>
          <Barra width="60%" height={18} />
          <Barra width="40%" height={22} />
          <Barra width="90%" />
          <Barra width="75%" />
          <Barra width="50%" height={26} />
        </div>
      ))}
    </div>
    <div className="sk-card">
      <Barra width="30%" height={16} />
      {Array.from({ length: 4 }).map((_, i) => (
        <Barra key={i} height={20} />
      ))}
    </div>
  </div>
);
