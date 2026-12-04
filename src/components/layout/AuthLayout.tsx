import React from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from '@/components/ui/Toast';
import { isMockMode } from '@/lib/env';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-xl">
        <Outlet />
      </div>

      {isMockMode() && (
        <div className="mt-6 text-center text-xs text-gray-500">
          <p className="font-semibold text-gray-700">Modo de pruebas (VITE_USE_MOCKS=true)</p>
        </div>
      )}

      <ToastContainer />
    </div>
  );
};
