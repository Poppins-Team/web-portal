import React, { useId, useState } from 'react';
import { adminCompanyRepo, adminUserRepo } from '../services';
import { estiloCampo, mensajeError } from '../components/Lista';

/** Qué se busca: una cuenta de ese rol (`GET /admin/cuentas`) o una empresa (`GET /admin/empresas`). */
export type TipoBusqueda = 'hogar' | 'responsable' | 'personal' | 'empresa';

export interface Encontrado {
  id: string;
  nombre: string;
  /** Correo y empresa de la cuenta, o el estado de la empresa. */
  detalle: string;
  /** La empresa de un responsable o de una trabajadora. */
  idEmpresa: string | null;
}

const SUSTANTIVO: Record<TipoBusqueda, string> = {
  hogar: 'el hogar',
  responsable: 'el responsable',
  personal: 'la trabajadora',
  empresa: 'la empresa',
};

const VACIO: Record<TipoBusqueda, string> = {
  hogar: 'No hay hogares con esa búsqueda.',
  responsable: 'No hay responsables con esa búsqueda.',
  personal: 'No hay personal con esa búsqueda.',
  empresa: 'No hay empresas con esa búsqueda.',
};

interface Props {
  tipo: TipoBusqueda;
  valor: Encontrado | null;
  onEscoger: (e: Encontrado | null) => void;
}

/**
 * Búsqueda del servidor para escoger a quién va un ticket o un aviso (Y7). Nada se filtra en el navegador: el texto va
 * como `q` y se muestran los primeros 10.
 */
export const BuscarDestinatario: React.FC<Props> = ({ tipo, valor, onEscoger }) => {
  const nombreGrupo = useId();
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<Encontrado[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = async () => {
    setBuscando(true);
    setError(null);
    try {
      const q = texto.trim() || undefined;
      if (tipo === 'empresa') {
        const res = await adminCompanyRepo.list({ q, limite: 10 });
        setResultados(res.items.map((e) => ({ id: e.id, nombre: e.name, detalle: e.rnc ? `RNC ${e.rnc}` : '', idEmpresa: e.id })));
      } else {
        const res = await adminUserRepo.list({ rol: tipo, q, limite: 10 });
        setResultados(
          res.items.map((c) => ({
            id: c.id,
            nombre: c.name,
            detalle: [c.email, c.companyName].filter(Boolean).join(' · '),
            idEmpresa: c.companyId,
          }))
        );
      }
    } catch (err) {
      setError(mensajeError(err, 'No se pudo buscar.'));
    } finally {
      setBuscando(false);
    }
  };

  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Busca {SUSTANTIVO[tipo]}</legend>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          aria-label={`Buscar ${SUSTANTIVO[tipo]}`}
          placeholder={tipo === 'empresa' ? 'Nombre, RNC o correo…' : 'Nombre o correo…'}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void buscar();
            }
          }}
          style={{ ...estiloCampo, flex: 1, width: 'auto' }}
        />
        <button type="button" className="tbtn" onClick={() => void buscar()} disabled={buscando}>
          {buscando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>
      {error && (
        <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
          {error}
        </p>
      )}
      {resultados?.length === 0 && <span className="proto-muted" style={{ fontSize: 12 }}>{VACIO[tipo]}</span>}
      {resultados?.map((r) => (
        <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <input type="radio" name={nombreGrupo} checked={valor?.id === r.id} onChange={() => onEscoger(r)} />
          <span>
            <b>{r.nombre}</b>
            {r.detalle && <span className="proto-muted"> · {r.detalle}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
};
