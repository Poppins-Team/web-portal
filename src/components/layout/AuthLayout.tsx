import React from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from '@/components/ui/Toast';
import { entorno } from '@/config/entorno';
import { NotConfiguredScreen } from './NotConfiguredScreen';

export const AuthLayout: React.FC = () => {
  if (!entorno.portalConfigurado) {
    return (
      <NotConfiguredScreen
        missing={entorno.faltantesPortal}
        invalid={entorno.invalidasPortal}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-xl">
        <Outlet />
      </div>

      <ToastContainer />
    </div>
  );
};
