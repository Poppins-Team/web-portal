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
    <>
      <Outlet />
      <ToastContainer />
    </>
  );
};
