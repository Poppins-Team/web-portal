import React, { useEffect, useRef } from 'react';
import { Button } from './Button';
import { TriangleAlert, Info, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  /** Texto del diálogo; puede llevar una parte en negrita (como «Tiene 3 reservas asignadas.»). */
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
  icon?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'primary',
  isLoading = false,
  onConfirm,
  onCancel,
  children,
  icon,
}) => {
  const idTitulo = React.useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElement.current = document.activeElement as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('drw-open');

    const focusTimeout = setTimeout(() => {
      const dialog = dialogRef.current;
      if (dialog) {
        const focusable = dialog.querySelector<HTMLElement>(
          'textarea, input:not([readonly]):not([type=hidden]), select, [data-dlg="si"]'
        );
        focusable?.focus();
      }
    }, 30);

    return () => {
      clearTimeout(focusTimeout);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('drw-open');
      previousActiveElement.current?.focus();
    };
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const danger = variant === 'danger';
  const defaultIcon = icon ?? (danger ? <TriangleAlert /> : <Info />);

  return (
    <div
      className="dlg-bg"
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onCancel();
      }}
      ref={dialogRef}
    >
      <div className="dlg">
        <div className="dh">
          <div className={cn('ico', danger ? 'dg' : 'pr')}>{defaultIcon}</div>
          <div>
            <h4 id={idTitulo}>{title}</h4>
            <p>{description}</p>
          </div>
        </div>
        {children && <div className="db">{children}</div>}
        <div className="df">
          <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'wine' : 'primary'}
            onClick={onConfirm}
            disabled={isLoading}
            style={danger ? { background: 'var(--bad)', borderColor: 'var(--bad)' } : undefined}
          >
            {isLoading && <Loader2 className="i14 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};