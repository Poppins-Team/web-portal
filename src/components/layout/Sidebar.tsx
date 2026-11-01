import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import {
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  Layers,
  Users2,
  DollarSign,
  Star,
  Building2,
  ChevronLeft,
  ChevronRight,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/utils/cn';

interface NavItem {
  label: string;
  path: string;
  code: string; // W02-W10
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  {
    label: 'Panel principal',
    path: '/empresa/dashboard',
    code: 'W02',
    icon: <LayoutDashboard className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Reservas',
    path: '/empresa/reservas',
    code: 'W03',
    icon: <CalendarDays className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Agenda',
    path: '/empresa/agenda',
    code: 'W05',
    icon: <CalendarRange className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Servicios',
    path: '/empresa/servicios',
    code: 'W06',
    icon: <Layers className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Personal',
    path: '/empresa/personal',
    code: 'W07',
    icon: <Users2 className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Pagos e ingresos',
    path: '/empresa/ingresos',
    code: 'W08',
    icon: <DollarSign className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Reseñas',
    path: '/empresa/resenas',
    code: 'W09',
    icon: <Star className="w-4 h-4 flex-shrink-0" />,
  },
  {
    label: 'Perfil',
    path: '/empresa/perfil',
    code: 'W10',
    icon: <Building2 className="w-4 h-4 flex-shrink-0" />,
  },
];

export const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar, resetDemoScenario, setMobileMenuOpen } = useUIStore();
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/empresa/login');
  };

  return (
    <aside
      className={cn(
        'bg-[#4F000B] text-white flex flex-col justify-between transition-all duration-300 ease-in-out select-none z-30 shadow-xl',
        sidebarCollapsed ? 'w-20' : 'w-64',
        'min-h-screen fixed top-0 bottom-0 left-0'
      )}
    >
      {/* Top Header / Branding */}
      <div>
        <div
          className={cn(
            'h-20 flex items-center border-b border-white/10 px-4 transition-all',
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <NavLink
            to="/empresa/dashboard"
            className="flex items-center gap-2 overflow-hidden"
            title="Poppins Portal Empresas"
          >
            <PoppinsLogo
              variant="white"
              iconOnly={sidebarCollapsed}
              size={sidebarCollapsed ? 'sm' : 'md'}
            />
          </NavLink>

          <button
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className="hidden lg:flex p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              title={sidebarCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150',
                  isActive
                    ? 'bg-[#720026] text-white shadow-md font-semibold ring-1 ring-white/10'
                    : 'text-white/80 hover:bg-white/10 hover:text-white',
                  sidebarCollapsed && 'justify-center px-0'
                )
              }
            >
              <div className="flex-shrink-0">{item.icon}</div>
              {!sidebarCollapsed && (
                <div className="flex items-center justify-between w-full">
                  <span>{item.label}</span>
                  <span className="text-[9px] uppercase tracking-wider text-white/40 font-mono">
                    {item.code}
                  </span>
                </div>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Actions: Scenario Reset & Logout */}
      <div className="p-3 border-t border-white/10 space-y-1.5 bg-[#430009]">
        <button
          onClick={resetDemoScenario}
          title={sidebarCollapsed ? 'Restablecer datos demo' : undefined}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] text-[#FF9B54] hover:bg-white/10 transition-colors font-medium',
            sidebarCollapsed && 'justify-center px-0'
          )}
        >
          <RotateCcw className="w-3.5 h-3.5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Restablecer demo</span>}
        </button>

        <button
          onClick={handleLogout}
          title={sidebarCollapsed ? 'Cerrar sesión' : undefined}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] text-white/70 hover:text-white hover:bg-white/10 transition-colors',
            sidebarCollapsed && 'justify-center px-0'
          )}
        >
          <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
};
