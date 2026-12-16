import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import type { ItemMenu } from './navegacion';

interface BarraLateralProps {
  id: string; // 'menu-portal' | 'menu-admin'
  etiquetaAria: string; // 'Navegación principal' | 'Navegación de administración'
  rotulo: 'PANEL EMPRESA' | 'PANEL ADMINISTRADOR';
  items: ItemMenu[]; // ya filtrados por quien llama
  pathname: string;
  quien: { iniciales: string; nombre: string; detalle: string };
  insignias?: Record<string, number>; // clave de ítem → cantidad (p. ej. { reservas: 3 })
  onSalir: () => void;
}

export const BarraLateral: React.FC<BarraLateralProps> = ({
  id,
  etiquetaAria,
  rotulo,
  items,
  pathname,
  quien,
  insignias,
  onSalir,
}) => {
  return (
    <aside id={id} className="side" aria-label={etiquetaAria}>
      <div className="brand"><img src="/brand/poppins-logo-panel.png" alt="Poppins" /></div>
      <div className="plabel">{rotulo}</div>
      <nav aria-label="Menú principal">
        {items.map((it, i) => (
          <React.Fragment key={it.clave}>
            {i > 0 && it.grupo !== items[i - 1].grupo && (
              <div style={{ fontSize: '9.5px', letterSpacing: '.14em', textTransform: 'uppercase', color: '#C99A92', padding: '12px 12px 4px', fontWeight: 600 }}>
                {it.grupo}
              </div>
            )}
            <Link
              to={it.ruta}
              className={'nav' + (pathname === it.ruta || pathname.startsWith(it.ruta + '/') ? ' on' : '')}
              aria-current={pathname === it.ruta || pathname.startsWith(it.ruta + '/') ? 'page' : undefined}
            >
              <it.icono />
              {it.etiqueta}
              {insignias?.[it.clave] ? (
                <span className="n" title="Reservas confirmadas sin personal asignado">
                  {insignias[it.clave]}
                </span>
              ) : null}
            </Link>
          </React.Fragment>
        ))}
      </nav>
      <div className="foot">
        <div className="who">
          <span className="av">{quien.iniciales}</span>
          <div>
            <div className="n">{quien.nombre}</div>
            <div className="s">{quien.detalle}</div>
          </div>
        </div>
        <button type="button" className="logout" onClick={onSalir}>
          <LogOut className="i14" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
};