import React from 'react';
import { Outlet } from 'react-router-dom';
import imagotipoColor from '@/assets/brand/poppins-imagotipo-color.png';
import imagotipoDark from '@/assets/brand/poppins-imagotipo-dark.png';

/**
 * CuentaLayout (ORDEN-ALAN-WEB-1, D-1 & W1)
 * Layout público y responsive fuera de AuthLayout (sin avisos de demo):
 * - < 768px: fondo #F6EFE9, logo de color arriba (44px), tarjeta debajo y pie.
 * - >= 768px: panel vino #4F000B a la izquierda y tarjeta centrada (max 440px) a la derecha.
 */
export const CuentaLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-poppins-cream font-sans text-poppins-ink flex flex-col md:grid md:grid-cols-2">
      {/* Panel izquierdo visible solo en computadora (>= 768px) */}
      <aside className="hidden md:flex flex-col justify-between bg-poppins-winedark px-12 py-12 lg:px-16 lg:py-14">
        <div>
          <img
            src={imagotipoDark}
            alt="Poppins"
            className="h-11 w-auto object-contain"
          />
        </div>

        <div className="max-w-md space-y-4">
          <div className="text-xs font-semibold tracking-[0.14em] uppercase text-poppins-peach">
            TU CUENTA POPPINS
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold text-white leading-tight">
            Cuida tu hogar, también tu acceso.
          </h2>
          <p className="text-sm lg:text-base text-poppins-paneltext leading-relaxed">
            Crea una contraseña nueva y vuelve a tus reservas, tu agenda o tu panel.
          </p>
        </div>

        <div className="text-xs text-poppins-panelfoot">
          Limpieza · Organización · Ayuda
        </div>
      </aside>

      {/* Columna principal (teléfono completo / derecha en computadora) */}
      <div className="flex-1 flex flex-col items-center justify-between md:justify-center px-5 py-8 md:px-10 md:py-12">
        {/* Logo superior solo en teléfono (< 768px) */}
        <header className="mb-6 md:hidden">
          <img
            src={imagotipoColor}
            alt="Poppins"
            className="h-[44px] w-auto object-contain"
          />
        </header>

        {/* Tarjeta blanca principal */}
        <main className="w-full max-w-[440px]">
          <div className="bg-white rounded-[24px] border border-poppins-cardborder shadow-cuenta-card p-6 sm:p-8">
            <Outlet />
          </div>
        </main>

        {/* Pie solo en teléfono (< 768px) */}
        <footer className="mt-8 text-center text-xs text-poppins-muted md:hidden">
          Poppins · Limpieza · Organización · Ayuda
        </footer>
      </div>
    </div>
  );
};

export default CuentaLayout;
