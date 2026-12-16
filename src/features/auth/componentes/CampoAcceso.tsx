import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface CampoAccesoProps {
  /** `id` del `<input>` que va dentro; el `<label>` apunta a él. */
  id: string;
  etiqueta: React.ReactNode;
  icono: LucideIcon;
  /** Marca el campo con el borde de error (`.inpw.err`). */
  error?: boolean;
  /** Elementos al final de la caja del campo (por ejemplo el ojo de la contraseña). */
  extra?: React.ReactNode;
  children: React.ReactNode;
}

/** Campo de las pantallas de acceso: etiqueta, ícono a la izquierda y entrada dentro de `.inpw`. */
export const CampoAcceso: React.FC<CampoAccesoProps> = ({ id, etiqueta, icono: Icono, error, extra, children }) => (
  <div className="lf">
    <label htmlFor={id}>{etiqueta}</label>
    <div className={cn('inpw', error && 'err')}>
      <Icono className="i14" />
      {children}
      {extra}
    </div>
  </div>
);

interface BotonOjoProps {
  visible: boolean;
  onAlternar: () => void;
}

/** Botón `.eye` que muestra u oculta la contraseña (M01-A05). */
export const BotonOjo: React.FC<BotonOjoProps> = ({ visible, onAlternar }) => (
  <button type="button" className="eye" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={onAlternar}>
    {visible ? <EyeOff className="i14" /> : <Eye className="i14" />}
  </button>
);
