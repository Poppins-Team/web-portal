import React from 'react';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { Menu } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Header: React.FC = () => {
  const { sidebarCollapsed, setMobileMenuOpen, mobileMenuOpen } = useUIStore();
  const { user } = useAuthStore();

  const companyName = user?.empresa?.nombreComercial || user?.name || 'Empresa';
  const initials = companyName.slice(0, 2).toUpperCase();

  return (
    <header
      className={cn(
        'sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#EBDCDC] transition-all duration-300',
        sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
      )}
    >
      <div className="h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Abrir menú móvil"
            className="lg:hidden p-2 text-[#4F000B] hover:bg-[#F7F2F2] rounded-xl transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-right">
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-[#4F000B]">{companyName}</div>
              <div className="text-[10px] text-gray-500 flex items-center justify-end gap-1">
                <span>Portal de empresas</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
            </div>

            <div className="w-9 h-9 rounded-xl bg-[#720026] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              {initials}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
