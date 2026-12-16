import React from 'react';
import { cn } from '@/utils/cn';
import { CircleAlert, RefreshCw } from 'lucide-react';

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
    <div className={cn('empty', className)} role="alert">
      <CircleAlert />
      <b>{title}</b>
      {message}
      {onRetry && (
        <div>
          <button type="button" className="btn sm" onClick={onRetry}>
            <RefreshCw className="i14" />
            Reintentar
          </button>
        </div>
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
    <div className={cn('ferr', className)} role="alert">
      <CircleAlert className="i14" />
      <span>{message}</span>
    </div>
  );
};