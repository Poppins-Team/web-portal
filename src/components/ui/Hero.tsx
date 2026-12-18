import React from 'react';

interface HeroProps {
  /** Texto (iniciales) o un ícono: el de las reservas es `calendar-days`. */
  avatar: React.ReactNode;
  colorAvatar?: string;
  titulo: string;
  meta: React.ReactNode[];
  acciones?: React.ReactNode;
  pastilla?: React.ReactNode;
  estadisticas: Array<[string, React.ReactNode]>;
}

export const Hero: React.FC<HeroProps> = ({
  avatar,
  colorAvatar,
  titulo,
  meta,
  acciones,
  pastilla,
  estadisticas,
}) => {
  return (
    <section className="hero">
      <div className="hero-top">
        <div
          className="hav"
          style={colorAvatar ? { background: colorAvatar, borderColor: 'transparent' } : undefined}
        >
          {avatar}
        </div>
        <div style={{ minWidth: 0 }}>
          <h2>{titulo}</h2>
          <div className="meta">
            {meta.map((m, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="sep" />}
                <span>{m}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="ha">{acciones}{pastilla}</div>
      </div>
      <div className="stats">
        {estadisticas.map(([l, v]) => (
          <div className="stat" key={l}>
            <div className="l">{l}</div>
            <div className="v">{v}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

interface PastillaHeroProps {
  tono: 'ok' | 'warn' | 'bad' | 'info' | 'neu' | 'tang' | 'wine';
  icono?: React.ReactNode;
  children: React.ReactNode;
}

export const PastillaHero: React.FC<PastillaHeroProps> = ({ tono, icono, children }) => {
  return (
    <span className={`hpill ${tono}`}>
      {icono}
      {children}
    </span>
  );
};