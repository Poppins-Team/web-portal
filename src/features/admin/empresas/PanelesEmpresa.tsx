import React, { useRef, useState } from 'react';
import { FileText, FolderUp, Info, Percent } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { VisorDocumento } from '@/components/ui/VisorDocumento';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';
import { CompanyRepository } from '@/repositories/companyRepository';
import { adminCompanyRepo, adminVerificationRepo } from '../services';

/** Texto de cada documento de la verificación de la empresa (`tipo` de la API → etiqueta del prototipo). */
export const DOCUMENTO_EMPRESA: Record<string, string> = {
  poliza: 'Póliza de seguro',
  representante_legal: 'Representante legal',
  rnc: 'RNC',
};

export const etiquetaDocumento = (tipo: string): string => DOCUMENTO_EMPRESA[tipo] ?? tipo;

/**
 * M08-P03 · «Comisión de {empresa}» (A04 y A05, `PATCH /admin/empresas/{id}/comision`, `finance_operations`). Tasa propia (0 a 100) o la comisión
 * general (`tasaComision: null`). El contrato de esta operación no acepta `motivo`, así que el panel no lleva el campo del prototipo; la acción
 * queda en la bitácora a nombre de quien la hace.
 */
export const PanelComision: React.FC<{
  empresa: { id: string; name: string };
  tasa: number | null;
  /** Comisión general de la plataforma (`GET /admin/configuracion`), si se pudo leer. */
  general: number | null;
  alCerrar: () => void;
  alGuardar: (tasa: number | null) => void;
}> = ({ empresa, tasa, general, alCerrar, alGuardar }) => {
  const [modo, setModo] = useState<'gen' | 'propia'>(tasa === null ? 'gen' : 'propia');
  const [valor, setValor] = useState(tasa === null ? '' : String(tasa));
  const [invalido, setInvalido] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (): Promise<boolean> => {
    setError(null);
    let nueva: number | null = null;
    if (modo === 'propia') {
      nueva = Number(valor);
      if (valor.trim() === '' || !Number.isFinite(nueva) || nueva < 0 || nueva > 100) {
        setInvalido(true);
        setError('Escribe un porcentaje de 0 a 100.');
        return false;
      }
    }
    setEnviando(true);
    try {
      await adminCompanyRepo.updateCommission(empresa.id, nueva);
      alGuardar(nueva);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo actualizar la comisión.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title={`Comisión de ${empresa.name}`}
      description={tasa === null ? `Hoy usa la comisión general${general === null ? '' : ` (${general}%)`}` : `Tasa propia vigente: ${tasa}%`}
      icon={<Percent />}
      confirmLabel="Guardar comisión"
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="pickl">
        <label className={`ck${modo === 'gen' ? ' on' : ''}`}>
          <input type="radio" name="modo" value="gen" checked={modo === 'gen'} onChange={() => { setModo('gen'); setInvalido(false); setError(null); }} />
          <span>
            <span className="t">Usar la comisión general</span>
            <br />
            <span className="s">{general === null ? 'La que fija la plataforma' : `${general}%`} · cambia si cambia el parámetro de la plataforma</span>
          </span>
        </label>
        <label className={`ck${modo === 'propia' ? ' on' : ''}`}>
          <input type="radio" name="modo" value="propia" checked={modo === 'propia'} onChange={() => setModo('propia')} />
          <span>
            <span className="t">Tasa propia</span>
            <br />
            <span className="s">Solo para esta empresa</span>
          </span>
        </label>
      </div>
      <div className="field">
        <label htmlFor="com-propia">Comisión propia (%)</label>
        <input
          className={`inp${invalido ? ' err' : ''}`}
          id="com-propia"
          name="com"
          type="number"
          min={0}
          max={100}
          step={0.5}
          placeholder="Ej.: 12.5"
          value={valor}
          disabled={modo === 'gen'}
          onChange={(e) => {
            setValor(e.target.value);
            setInvalido(false);
          }}
        />
        <span className="help">Aplica a las reservas nuevas; las existentes conservan su comisión.</span>
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

const DOCUMENTOS_SUBIDA = [
  ['rnc', 'RNC'],
  ['poliza', 'Póliza de seguro'],
  ['representanteLegal', 'Representante legal'],
] as const;

/**
 * M08-P12 · «Subir documentos de verificación» (A24, `POST /admin/empresas/{id}/verificacion/documentos`, `manage_companies`). Los tres juntos y a
 * nombre de la empresa pendiente: abre la verificación y avisa a operaciones. Lleva motivo (5 a 500).
 */
export const PanelSubirDocumentos: React.FC<{
  empresa: { id: string; name: string };
  alCerrar: () => void;
  alSubir: () => void;
}> = ({ empresa, alCerrar, alSubir }) => {
  const [archivos, setArchivos] = useState<Partial<Record<'rnc' | 'poliza' | 'representanteLegal', File | null>>>({});
  const [faltan, setFaltan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Un solo repositorio por panel: el motivo se escribe aquí y no en un diálogo aparte.
  const motivoRef = useRef('');
  const repo = useRef(new CompanyRepository({ tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: async () => motivoRef.current }));

  const subir = async (motivo: string): Promise<boolean> => {
    setError(null);
    const { rnc, poliza, representanteLegal } = archivos;
    if (!rnc || !poliza || !representanteLegal) {
      setFaltan(true);
      return false;
    }
    setFaltan(false);
    motivoRef.current = motivo;
    setEnviando(true);
    try {
      await repo.current.resubmitDocuments({ rnc, poliza, representanteLegal });
      alSubir();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron subir los documentos.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Subir documentos de verificación"
      description={`${empresa.name} · a nombre de la empresa pendiente`}
      icon={<FolderUp />}
      confirmLabel="Subir y abrir verificación"
      motivo="Ej.: Lo pidió la empresa por el ticket TCK-0418."
      isLoading={enviando}
      conCambios={Object.values(archivos).some(Boolean)}
      onConfirm={subir}
    >
      {DOCUMENTOS_SUBIDA.map(([clave, etiqueta]) => (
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
      {faltan && <FormError message="Elige los tres documentos." />}
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Se suben los tres juntos. Al enviarlos se abre la verificación y se avisa a operaciones.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M08-P06 y P07 · Ver un documento del expediente («Póliza de seguro», «Representante legal»…). Pide la URL firmada de corta vida
 * (`GET /admin/documentos/empresa/{id}/url`, `view_verification_documents`) y abre el visor lateral.
 */
export function useVisorDocumento(empresa: string) {
  const [documento, setDocumento] = useState<{ nombre: string; url: string } | null>(null);
  const ver = async (idDocumento: string, tipo: string) => {
    try {
      const url = await adminVerificationRepo.getDocumentUrl('empresa', idDocumento);
      setDocumento({ nombre: etiquetaDocumento(tipo), url });
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo abrir el documento.'), 'error');
    }
  };
  const visor = documento ? (
    <VisorDocumento isOpen nombre={documento.nombre} descripcion={`${empresa} · expediente de verificación`} url={documento.url} onClose={() => setDocumento(null)} />
  ) : null;
  return { ver, visor };
}
