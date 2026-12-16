import React from 'react';

const Barra: React.FC<{ width?: number | string; height?: number | string }> = ({ width = '100%', height = 14 }) => (
  <div className="skel" style={{ width, height }} />
);

/** La tarjeta con barra de título y filas de la tabla de carga (M00-V06); también la usa `LoadingSkeleton`. */
export const TarjetaTablaEsqueleto: React.FC<{ filas: number }> = ({ filas }) => (
  <div className="sk-card">
    <Barra width="30%" height={16} />
    {Array.from({ length: filas }).map((_, i) => (
      <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: 16, alignItems: 'center' }}>
        <Barra width="90%" />
        <Barra width="70%" />
        <Barra width="60%" />
        <Barra width="50%" height={18} />
        <Barra width="100%" height={26} />
      </div>
    ))}
  </div>
);

export const EsqueletoPagina: React.FC<{ tipo: 'tabla' | 'perfil' | 'dashboard' }> = ({ tipo }) => {
  if (tipo === 'tabla') {
    return (
      <div className="sk-page" aria-busy="true" aria-label="Cargando">
        <Barra width={220} height={26} />
        <div className="sk-card" style={{ height: 70 }} />
        <TarjetaTablaEsqueleto filas={7} />
      </div>
    );
  }

  if (tipo === 'perfil') {
    return (
      <div className="sk-page" aria-busy="true" aria-label="Cargando">
        <Barra width={220} height={26} />
        <div
          className="sk-card"
          style={{ background: 'linear-gradient(120deg,#5B0716,#2E0007)', border: 0, height: 178 }}
        ></div>
        <div style={{ display: 'flex', gap: 8 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Barra key={i} width={120} height={36} />
          ))}
        </div>
        <div className="sk-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {Array.from({ length: 2 }).map((__, rowIx) => (
            <div key={rowIx} className="sk-card">
              {Array.from({ length: 6 }).map((_, barIdx) => (
                <Barra key={barIdx} width="100%" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // dashboard
  return (
    <div className="sk-page" aria-busy="true" aria-label="Cargando">
      <Barra width={220} height={26} />
      <div className="sk-row" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))' }}>
        {Array.from({ length: 5 }).map((__, i) => (
          <div key={i} className="sk-card">
            <Barra width={34} height={34} />
            <Barra width="60%" height={20} />
            <Barra width="80%" height={10} />
          </div>
        ))}
      </div>
      <div className="sk-row" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <div className="sk-card" style={{ height: 260 }}></div>
        <div className="sk-card" style={{ height: 260 }}></div>
      </div>
    </div>
  );
};