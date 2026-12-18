import React, { useRef, useState } from 'react';
import { FileText, FolderUp, Info, Percent } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { getErrorMessage } from '@/lib/api';
import { CompanyRepository } from '@/repositories/companyRepository';
import { adminCompanyRepo } from '../services';

/**
 * M08-P03 · «Comisión de {empresa}» (A04 y A05, `PATCH /admin/empresas/{id}/comision`, `finance_operations`). Tasa propia (0 a 100) o la comisión
 * general (`tasaComision: null`). El contrato de esta operación no acepta `motivo`, así que el panel no lleva el campo del prototipo; en su lugar,
 * «Guardar comisión» abre «¿Cambiar la comisión de …?» con la nota «Este cambio queda registrado en la bitácora.» (el backend la registra como
 * `cambiar_comision`) y solo al confirmar se envía.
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
  // Tasa ya validada que espera la confirmación (`undefined`: el diálogo está cerrado; `null`: la comisión general).
  const [pendiente, setPendiente] = useState<number | null | undefined>(undefined);

  const pedirConfirmacion = (): boolean => {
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
    setPendiente(nueva);
    // El cajón se queda abierto detrás del diálogo; se cierra al confirmar.
    return false;
  };

  const confirmar = async () => {
    if (pendiente === undefined) return;
    setEnviando(true);
    try {
      await adminCompanyRepo.updateCommission(empresa.id, pendiente);
      alGuardar(pendiente);
    } catch (err) {
      setPendiente(undefined);
      setError(getErrorMessage(err, 'No se pudo actualizar la comisión.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
    <Drawer
      isOpen
      onClose={alCerrar}
      title={`Comisión de ${empresa.name}`}
      description={tasa === null ? `Hoy usa la comisión general${general === null ? '' : ` (${general}%)`}` : `Tasa propia vigente: ${tasa}%`}
      icon={<Percent />}
      confirmLabel="Guardar comisión"
      isLoading={enviando}
      onConfirm={pedirConfirmacion}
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
      <ConfirmDialog
        isOpen={pendiente !== undefined}
        icon={<Percent />}
        title={`¿Cambiar la comisión de ${empresa.name}?`}
        description={`${pendiente === null || pendiente === undefined ? 'Pasará a usar la comisión general' : `La tasa propia pasará a ${pendiente}%`}. Este cambio queda registrado en la bitácora.`}
        confirmLabel="Confirmar"
        isLoading={enviando}
        onConfirm={() => void confirmar()}
        onCancel={() => setPendiente(undefined)}
      />
    </>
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
