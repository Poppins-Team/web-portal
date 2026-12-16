import React from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, id, style, ...props }, ref) => {
    const generatedId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    const campo = (
      <input
        id={generatedId}
        ref={ref}
        className={cn('inp', error && 'err', className)}
        style={{ ...(leftIcon ? { paddingLeft: 38 } : null), ...(rightIcon ? { paddingRight: 38 } : null), ...style }}
        {...props}
      />
    );

    return (
      <div className="field">
        {label && <label htmlFor={generatedId}>{label}</label>}
        {leftIcon || rightIcon ? (
          <div className="relative flex items-center">
            {leftIcon && (
              <div className="absolute left-3.5 flex items-center pointer-events-none text-gray-400">{leftIcon}</div>
            )}
            {campo}
            {rightIcon && (
              <div className="absolute right-3.5 flex items-center pointer-events-none text-gray-400">{rightIcon}</div>
            )}
          </div>
        ) : (
          campo
        )}
        {error ? (
          <div className="ferr">
            <CircleAlert className="i14" />
            {error}
          </div>
        ) : helperText ? (
          <span className="help">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
