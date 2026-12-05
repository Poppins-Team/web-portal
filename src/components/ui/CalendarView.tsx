import React, { useState } from 'react';
import { ScheduleSlot } from '@/types';
import { cn } from '@/utils/cn';
import { Clock, Users, ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarViewProps {
  slots: ScheduleSlot[];
  onSelectSlot?: (slot: ScheduleSlot) => void;
  className?: string;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  slots,
  onSelectSlot,
  className,
}) => {
  const [viewMode, setViewMode] = useState<'dia' | 'semana' | 'mes'>('semana');

  const days: Array<'LUN' | 'MAR' | 'MIÉ' | 'JUE' | 'VIE'> = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE'];

  return (
    <div className={cn('bg-white rounded-2xl border border-[#EBDCDC] shadow-sm p-6', className)}>
      {/* Header controls: Tabs Día / Semana / Mes */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#EBDCDC]">
        <div className="inline-flex rounded-xl p-1 bg-[#F7F2F2] border border-[#EBDCDC]">
          {(['dia', 'semana', 'mes'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={cn(
                'px-4 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all select-none',
                viewMode === mode
                  ? 'bg-white text-[#720026] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              {mode === 'dia' ? 'Día' : mode === 'semana' ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
          <span>Semana del 9 al 15 de Noviembre, 2026</span>
          <div className="flex items-center gap-1">
            <button
              aria-label="Semana previa"
              className="p-1 rounded-md border border-[#EBDCDC] hover:bg-gray-50 text-gray-600"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              aria-label="Semana siguiente"
              className="p-1 rounded-md border border-[#EBDCDC] hover:bg-gray-50 text-gray-600"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Week Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 pt-5">
        {days.map((day) => {
          const daySlots = slots.filter((s) => s.dayOfWeek === day);

          return (
            <div
              key={day}
              className="rounded-2xl border border-[#EBDCDC] bg-[#FDFBFA] p-3.5 min-h-[280px] flex flex-col"
            >
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#EBDCDC]/60">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4F000B]">
                  {day}
                </span>
                <span className="text-[10px] text-gray-400 font-medium">
                  {daySlots.length} {daySlots.length === 1 ? 'servicio' : 'servicios'}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {daySlots.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center p-3">
                    <span className="text-[11px] text-gray-400 italic">
                      Disponible
                    </span>
                  </div>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      onClick={() => onSelectSlot && onSelectSlot(slot)}
                      className={cn(
                        'p-2.5 rounded-xl border bg-white shadow-xs text-left transition-all',
                        onSelectSlot && 'cursor-pointer hover:border-[#CE4257] hover:shadow-sm active:scale-[0.98]',
                        'border-[#EBDCDC]'
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#720026] mb-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#FF7F51]" />
                          {slot.time}
                        </span>
                        <span className="text-[10px] bg-[#F7F2F2] px-1.5 py-0.2 rounded text-gray-600">
                          {slot.bookingId}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-gray-900 mb-1">
                        {slot.serviceName}
                      </div>
                      <div className="text-[10px] text-gray-500 flex items-center gap-1">
                        <Users className="w-3 h-3 text-gray-400" />
                        {slot.team}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
