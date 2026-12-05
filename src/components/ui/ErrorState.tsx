import React from 'react';
import { cn } from '@/utils/cn';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Ha ocurrido un error',
  message,
  onRetry,
  className,
}) => {
  return (
    <div
      className={cn(
        'p-6 bg-red-50/70 border border-red-200 rounded-2xl text-center flex flex-col items-center justify-center my-4',
        className
      )}
    >
      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-3">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h4 className="text-sm font-semibold text-red-950 mb-1">{title}</h4>
      <p className="text-xs text-red-700 max-w-md mb-4">{message}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          className="border-red-300 text-red-800 hover:bg-red-100"
        >
          Reintentar
        </Button>
      )}
    </div>
  );
};

export const FormError: React.FC<{ message?: string; className?: string }> = ({
  message,
  className,
}) => {
  if (!message) return null;
  return (
    <div
      className={cn(
        'p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-center gap-2',
        className
      )}
    >
      <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
};
