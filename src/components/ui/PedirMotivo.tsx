import React, { useState, useEffect } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { NotebookPen, CircleAlert } from "lucide-react";
import { MOTIVO_MIN } from "@/features/admin/gestion/motivo";
import { cn } from "@/utils/cn";

interface PedirMotivoProps {
  isOpen: boolean;
  accion: string;
  /** Línea aparte, bajo el texto, con lo que hará el cambio. */
  efecto?: string;
  /** Dónde queda el motivo. */
  bitacora?: string;
  onGuardar: (motivo: string) => void;
  onCancelar: () => void;
}

export const PedirMotivo: React.FC<PedirMotivoProps> = ({
  isOpen,
  accion,
  efecto,
  bitacora = "la bitácora de la empresa",
  onGuardar,
  onCancelar,
}) => {
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = React.useId();

  useEffect(() => {
    if (isOpen) {
      setTexto("");
      setError(null);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    const recortado = texto.trim();
    if (recortado.length < MOTIVO_MIN) {
      setError(`Escribe el motivo: al menos ${MOTIVO_MIN} caracteres.`);
      return;
    }
    onGuardar(recortado);
  };

  if (!isOpen) return null;

  return (
    <ConfirmDialog
      isOpen={isOpen}
      icon={<NotebookPen />}
      variant="primary"
      title="Motivo del cambio"
      description={
        <>
          {`${accion}. El motivo queda en ${bitacora} junto a tu nombre.`}
          {efecto && <span style={{ display: 'block', marginTop: 6 }}>{efecto}</span>}
        </>
      }
      confirmLabel="Guardar con este motivo"
      onConfirm={handleConfirm}
      onCancel={onCancelar}
      children={
        <div className="field">
          <label htmlFor={id}>
            Motivo <span className="req">*</span>
          </label>
          <textarea
            id={id}
            className={cn("inp", error && "err")}
            rows={3}
            maxLength={500}
            placeholder="Ej.: La empresa pidió actualizar su teléfono por soporte (TCK-0418)."
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          {error && (
            <div className="ferr">
              <CircleAlert className="i14" /> {error}
            </div>
          )}
        </div>
      }
    />
  );
};
