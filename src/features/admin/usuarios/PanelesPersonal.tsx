import React, { useRef, useState } from 'react';
import { FileText, FolderUp, Image, Info } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { ApiError, getErrorMessage } from '@/lib/api';
import { StaffRepository, TIPOS_FOTO } from '@/repositories/staffRepository';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';

/** Lo que piden los dos paneles: la trabajadora y su empresa (la ruta del backoffice no la usa, pero el repositorio la pide). */
interface PersonaPanel {
  id: string;
  name: string;
  idEmpresa: string;
  photoUrl?: string | null;
}

interface PropsPanel {
  persona: PersonaPanel;
  alCerrar: () => void;
  /** Ya quedó guardado en el servidor. */
  alGuardar: () => void;
}

/** Un repositorio del backoffice por panel: el motivo se escribe en el cajón y no en un diálogo aparte. */
function useRepositorioConMotivo(idEmpresa: string) {
  const motivoRef = useRef('');
  const repo = useRef(new StaffRepository({ tipo: 'admin', idEmpresa, pedirMotivo: async () => motivoRef.current }));
  return { repo: repo.current, ponerMotivo: (m: string) => (motivoRef.current = m) };
}

/**
 * M07 · «Cambiar foto» del personal desde el backoffice (`PUT /admin/personal/{id}/foto`, `manage_staff`: superadmin y operaciones). JPG o PNG de
 * hasta 5 MB; la API la reduce a 800 px y borra la anterior. Lleva «Motivo del cambio» (5 a 500) como campo del multipart; queda en la bitácora.
 */
export const PanelFotoPersonal: React.FC<PropsPanel> = ({ persona, alCerrar, alGuardar }) => {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const { repo, ponerMotivo } = useRepositorioConMotivo(persona.idEmpresa);

  const subir = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (!archivo) {
      setFalta(true);
      return false;
    }
    setFalta(false);
    ponerMotivo(motivo);
    setSubiendo(true);
    try {
      await repo.uploadPhoto(persona.id, archivo);
      showToast('Subimos la foto. Quedó en la bitácora.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo subir la foto.'));
      return false;
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Cambiar foto"
      description={persona.name}
      icon={<Image />}
      confirmLabel="Subir foto"
      motivo="Ej.: La empresa envió una foto más clara por el ticket TCK-0418."
      isLoading={subiendo}
      conCambios={Boolean(archivo)}
      onConfirm={subir}
    >
      <div className="logo-up">
        <div className="lg" style={{ borderRadius: '50%', background: 'linear-gradient(135deg,var(--coral),var(--red))', overflow: 'hidden' }}>
          {persona.photoUrl ? <img src={persona.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : iniciales(persona.name)}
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
        {falta && <FormError message="Elige la imagen." />}
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

const DOCUMENTOS = [
  ['cedula', 'Cédula de identidad'],
  ['antecedentes', 'Antecedentes penales'],
] as const;

/**
 * M07 · «Subir documentos» del personal desde el backoffice (`POST /admin/personal/{id}/documentos`, `manage_staff`): la cédula y los antecedentes
 * penales juntos, a nombre de la empresa, mientras la trabajadora no esté verificada (409 `staff_verified` si ya lo está). PDF, JPG o PNG de hasta
 * 5 MB cada uno y 4 MB en total. Lleva «Motivo del cambio» (5 a 500) en el multipart; queda en la bitácora.
 */
export const PanelDocumentosPersonal: React.FC<PropsPanel> = ({ persona, alCerrar, alGuardar }) => {
  const [archivos, setArchivos] = useState<Partial<Record<'cedula' | 'antecedentes', File | null>>>({});
  const [faltan, setFaltan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const { repo, ponerMotivo } = useRepositorioConMotivo(persona.idEmpresa);

  const subir = async (motivo: string): Promise<boolean> => {
    setError(null);
    const { cedula, antecedentes } = archivos;
    if (!cedula || !antecedentes) {
      setFaltan(true);
      return false;
    }
    setFaltan(false);
    ponerMotivo(motivo);
    setEnviando(true);
    try {
      await repo.resubmitDocuments(persona.id, { idCard: cedula, criminalRecord: antecedentes });
      showToast('Subimos los documentos. Poppins los revisará.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(
        err instanceof ApiError && err.codigo === 'staff_verified'
          ? 'Esa trabajadora ya está verificada; ya no se suben documentos.'
          : getErrorMessage(err, 'No se pudieron subir los documentos.')
      );
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Subir documentos"
      description={`${persona.name} · a nombre de la empresa`}
      icon={<FolderUp />}
      confirmLabel="Subir documentos"
      motivo="Ej.: La empresa los envió por correo, ticket TCK-0418."
      isLoading={enviando}
      conCambios={Object.values(archivos).some(Boolean)}
      onConfirm={subir}
    >
      {DOCUMENTOS.map(([clave, etiqueta]) => (
        <div className="drop" key={clave}>
          <span className="fi">
            <FileText />
          </span>
          <div>
            <div className="n">{etiqueta}</div>
            <div className="s">PDF, JPG o PNG · hasta 5 MB</div>
          </div>
          <div className="r">
            <SelectorArchivo
              name={`doc-${clave}`}
              accept=".pdf,.jpg,.jpeg,.png"
              onElegir={(f) => {
                setArchivos((a) => ({ ...a, [clave]: f }));
                setFaltan(false);
              }}
            />
          </div>
        </div>
      ))}
      {faltan && <FormError message="Elige los dos documentos: cédula y antecedentes penales." />}
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Se suben los dos juntos. Hasta que Poppins los apruebe, la trabajadora no recibe reservas.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
