import React, { useState } from 'react';
import { Image } from 'lucide-react';
import { esCancelado } from '@/repositories';
import { TIPOS_FOTO } from '@/repositories/staffRepository';
import { getErrorMessage } from '@/lib/api';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';

interface Props {
  persona: { id: string; name: string; photoUrl: string | null };
  onClose: () => void;
  /** La foto ya quedó guardada. */
  onSubida: () => void;
}

/**
 * M06-P02 · «Cambiar foto» del personal (`POST /empresa/personal/{id}/foto`). La API la reduce a 800 px y borra la
 * anterior; aquí solo se valida que haya una imagen (JPG o PNG, hasta 5 MB). Se monta solo mientras está abierto.
 */
export const PanelFoto: React.FC<Props> = ({ persona, onClose, onSubida }) => {
  const { personal } = useRepositoriosEmpresa();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  const subir = async (): Promise<boolean> => {
    setError(null);
    if (!archivo) {
      setFalta(true);
      showToast('Elige la imagen.', 'error');
      return false;
    }
    setSubiendo(true);
    try {
      await personal.uploadPhoto(persona.id, archivo);
      showToast('Subimos la foto.', 'success');
      onSubida();
      return true;
    } catch (err) {
      if (!esCancelado(err)) setError(getErrorMessage(err, 'No se pudo subir la foto.'));
      return false;
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Cambiar foto"
      description={persona.name}
      icon={<Image />}
      confirmLabel="Subir"
      isLoading={subiendo}
      onConfirm={subir}
    >
      <div className="logo-up">
        <div
          className="lg"
          style={{
            borderRadius: '50%',
            background: 'linear-gradient(135deg,var(--coral),var(--red))',
            overflow: 'hidden',
          }}
        >
          {persona.photoUrl ? (
            <img src={persona.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            iniciales(persona.name)
          )}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{persona.name}</div>
          <div className="help">JPG o PNG, hasta 5 MB. Se reduce a 800 px y se borra la anterior.</div>
        </div>
      </div>
      <div className="field">
        <label>
          Archivo <span className="req">*</span>
        </label>
        <SelectorArchivo
          name="foto"
          accept={TIPOS_FOTO.join(',')}
          etiqueta="Elegir imagen"
          className={cn(falta && !archivo && 'err')}
          onElegir={(f) => {
            setArchivo(f);
            if (f) setFalta(false);
          }}
        />
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
