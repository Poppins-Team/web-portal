import React from 'react';
import { Outlet } from 'react-router-dom';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';

/**
 * Layout para /cuenta/recuperar y /cuenta/restablecer: panel de marca y formulario con PaginaAcceso.
 */
export const CuentaLayout: React.FC = () => (
  <PaginaAcceso
    etiqueta="TU CUENTA"
    titulo="Recupera el acceso a tu cuenta"
    texto="Te enviamos un enlace para crear una contraseña nueva."
  >
    <div className="lcard">
      <Outlet />
    </div>
  </PaginaAcceso>
);

export default CuentaLayout;