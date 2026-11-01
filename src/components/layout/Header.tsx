import React from 'react';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { Menu, ShieldAlert, Sparkles } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Header: React.FC = () => {
  const { sidebarCollapsed, setMobileMenuOpen, mobileMenuOpen, resetDemoScenario } = useUIStore();
  const { user } = useAuthStore();

  return (
    <header
      className={cn(
        'sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#EBDCDC] transition-all duration-300',
        sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
      )}
    >
      {/* Browser Bar Style Header */}
      <div className="h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger & simulated browser address bar pill */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Abrir menú móvil"
            className="lg:hidden p-2 text-[#4F000B] hover:bg-[#F7F2F2] rounded-xl transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Simulated Browser Address Pill */}
          <div className="hidden sm:flex items-center gap-2 bg-[#F7F2F2] px-3.5 py-1.5 rounded-full border border-[#EBDCDC] text-xs max-w-md">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <span className="text-gray-400 mx-1">|</span>
            <span className="font-mono text-gray-700 tracking-tight select-all">
              poppins.do/empresas
            </span>
            <span className="text-[10px] font-bold text-[#CE4257] bg-white px-2 py-0.5 rounded-full border border-[#CE4257]/30 uppercase tracking-wider">
              FRONTEND DEMO
            </span>
          </div>
        </div>

        {/* Right: Company selector / badge & Scenario reset */}
        <div className="flex items-center gap-3">
          <button
            onClick={resetDemoScenario}
            title="Reiniciar datos al seed original"
            className="hidden md:flex items-center gap-1.5 text-xs text-[#720026] hover:bg-[#F7F2F2] px-2.5 py-1.5 rounded-xl border border-[#EBDCDC] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF7F51]" />
            <span className="font-medium">Reset Demo</span>
          </button>

          <div className="flex items-center gap-2 text-right">
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-[#4F000B]">
                {user?.name || 'Hogar Claro (demo)'}
              </div>
              <div className="text-[10px] text-gray-500 flex items-center justify-end gap-1">
                <span>Empresa verificada</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
            </div>

            <div className="w-9 h-9 rounded-xl bg-[#720026] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              HC
            </div>
          </div>
        </div>
      </div>

      {/* Demo Notice Banner */}
      <div className="bg-[#4F000B]/5 border-t border-[#EBDCDC]/50 px-4 py-1 text-[11px] text-center text-[#720026] flex items-center justify-center gap-1.5 font-medium">
        <ShieldAlert className="w-3.5 h-3.5 text-[#FF7F51]" />
        <span>
          Modo Demostración Frontend · Regla central: Reservas recibidas ya disponen de pago aprobado.
        </span>
      </div>
    </header>
  );
};
