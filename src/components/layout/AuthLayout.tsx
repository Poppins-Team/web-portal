import React from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from '@/components/ui/Toast';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md">
        <Outlet />
      </div>

      <div className="mt-8 text-center text-xs text-gray-500">
        <p className="font-semibold text-gray-700">Implementación Demo Frontend</p>
        <p className="text-[11px] text-gray-400 mt-1">
          Sin autenticación productiva ni conexión a bases de datos externas.
        </p>
      </div>

      <ToastContainer />
    </div>
  );
};
