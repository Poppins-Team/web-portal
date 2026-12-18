import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Settings2 } from 'lucide-react';
import { SECCIONES_GESTION } from './comun';

/**
 * M08-V02 · Menú «Gestionar empresa» del encabezado del perfil (`.hbtn` + `.menu`): un enlace por sección de `/admin/empresas/:id/gestion/:seccion`.
 * Se cierra al elegir, con Escape o al tocar fuera.
 */
export const MenuGestion: React.FC<{ idEmpresa: string }> = ({ idEmpresa }) => {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  return (
    <span style={{ position: 'relative' }} ref={raiz}>
      <button type="button" className="hbtn" aria-haspopup="true" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <Settings2 className="i14" />
        Gestionar empresa
        <ChevronDown className="i14" />
      </button>
      <div className={abierto ? 'menu open' : 'menu'} role="menu">
        {SECCIONES_GESTION.map((s) => (
          <Link key={s.clave} role="menuitem" to={`/admin/empresas/${idEmpresa}/gestion/${s.clave}`} onClick={() => setAbierto(false)}>
            <s.icono />
            {s.etiqueta}
          </Link>
        ))}
      </div>
    </span>
  );
};
