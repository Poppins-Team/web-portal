import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ChevronRight } from 'lucide-react';
import type { Miga } from './navegacion';
import { Campana } from '@/features/cuenta-portal/Campana';

interface EncabezadoSuperiorProps {
  rol: 'empresa' | 'admin';
  migas: Miga[];
  menuAbierto: boolean;
  onAlternarMenu: () => void;
  usuario: { iniciales: string; nombre: string; rol: string };
  extra?: React.ReactNode; // acciones propias de un portal, a la izquierda de la campana
  campana?: React.ReactNode; // por defecto <Campana bandeja={`/${rol}/avisos`} />; la galería de verificación pasa una estática para no llamar a la API
  idMenu: string; // id del menú lateral para aria-controls
}

export const EncabezadoSuperior: React.FC<EncabezadoSuperiorProps> = ({
  rol,
  migas,
  menuAbierto,
  onAlternarMenu,
  usuario,
  extra,
  campana,
  idMenu,
}) => {
  const enCuenta = useLocation().pathname.endsWith('/cuenta');

  return (
    <header className="top">
      <button
        type="button"
        className="ibtn burger"
        aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={menuAbierto}
        aria-controls={idMenu}
        onClick={onAlternarMenu}
      >
        <Menu />
      </button>
      <nav className="crumbtop" aria-label="Ruta">
        {migas.map((m, i) => (
          <React.Fragment key={i}>
            {i > 0 && <ChevronRight />}
            {i === migas.length - 1 ? (
              <b>{m.etiqueta}</b>
            ) : (
              <Link to={m.ruta ?? '/'}>{m.etiqueta}</Link>
            )}
          </React.Fragment>
        ))}
      </nav>
      <span className="sp" />
      {extra}
      {campana ?? <Campana bandeja={`/${rol}/avisos`} />}
      <span className="vsep" />
      <Link
        className={'uchip' + (enCuenta ? ' on' : '')}
        to={`/${rol}/cuenta`}
        aria-label="Mi cuenta"
      >
        <span className="av">{usuario.iniciales}</span>
        <span>
          <span className="n" style={{ display: 'block' }}>{usuario.nombre}</span>
          <span className="r">{usuario.rol}</span>
        </span>
      </Link>
    </header>
  );
};