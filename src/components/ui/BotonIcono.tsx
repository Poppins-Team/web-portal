import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface BotonIconoProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  etiqueta: string;
}

/** Botón cuadrado solo con ícono (`.ibtn`); la etiqueta es su nombre accesible. */
export const BotonIcono: React.FC<BotonIconoProps> = ({ etiqueta, className, children, ...resto }) => (
  <button type="button" className={cn('ibtn', className)} aria-label={etiqueta} {...resto}>
    {children}
  </button>
);

/** Botón «Quitar» (`.xbtn`): ícono X y texto. */
export const BotonQuitar: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, ...resto }) => (
  <button type="button" className="xbtn" {...resto}>
    <X />
    {children ?? 'Quitar'}
  </button>
);
