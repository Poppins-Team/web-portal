import React from 'react';
import { cn } from '@/utils/cn';

interface PaginaAccesoProps {
  /** Rótulo en mayúsculas sobre el título del panel de marca (`.role`). */
  etiqueta: string;
  titulo: string;
  texto: string;
  /** `true` en el registro: el panel de marca queda fijo mientras se desplaza el formulario (`.loginwrap.reg`). */
  registro?: boolean;
  children: React.ReactNode;
}

/** Estructura común de las pantallas de acceso: panel de marca a la izquierda y formulario a la derecha. */
export const PaginaAcceso: React.FC<PaginaAccesoProps> = ({ etiqueta, titulo, texto, registro, children }) => (
  <div className={cn('loginwrap', registro && 'reg')}>
    <aside className="brandpane">
      <div className="bp-top">
        <img src="/brand/poppins-logo-panel.png" alt="Poppins" />
      </div>
      <div className="bp-mid">
        <div className="role">{etiqueta}</div>
        <h2>{titulo}</h2>
        <p>{texto}</p>
      </div>
      <div className="bp-foot"></div>
    </aside>
    <main className="formpane">{children}</main>
  </div>
);
