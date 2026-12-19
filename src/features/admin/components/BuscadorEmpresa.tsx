import React, { useEffect, useRef, useState } from 'react';
import { Building2, Search, X } from 'lucide-react';
import { normalizar } from '@/utils/formato';
import { cn } from '@/utils/cn';

const MOSTRAR = 8;

interface BuscadorEmpresaProps {
  /** Todas las empresas como `[id, nombre]`. */
  empresas: Array<[string, string]>;
  /** Id de la empresa escogida (`''` = ninguna). */
  valor: string;
  onCambiar: (idEmpresa: string) => void;
  cargando?: boolean;
  error?: unknown;
  onReintentar?: () => void;
}

/**
 * Barra de búsqueda de una empresa por su nombre (sin tildes ni mayúsculas), con el mismo aspecto que `Buscador`: lupa, atajo `/` y botón
 * para limpiar. Las sugerencias salen de la lista ya cargada, así que escribir no consulta al servidor. Teclado: flechas, Enter y Escape.
 */
export const BuscadorEmpresa: React.FC<BuscadorEmpresaProps> = ({ empresas, valor, onCambiar, cargando, error, onReintentar }) => {
  const elegida = empresas.find(([id]) => id === valor)?.[1] ?? '';
  /** Lo que se está escribiendo; `null` = el campo muestra la empresa escogida. */
  const [texto, setTexto] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const idLista = React.useId();

  useEffect(() => {
    setTexto(null);
  }, [valor]);

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      const activo = document.activeElement;
      const escribiendo = activo instanceof HTMLInputElement || activo instanceof HTMLTextAreaElement || activo instanceof HTMLSelectElement;
      if (e.key === '/' && !escribiendo) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, []);

  const buscado = normalizar(texto ?? '').trim();
  const coincidencias = buscado ? empresas.filter(([, nombre]) => normalizar(nombre).includes(buscado)).slice(0, MOSTRAR) : [];
  const desplegado = abierto && buscado !== '';
  const contenido = texto ?? elegida;

  const escoger = (id: string) => {
    setTexto(null);
    setAbierto(false);
    onCambiar(id);
  };

  const limpiar = () => {
    setTexto(null);
    setAbierto(false);
    if (valor) onCambiar('');
    inputRef.current?.focus();
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndice((i) => Math.min(i + 1, Math.max(coincidencias.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (desplegado && coincidencias[indice]) escoger(coincidencias[indice][0]);
    } else if (e.key === 'Escape') {
      setTexto(null);
      setAbierto(false);
    }
  };

  const sugerencias = () => {
    if (error) {
      return (
        <div style={{ padding: 14 }}>
          <div style={{ marginBottom: 8 }}>No se pudo cargar la lista de empresas.</div>
          <button type="button" className="llink" onMouseDown={(e) => e.preventDefault()} onClick={onReintentar}>
            Reintentar
          </button>
        </div>
      );
    }
    if (cargando) return <div className="muted" style={{ padding: 14 }}>Cargando empresas…</div>;
    if (coincidencias.length === 0) return <div className="muted" style={{ padding: 14 }}>Ninguna empresa con ese nombre.</div>;
    return coincidencias.map(([id, nombre], i) => (
      <a
        key={id}
        href="#"
        role="option"
        aria-selected={i === indice}
        onMouseDown={(e) => {
          e.preventDefault();
          escoger(id);
        }}
        onClick={(e) => e.preventDefault()}
        style={{ background: i === indice ? 'var(--soft)' : undefined }}
      >
        <Building2 className="i14" />
        {nombre}
      </a>
    ));
  };

  return (
    <div className={cn('search', contenido && 'has')}>
      <Search className="i14" />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Buscar empresa"
        aria-expanded={desplegado}
        aria-controls={idLista}
        placeholder="Nombre de la empresa…"
        autoComplete="off"
        value={contenido}
        onChange={(e) => {
          setTexto(e.target.value);
          setIndice(0);
          setAbierto(true);
          if (e.target.value === '' && valor) onCambiar('');
        }}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          setTexto(null);
          setAbierto(false);
        }}
        onKeyDown={alTeclear}
      />
      <span className="kbd">/</span>
      <button type="button" className="clear" aria-label="Limpiar búsqueda" onClick={limpiar}>
        <X className="i14" />
      </button>
      <div id={idLista} className={cn('menu', desplegado && 'open')} role="listbox" style={{ left: 0, right: 0, maxHeight: 260, overflow: 'auto' }}>
        {desplegado && sugerencias()}
      </div>
    </div>
  );
};
