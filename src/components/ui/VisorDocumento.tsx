import React from 'react';
import { Drawer } from './Drawer';
import { FileText, Lock, ExternalLink } from 'lucide-react';

interface VisorDocumentoProps {
  isOpen: boolean;
  nombre: string;
  descripcion?: string;
  url?: string;
  onClose: () => void;
}

export const VisorDocumento: React.FC<VisorDocumentoProps> = ({
  isOpen,
  nombre,
  descripcion,
  url,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      readOnly
      icon={<FileText />}
      title={nombre}
      description={descripcion ?? 'Documento de verificación'}
      footLeft={url ? (
        <a className="btn sm" href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="i14" />Abrir en pestaña nueva
        </a>
      ) : null}
    >
      <div className="docview">
        <div className="pg">
          <FileText />
          <b>{nombre}</b>
          <span>Vista previa del archivo</span>
        </div>
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Lock /><span>En la app el documento se abre con un enlace firmado que vence en pocos minutos. No se descarga al equipo sin pedirlo.</span>
      </p>
    </Drawer>
  );
};