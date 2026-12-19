import React from 'react';
import { useNavigate } from 'react-router-dom';
import { estadoEmpresa, useAuthStore } from '@/store/authStore';
import { useAdminAuthStore } from '@/features/admin/store';
import { puedeEntrar } from '@/features/admin/capacidades';
import { BandejaAvisos } from './BandejaAvisos';
import { MiCuenta } from './MiCuenta';
import { DESTINO_ADMIN, DESTINO_EMPRESA } from './destinos';

/** /empresa/avisos: con la empresa pendiente solo existe Perfil, así que los avisos no abren nada. */
export const AvisosEmpresaPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const pendiente = estadoEmpresa(user) === 'pendiente';
  return <BandejaAvisos destino={(tipo) => (pendiente ? null : DESTINO_EMPRESA[tipo])} />;
};

/** /admin/avisos: un aviso solo abre una sección a la que el nivel puede entrar. */
export const AvisosAdminPage: React.FC = () => {
  const user = useAdminAuthStore((s) => s.user);
  return (
    <BandejaAvisos
      destino={(tipo) => {
        const ruta = DESTINO_ADMIN[tipo];
        return ruta && puedeEntrar(user, ruta.split('?')[0]) ? ruta : null;
      }}
    />
  );
};

export const CuentaEmpresaPage: React.FC = () => {
  const { user, aplicarYo, logout } = useAuthStore();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <MiCuenta
      rol="empresa"
      usuario={{
        nombres: user.nombres,
        apellidos: user.apellidos,
        correo: user.email,
        telefono: user.telefono,
        fechaCreacion: user.fechaCreacion,
        estadoCuenta: user.estadoCuenta,
      }}
      extra={user.empresa?.nombreComercial ?? '—'}
      alActualizar={aplicarYo}
      alCambiarContrasena={async () => {
        await logout();
        navigate('/empresa/login', { replace: true });
      }}
    />
  );
};

export const CuentaAdminPage: React.FC = () => {
  const { user, aplicarYo, logout } = useAdminAuthStore();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <MiCuenta
      rol="admin"
      usuario={{ nombres: user.nombres, apellidos: user.apellidos, correo: user.email, fechaCreacion: user.fechaCreacion, estadoCuenta: user.estadoCuenta }}
      extra={user.title}
      alActualizar={aplicarYo}
      alCambiarContrasena={async () => {
        await logout();
        navigate('/admin/login', { replace: true });
      }}
    />
  );
};
