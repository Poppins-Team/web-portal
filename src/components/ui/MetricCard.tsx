import React from 'react';
import { cn } from '@/utils/cn';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  className?: string;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtext,
  icon,
  trend,
  className,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white rounded-2xl p-5 border border-[#EBDCDC] shadow-sm hover:shadow-card transition-all duration-200 text-left',
        onClick && 'cursor-pointer hover:border-[#CE4257]/60 active:scale-[0.99]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          {label}
        </span>
        {icon && <div className="text-[#720026] p-1.5 bg-[#F7F2F2] rounded-xl">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        <div className="text-2xl sm:text-3xl font-bold text-[#1F1617] tracking-tight">
          {value}
        </div>
        {trend && (
          <span
            className={cn(
              'text-[11px] font-semibold px-1.5 py-0.5 rounded-full',
              trend.isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            )}
          >
            {trend.value}
          </span>
        )}
      </div>
      {subtext && <p className="text-[11px] text-gray-400 mt-1">{subtext}</p>}
    </div>
  );
};
