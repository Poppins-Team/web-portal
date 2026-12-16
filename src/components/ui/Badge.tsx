import React from 'react';
import { cn } from '@/utils/cn';
import type { TonoInsignia } from './estadosInsignia';

interface BadgeProps {
  tono: TonoInsignia;
  sinPunto?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ tono, sinPunto, className, children }) => (
  <span className={cn('badge', `b-${tono}`, sinPunto && 'nodot', className)}>{children}</span>
);
