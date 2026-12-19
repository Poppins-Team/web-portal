import React, { useState } from 'react';
import { Image } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { companyRepository, esCancelado } from '@/repositories';
import { TIPOS_LOGO } from '@/repositories/companyRepository';
import { getErrorMessage } from '@/lib/api';
import type { CompanyProfile } from '@/types';
import { iniciales } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { MAX_LOGO } from './comun';

/**
 * M15-P01 · «Subir logo» (A01, `PUT /empresa/perfil/logo`). JPG o PNG, hasta 2 MB; la API quita los metadatos. La empresa no escribe
 * motivo (eso es del backoffice). Al subirlo devuelve el perfil ya con el logo nuevo.
 */
export const PanelLogoEmpresa: React.FC<{
  perfil: Pick<CompanyProfile, 'commercialName' | 'logoUrl'>;
  alCerrar: () => void;
  alSubir: (perfil: CompanyProfile) => void;
}> = ({ perfil, alCerrar, alSubir }) => {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const subir = async (): Promise<boolean> => {
    setError(null);
    if (!archivo) {
      setFalta(true);
      showToast('Elige la imagen.', 'error');
      return false;
    }
    if (!TIPOS_LOGO.includes(archivo.type)) {
      setError('El logo debe ser una imagen JPG o PNG.');
      return false;
    }
    if (archivo.size > MAX_LOGO) {
      setError('El logo pesa más de 2 MB. Elige uno más liviano.');
      return false;
    }
    setEnviando(true);
    try {
      const nuevo = await companyRepository.uploadLogo(archivo);
      showToast('Subimos el logo.', 'success');
      alSubir(nuevo);
      return true;
    } catch (err) {
      if (!esCancelado(err)) setError(getErrorMessage(err, 'No se pudo subir el logo.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer isOpen onClose={alCerrar} title="Subir logo" description={perfil.commercialName} icon={<Image />} confirmLabel="Subir" isLoading={enviando} onConfirm={subir}>
      <div className="logo-up">
        <div className="lg" style={{ background: 'linear-gradient(135deg,var(--coral),var(--red))', overflow: 'hidden' }}>
          {perfil.logoUrl ? <img src={perfil.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : iniciales(perfil.commercialName)}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{perfil.commercialName}</div>
          <div className="help">JPG o PNG, hasta 2 MB. Se quitan los metadatos de la imagen.</div>
        </div>
      </div>
      <div className="field">
        <label>
          Archivo <span className="req">*</span>
        </label>
        <SelectorArchivo
          name="foto"
          accept={TIPOS_LOGO.join(',')}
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
