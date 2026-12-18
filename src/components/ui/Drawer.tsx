import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, Save, Trash2, NotebookPen, CircleAlert } from 'lucide-react';
import { cn } from '@/utils/cn';
import { MOTIVO_MIN } from '@/features/admin/gestion/motivo';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';
import { ConfirmDialog } from './ConfirmDialog';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
  wide?: boolean;
  onConfirm?: (motivo: string) => boolean | void | Promise<boolean | void>;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  readOnly?: boolean;
  footLeft?: React.ReactNode;
  motivo?: boolean | string;
  motivoAuto?: string;
  isLoading?: boolean;
  /** Cambios sin guardar que no son campos del formulario (los días marcados de un calendario): cuentan igual al cerrar. */
  conCambios?: boolean;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  icon,
  wide,
  onConfirm,
  confirmLabel = 'Guardar',
  cancelLabel = 'Cancelar',
  danger,
  readOnly,
  footLeft,
  motivo,
  motivoAuto,
  isLoading,
  conCambios = false,
}) => {
  const id = React.useId();
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const [sucio, setSucio] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState(false);
  const [motivoValor, setMotivoValor] = useState('');
  const [motivoError, setMotivoError] = useState<string | null>(null);
  const [showConfirmDirty, setShowConfirmDirty] = useState(false);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Solo importa si hay acción de confirmar, no su identidad: un panel con campos controlados crea una función nueva en
  // cada render y el efecto de apertura (foco, «sin cambios») no debe repetirse por eso.
  const conConfirmar = Boolean(onConfirm);

  const placeholderMotivo = typeof motivo === 'string' ? motivo : 'Ej.: Lo pidió la empresa por el ticket TCK-0418.';

  const intentarCerrar = useCallback(() => {
    if (document.querySelector('.dlg-bg')) return;
    if ((sucio || conCambios) && !readOnly) {
      setShowConfirmDirty(true);
      return;
    }
    onClose();
  }, [sucio, conCambios, readOnly, onClose]);

  const handleConfirmDirty = useCallback((confirmado: boolean) => {
    setShowConfirmDirty(false);
    if (confirmado) {
      setSucio(false);
      onClose();
    }
  }, [onClose]);

  const handleBodyInput = useCallback(() => {
    if (!readOnly) setSucio(true);
  }, [readOnly]);

  const handleMotivoCambiar = useCallback((valor: string) => {
    setMotivoValor(valor);
    if (!sucio && !readOnly) setSucio(true);
  }, [sucio, readOnly]);

  const validarYConfirmar = useCallback(async () => {
    let ok = true;

    // 1. Required fields
    const requiredInputs = cuerpoRef.current?.querySelectorAll('[required]');
    requiredInputs?.forEach((input) => {
      const isCheckbox = (input as HTMLInputElement).type === 'checkbox';
      const bad = isCheckbox ? !(input as HTMLInputElement).checked : !String((input as HTMLInputElement).value).trim();
      input.classList.toggle('err', bad);
      if (bad) ok = false;
    });

    // 2. data-pattern fields
    const patternInputs = cuerpoRef.current?.querySelectorAll('[data-pattern]');
    patternInputs?.forEach((input) => {
      const value = (input as HTMLInputElement).value.trim();
      if (value) {
        const pattern = new RegExp((input as HTMLElement).dataset.pattern!);
        const bad = !pattern.test(value);
        input.classList.toggle('err', bad);
        if (bad) ok = false;
      }
    });

    // 3. Motivo validation
    let motivoRecortado = '';
    if (motivo) {
      motivoRecortado = motivoValor.trim();
      const bad = motivoRecortado.length < MOTIVO_MIN;
      setMotivoError(bad ? `Escribe el motivo: al menos ${MOTIVO_MIN} caracteres.` : null);
      if (bad) ok = false;
    }

    // 4. Show/hide general error
    if (!ok) {
      setErrorGeneral(true);
      const firstErr = cuerpoRef.current?.querySelector<HTMLElement>('.err');
      firstErr?.focus();
      return;
    }

    setErrorGeneral(false);

    // 5. Call onConfirm
    if (onConfirm) {
      const result = await onConfirm(motivoRecortado);
      if (result !== false) {
        onClose();
      }
    } else {
      onClose();
    }
  }, [motivo, motivoValor, onConfirm, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElement.current = document.activeElement as HTMLElement;
    document.body.classList.add('drw-open');
    setSucio(false);
    setErrorGeneral(false);
    setMotivoValor('');
    setMotivoError(null);

    const focusTimeout = setTimeout(() => {
      const focusable = cuerpoRef.current?.querySelector<HTMLElement>(
        'input:not([readonly]):not([type=hidden]), select, textarea'
      );
      if (focusable) {
        focusable.focus();
      } else if (!readOnly && conConfirmar) {
        const btn = document.querySelector('[data-drw="si"]') as HTMLElement;
        btn?.focus();
      } else {
        const btn = document.querySelector('[data-drw="no"]') as HTMLElement;
        btn?.focus();
      }
    }, 40);

    return () => {
      clearTimeout(focusTimeout);
      document.body.classList.remove('drw-open');
      previousActiveElement.current?.focus();
    };
  }, [isOpen, readOnly, conConfirmar]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!document.querySelector('.dlg-bg')) {
          intentarCerrar();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [intentarCerrar]);

  if (!isOpen) return null;

  const renderMotivo = () => {
    if (!motivo) return null;
    return (
      <CampoMotivo
        id={id + '-mot'}
        valor={motivoValor}
        onCambiar={handleMotivoCambiar}
        error={motivoError}
        motivoAuto={motivoAuto}
        placeholder={placeholderMotivo}
      />
    );
  };

  return (
    <>
      <div className="drw-bg" onClick={intentarCerrar} />
      <aside
        className={cn('drw', wide && 'wide', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
      >
        <div className="drw-h">
          {icon && <span className="drw-ico">{icon}</span>}
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id={id}>{title}</h3>
            {description && <div className="s">{description}</div>}
          </div>
          <button className="ibtn" aria-label="Cerrar panel" onClick={intentarCerrar}>
            <X />
          </button>
        </div>
        <div className="drw-b" ref={cuerpoRef} onInput={handleBodyInput} onChange={handleBodyInput}>
          {children}
          {renderMotivo()}
          <div className="ferr" hidden={!errorGeneral}>
            <CircleAlert className="i14" />Revisa los campos marcados.
          </div>
        </div>
        {(footer || footLeft || readOnly || onConfirm) && (
          <div className="drw-f">
            {footLeft && <div className="fl">{footLeft}</div>}
            <span className="sp" />
            {footer ? (
              footer
            ) : readOnly ? (
              <button type="button" className="btn" data-drw="no" onClick={intentarCerrar} disabled={isLoading}>
                <X className="i14" />Cerrar
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn"
                  data-drw="no"
                  onClick={intentarCerrar}
                  disabled={isLoading}
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  className={cn('btn', danger ? 'dgsolid' : 'wine')}
                  data-drw="si"
                  onClick={validarYConfirmar}
                  disabled={isLoading}
                >
                  {isLoading && <Save className="i14 animate-spin" />}
                  {!isLoading && danger && <Trash2 className="i14" />}
                  {!isLoading && !danger && <Save className="i14" />}
                  {confirmLabel}
                </button>
              </>
            )}
          </div>
        )}
      </aside>
      {showConfirmDirty && (
        <ConfirmDialog
          isOpen={showConfirmDirty}
          title="Tienes cambios sin guardar"
          description="Si cierras el panel, se pierden los datos que escribiste."
          confirmLabel="Descartar cambios"
          cancelLabel="Seguir editando"
          variant="danger"
          onConfirm={() => handleConfirmDirty(true)}
          onCancel={() => handleConfirmDirty(false)}
          icon={<NotebookPen />}
        />
      )}
    </>
  );
};