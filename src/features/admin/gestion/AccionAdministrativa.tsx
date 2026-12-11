import React, { useId, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ApiError } from '@/lib/api';
import { erroresDeApi } from '@/lib/api/validarPeticion';
import { showToast } from '@/utils/toast';
import { mensajeError } from '../components/Lista';
import { usePuede, type Capacidad } from '../capacidades';
import { CampoMotivo } from './CampoMotivo';
import { errorMotivo } from './motivo';

interface Alternativa {
  /** Texto del botón: "Desactivar en su lugar". */
  etiqueta: string;
  ejecutar: (motivo: string) => Promise<unknown>;
  exito: string;
}

export interface AccionAdministrativaProps {
  /** Capacidad que pide la ruta; sin ella la acción no aparece. */
  capacidad: Capacidad;
  /** Texto del botón del panel. */
  etiqueta: string;
  /** Título del diálogo. */
  titulo: string;
  /** Qué va a pasar, en palabras simples (§3.3): una frase por consecuencia. */
  consecuencias: string[];
  /** Texto del botón que confirma; por omisión, la etiqueta. */
  confirmar?: string;
  peligrosa?: boolean;
  /** Llama a la API con el motivo ya validado. */
  ejecutar: (motivo: string) => Promise<unknown>;
  /** Mensaje de éxito; puede depender de lo que respondió la API (por ejemplo, el reembolso). */
  exito: string | ((resultado: unknown) => string);
  /** Después del éxito: refrescar el detalle o la lista. */
  onHecho?: (resultado: unknown) => void;
  /** §3.4: si la API responde 409 `has_history`, se ofrece esto (por ejemplo, desactivar) con el mismo motivo. */
  siTieneHistorial?: Alternativa;
  /** Y6: campos propios de la acción (personal, cupo, monto…), arriba del motivo. */
  children?: React.ReactNode;
  /** Y6: revisa esos campos antes de enviar; devuelve el error para la persona o `null`. */
  validar?: () => string | null;
  /** Y6: al abrir el diálogo (por ejemplo, cargar el personal sugerido). */
  onAbrir?: () => void;
}

/**
 * Patrón común de las escrituras del backoffice (ORDEN-ALAN-WEB-5, Y1): botón según la capacidad de `GET /yo`,
 * diálogo con las consecuencias, motivo obligatorio (5 a 500), envío, resultado y refresco del detalle.
 */
export const AccionAdministrativa: React.FC<AccionAdministrativaProps> = ({
  capacidad,
  etiqueta,
  titulo,
  consecuencias,
  confirmar,
  peligrosa,
  ejecutar,
  exito,
  onHecho,
  siTieneHistorial,
  children,
  validar,
  onAbrir,
}) => {
  const puede = usePuede();
  const idMotivo = useId();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conHistorial, setConHistorial] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!puede(capacidad)) return null;

  const cerrar = () => {
    if (enviando) return;
    setAbierto(false);
    setMotivo('');
    setErrorDelMotivo(null);
    setError(null);
    setConHistorial(false);
  };

  const correr = async (accion: (m: string) => Promise<unknown>, mensaje: AccionAdministrativaProps['exito']) => {
    const problema = errorMotivo(motivo);
    setErrorDelMotivo(problema);
    const delFormulario = validar?.() ?? null;
    setError(delFormulario);
    if (problema || delFormulario) return;
    setEnviando(true);
    setError(null);
    try {
      const resultado = await accion(motivo.trim());
      setEnviando(false);
      setAbierto(false);
      setMotivo('');
      setConHistorial(false);
      showToast(typeof mensaje === 'function' ? mensaje(resultado) : mensaje, 'success');
      onHecho?.(resultado);
    } catch (err) {
      setEnviando(false);
      if (err instanceof ApiError && err.status === 409 && err.codigo === 'has_history' && siTieneHistorial) {
        setConHistorial(true);
        return;
      }
      const delMotivo = erroresDeApi(err).motivo;
      if (delMotivo) {
        setErrorDelMotivo(delMotivo);
        return;
      }
      setError(mensajeError(err, 'No se pudo completar la acción.'));
    }
  };

  return (
    <>
      <button
        type="button"
        className={`tbtn${peligrosa ? ' dg' : ''}`}
        onClick={() => {
          setAbierto(true);
          onAbrir?.();
        }}
      >
        {etiqueta}
      </button>
      <ConfirmDialog
        isOpen={abierto}
        title={titulo}
        description="Revisa lo que va a pasar y escribe el motivo."
        confirmLabel={confirmar ?? etiqueta}
        variant={peligrosa ? 'danger' : 'primary'}
        isLoading={enviando}
        onCancel={cerrar}
        onConfirm={() => void correr(ejecutar, exito)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          <ul aria-label="Qué va a pasar" style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5 }}>
            {consecuencias.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {children}
          <CampoMotivo id={idMotivo} valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />
          {conHistorial && siTieneHistorial && (
            <div role="alert" style={{ fontSize: 12, color: '#7a4b00', background: '#fff8ec', borderRadius: 10, padding: '8px 10px' }}>
              No se puede eliminar porque tiene historial. Puedes desactivarlo en su lugar; el motivo se conserva.
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="tbtn"
                  disabled={enviando}
                  onClick={() => void correr(siTieneHistorial.ejecutar, siTieneHistorial.exito)}
                >
                  {siTieneHistorial.etiqueta}
                </button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
              {error}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
};
