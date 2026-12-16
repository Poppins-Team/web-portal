import React from 'react';
import { cn } from '@/utils/cn';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div className={cn('empty', className)}>
      {icon ?? <SearchX />}
      <b>{title}</b>
      {description}
      {action && <div>{action}</div>}
    </div>
  );
};