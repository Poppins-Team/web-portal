import React from 'react';
import { cn } from '@/utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'wine' | 'dangerSolid';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  /** Ícono después del texto (p. ej. la flecha del botón «fantasma»). */
  iconAfter?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, icon, iconAfter, children, disabled, ...props }, ref) => {
    const variantes = {
      primary: 'btn pri',
      wine: 'btn wine',
      secondary: 'btn',
      outline: 'btn',
      ghost: 'btn ghost',
      danger: 'btn dg',
      dangerSolid: 'btn dgsolid',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(variantes[variant], size === 'sm' && 'sm', className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="i14 animate-spin" />
        ) : (
          icon && <span className="i14">{icon}</span>
        )}
        <span>{children}</span>
        {iconAfter && <span className="i14">{iconAfter}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';