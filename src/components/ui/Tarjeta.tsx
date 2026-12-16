import React from 'react';
import { cn } from '@/utils/cn';

interface TarjetaProps {
  titulo: string;
  descripcion?: string;
  derecha?: React.ReactNode;
  plana?: boolean;
  icono?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const Tarjeta: React.FC<TarjetaProps> = ({
  titulo,
  descripcion,
  derecha,
  plana,
  icono,
  children,
  className,
}) => {
  return (
    <section className={cn('card', className)}>
      <div className="ch">
        {icono && <span className="ico">{icono}</span>}
        <div>
          <h3>{titulo}</h3>
          {descripcion && <div className="d">{descripcion}</div>}
        </div>
        {derecha && <div className="r">{derecha}</div>}
      </div>
      <div className={cn('cb', plana && 'flush')}>{children}</div>
    </section>
  );
};

interface ListaDatosProps {
  filas: Array<[React.ReactNode, React.ReactNode]>;
}

export const ListaDatos: React.FC<ListaDatosProps> = ({ filas }) => {
  return (
    <div className="dl">
      {filas.map(([clave, valor], index) => (
        <React.Fragment key={index}>
          <div className="k">{clave}</div>
          <div className="v">{valor ?? <span className="faint">—</span>}</div>
        </React.Fragment>
      ))}
    </div>
  );
};

export const Mono: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <span className="mono">{children}</span>;
};