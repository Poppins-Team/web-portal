import React from 'react';
import { cn } from '@/utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'wine';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, icon, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const variants = {
      primary:
        'bg-[#720026] text-white hover:bg-[#59001e] focus-visible:ring-[#720026] shadow-sm hover:shadow',
      wine:
        'bg-[#4F000B] text-white hover:bg-[#380008] focus-visible:ring-[#4F000B] shadow-sm',
      secondary:
        'bg-[#F7F2F2] text-[#4F000B] hover:bg-[#EBDCDC] border border-[#EBDCDC] focus-visible:ring-[#720026]',
      outline:
        'border border-[#720026] text-[#720026] bg-transparent hover:bg-[#720026]/5 focus-visible:ring-[#720026]',
      danger:
        'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600',
      ghost:
        'text-gray-700 hover:bg-gray-100 focus-visible:ring-gray-400',
    };

    const sizes = {
      sm: 'text-xs px-3 py-1.5 gap-1.5 h-8',
      md: 'text-sm px-4 py-2.5 gap-2 h-10',
      lg: 'text-base px-6 py-3 gap-2.5 h-12',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current" />
        ) : (
          icon && <span className="flex-shrink-0">{icon}</span>
        )}
        <span>{children}</span>
      </button>
    );
  }
);

Button.displayName = 'Button';
