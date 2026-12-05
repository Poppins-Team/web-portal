import React from 'react';
import { cn } from '@/utils/cn';
import { Calendar as CalendarIcon } from 'lucide-react';

export interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const generatedId = id || (label ? `date-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full text-left space-y-1.5">
        {label && (
          <label htmlFor={generatedId} className="block text-xs font-semibold text-gray-700">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            id={generatedId}
            ref={ref}
            type="date"
            className={cn(
              'w-full px-3.5 py-2.5 pl-10 rounded-xl border bg-white text-sm text-gray-900 transition-colors duration-150',
              'border-[#EBDCDC] hover:border-[#CE4257] focus:border-[#720026] focus:ring-1 focus:ring-[#720026] focus:outline-none',
              error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
              className
            )}
            {...props}
          />
          <div className="absolute left-3.5 pointer-events-none text-gray-400">
            <CalendarIcon className="w-4 h-4" />
          </div>
        </div>
        {error ? (
          <p className="text-xs text-red-600 mt-1 font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-gray-500 mt-1">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
