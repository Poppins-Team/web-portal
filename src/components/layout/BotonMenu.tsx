import React from 'react';

interface BotonMenuProps {
  abierto: boolean;
  /** `id` del menú lateral que abre. */
  controla: string;
  onAlternar: () => void;
}

/** Botón de la barra superior que abre el menú lateral en pantallas pequeñas (PW-20). */
export const BotonMenu: React.FC<BotonMenuProps> = ({ abierto, controla, onAlternar }) => (
  <button
    type="button"
    className="iconbtn menu-btn"
    aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
    aria-expanded={abierto}
    aria-controls={controla}
    onClick={onAlternar}
  >
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  </button>
);

/** Fondo oscuro detrás del menú abierto; tocarlo lo cierra. */
export const FondoMenu: React.FC<{ abierto: boolean; onCerrar: () => void }> = ({ abierto, onCerrar }) =>
  abierto ? <div className="sb-fondo" onClick={onCerrar} aria-hidden="true" /> : null;
