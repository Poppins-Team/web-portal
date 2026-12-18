import React from 'react';
import { cn } from '@/utils/cn';
import type { TonoInsignia } from './estadosInsignia';

interface BadgeProps {
  tono: TonoInsignia;
  sinPunto?: boolean;
  className?: string;
  /** Texto que aparece al pasar el puntero (p. ej. el motivo de «Revisar»). */
  title?: string;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ tono, sinPunto, className, title, children }) => (
  <span className={cn('badge', `b-${tono}`, sinPunto && 'nodot', className)} title={title}>{children}</span>
);
