import React from 'react';
import { cn } from '@/utils/cn';
import { CircleAlert } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  helperText?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, helperText, id, ...props }, ref) => {
    const generatedId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="field">
        {label && <label htmlFor={generatedId}>{label}</label>}
        <select
          id={generatedId}
          ref={ref}
          className={cn('inp', error && 'err', className)}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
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

Select.displayName = 'Select';