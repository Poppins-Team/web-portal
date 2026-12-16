import React from 'react';
import { cn } from '@/utils/cn';
import { TarjetaTablaEsqueleto } from './EsqueletoPagina';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular';
}

/** Bloque gris animado (`.skel`); `circular` lo redondea del todo. */
export const Skeleton: React.FC<SkeletonProps> = ({ className, variant = 'rectangular', style, ...props }) => (
  <div
    className={cn('skel', className)}
    style={variant === 'circular' ? { borderRadius: '50%', ...style } : style}
    {...props}
  />
);

/** Esqueleto de una lista dentro de una pantalla: la tarjeta de tabla de M00-V06. */
export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 7 }) => (
  <div aria-busy="true" aria-label="Cargando">
    <TarjetaTablaEsqueleto filas={rows} />
  </div>
);
