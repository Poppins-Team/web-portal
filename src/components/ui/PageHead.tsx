import React, { useEffect } from 'react';
import { useUIStore } from '@/store/uiStore';

interface PageHeadProps {
  titulo: string;
  subtitulo?: string;
  children?: React.ReactNode;
}

export const PageHead: React.FC<PageHeadProps> = ({ titulo, subtitulo, children }) => {
  useEffect(() => {
    useUIStore.getState().setPaginaConEncabezado(true);
    return () => {
      useUIStore.getState().setPaginaConEncabezado(false);
    };
  }, []);

  return (
    <div className="phead">
      <div>
        <h2>{titulo}</h2>
        {subtitulo && <div className="s">{subtitulo}</div>}
      </div>
      {children && <div className="r">{children}</div>}
    </div>
  );
};
