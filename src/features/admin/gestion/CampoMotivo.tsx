import React, { useRef } from 'react';
import { MOTIVO_MAX } from './motivo';
import { NotebookPen, BadgeCheck, CircleAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

interface CampoMotivoProps {
  id: string;
  valor: string;
  onCambiar: (valor: string) => void;
  error?: string | null;
  motivoAuto?: string;
  placeholder?: string;
}

/** Motivo obligatorio de toda escritura del backoffice (§3.2). */
export const CampoMotivo: React.FC<CampoMotivoProps> = ({
  id,
  valor,
  onCambiar,
  error,
  motivoAuto,
  placeholder,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [usado, setUsado] = React.useState(false);

  const usarAuto = () => {
    if (motivoAuto) {
      onCambiar(motivoAuto);
      setUsado(true);
    }
  };

  const cambiar = () => {
    setUsado(false);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  if (usado) {
    return (
      <div className="motdone">
        <BadgeCheck className="i14" />
        <span>
          <small>Motivo para la bitácora</small>
          <b>{valor}</b>
        </span>
        <button type="button" className="lnk" onClick={cambiar}>
          Cambiar
        </button>
      </div>
    );
  }

  return (
    <div className="motwrap">
      <div className="dsec">
        <NotebookPen className="i14" />Motivo del cambio
      </div>
      {motivoAuto && (
        <>
          <button type="button" className="motquick" onClick={usarAuto}>
            <BadgeCheck className="i14" />
            <span>
              <b>{motivoAuto}</b>
              <small>Un clic completa el motivo y oculta el campo</small>
            </span>
          </button>
          <div className="motor">o escribe otro motivo</div>
        </>
      )}
      <div className="field">
        <label htmlFor={id}>
          Motivo <span className="req">*</span>
          <span className="hint">5 a 500 caracteres · queda en la bitácora</span>
        </label>
        <textarea
          ref={textareaRef}
          id={id}
          className={cn('inp', error && 'err')}
          rows={3}
          maxLength={MOTIVO_MAX}
          placeholder={placeholder ?? 'Ej.: Lo pidió la empresa por el ticket TCK-0418.'}
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error && (
          <div className="ferr" id={`${id}-error`}>
            <CircleAlert className="i14" />{error}
          </div>
        )}
      </div>
    </div>
  );
};