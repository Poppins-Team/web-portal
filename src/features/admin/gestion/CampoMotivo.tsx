import React from 'react';
import { estiloCampo } from '../components/Lista';
import { MOTIVO_MAX } from './motivo';

interface CampoMotivoProps {
  id: string;
  valor: string;
  onCambiar: (valor: string) => void;
  error?: string | null;
}

/** Motivo obligatorio de toda escritura del backoffice, con contador de caracteres (§3.2). */
export const CampoMotivo: React.FC<CampoMotivoProps> = ({ id, valor, onCambiar, error }) => {
  const largo = valor.trim().length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label htmlFor={id} style={{ fontSize: 12, fontWeight: 600 }}>
        Motivo
      </label>
      <textarea
        id={id}
        value={valor}
        rows={3}
        onChange={(e) => onCambiar(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-contador${error ? ` ${id}-error` : ''}`}
        style={{ ...estiloCampo, resize: 'vertical', borderColor: error ? '#c0392b' : undefined }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11 }}>
        <span className="proto-muted">Queda en la bitácora junto con tu nombre.</span>
        <span id={`${id}-contador`} style={{ color: largo > MOTIVO_MAX ? '#c0392b' : 'var(--sub)', whiteSpace: 'nowrap' }}>
          {largo} de {MOTIVO_MAX}
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} style={{ fontSize: 11.5, color: '#c0392b', margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
};
