import React from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from '@/components/ui/Toast';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-[var(--bg)] font-sans">
      <Outlet />
      <ToastContainer />
    </div>
  );
};

export default AuthLayout;
