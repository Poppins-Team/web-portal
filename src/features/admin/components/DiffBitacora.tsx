import React from 'react';
import { ArrowRight } from 'lucide-react';

/** El valor como objeto de campos; `null` si es texto suelto, un número, una lista o JSON roto. */
function campos(valor: string | null): Record<string, unknown> | null {
  if (!valor) return {};
  try {
    const leido: unknown = JSON.parse(valor);
    return leido !== null && typeof leido === 'object' && !Array.isArray(leido) ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const texto = (v: unknown): string => (v === null || v === undefined || v === '' ? 'vacío' : typeof v === 'object' ? JSON.stringify(v) : String(v));

/** M14 · «Antes y después»: un renglón por campo cambiado; lo que no trae campos se muestra como «antes → después». */
export const DiffBitacora: React.FC<{ antes: string | null; despues: string | null }> = ({ antes, despues }) => {
  const a = campos(antes);
  const d = campos(despues);
  if (!a || !d) {
    return (
      <>
        {antes || '—'} <ArrowRight className="i14" style={{ display: 'inline', verticalAlign: '-2px' }} /> {despues || '—'}
      </>
    );
  }
  const claves = [...new Set([...Object.keys(a), ...Object.keys(d)])];
  if (claves.length === 0) return <span className="faint">—</span>;
  return (
    <div className="diff">
      {claves.map((clave) => (
        <div key={clave}>
          <b>{clave}</b>:{' '}
          {clave in a && (
            <>
              <s>{texto(a[clave])}</s> <ArrowRight className="i14" />{' '}
            </>
          )}
          {texto(d[clave])}
        </div>
      ))}
    </div>
  );
};
