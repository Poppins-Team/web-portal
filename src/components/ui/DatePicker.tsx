import React from 'react';
import { cn } from '@/utils/cn';
import { CircleAlert } from 'lucide-react';

export interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const generatedId = id || (label ? `date-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="field">
        {label && <label htmlFor={generatedId}>{label}</label>}
        <input
          id={generatedId}
          ref={ref}
          type="date"
          className={cn('inp', error && 'err', className)}
          {...props}
        />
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

DatePicker.displayName = 'DatePicker';