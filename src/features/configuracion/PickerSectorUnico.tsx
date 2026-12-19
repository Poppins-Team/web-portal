import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { sectorRepository } from '@/repositories';
import type { Sector } from '@/types';
import { getErrorMessage } from '@/lib/api';

const MOSTRAR = 8;
const ESPERA_MS = 300;

interface PickerSectorUnicoProps {
  valor: Sector | null;
  onCambiar: (sector: Sector | null) => void;
  id?: string;
}

/**
 * M15-V07 · Selector de un sector (`[data-picker]` del prototipo): se busca en el servidor (`GET /catalogo/sectores`, con espera de 300 ms) y
 * al escoger uno queda su nombre en el campo; si se vuelve a escribir, se pierde la selección. Teclado: flechas, Enter y Escape.
 */
export const PickerSectorUnico: React.FC<PickerSectorUnicoProps> = ({ valor, onCambiar, id = 'zona-sector' }) => {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState<Sector[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(0);
  const [intento, setIntento] = useState(0);
  const solicitud = useRef(0);
  const cierre = useRef<number>();

  useEffect(() => () => window.clearTimeout(cierre.current), []);

  useEffect(() => {
    if (!abierto || valor) return;
    const n = ++solicitud.current;
    const espera = window.setTimeout(
      () => {
        setError(null);
        sectorRepository
          .buscar({ q: q.trim() })
          .then((lista) => {
            if (n === solicitud.current) setResultados(lista.slice(0, MOSTRAR));
          })
          .catch((err) => {
            if (n === solicitud.current) setError(err);
          });
      },
      q.trim() === '' ? 0 : ESPERA_MS
    );
    return () => window.clearTimeout(espera);
  }, [q, abierto, intento, valor]);

  const escoger = (sector: Sector) => {
    onCambiar(sector);
    setQ(`${sector.name} · ${sector.province}`);
    setAbierto(false);
    setIndice(0);
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    const items = resultados ?? [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAbierto(true);
      setIndice((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (abierto && items[indice]) escoger(items[indice]);
    } else if (e.key === 'Escape') {
      setAbierto(false);
    }
  };

  const opciones = () => {
    if (error) {
      return (
        <div style={{ padding: 14 }}>
          <div className="empty" style={{ padding: 0, marginBottom: 8 }}>
            {getErrorMessage(error, 'No se pudo cargar la lista de sectores.')}
          </div>
          <button type="button" className="llink" onMouseDown={(e) => e.preventDefault()} onClick={() => setIntento((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      );
    }
    if (resultados === null) return <div className="empty" style={{ padding: 14 }}>Cargando sectores…</div>;
    if (resultados.length === 0) return <div className="empty" style={{ padding: 14 }}>Ese sector no está en la lista.</div>;
    return resultados.map((s, i) => (
      <a
        key={s.id}
        href="#"
        role="option"
        aria-selected={i === indice}
        onMouseDown={(e) => {
          e.preventDefault();
          escoger(s);
        }}
        onClick={(e) => e.preventDefault()}
        style={{ background: i === indice ? 'var(--soft)' : undefined }}
      >
        <MapPin className="i14" />
        <span>
          {s.name} <span className="muted">· {s.province}</span>
        </span>
      </a>
    ));
  };

  return (
    <div className="search" style={{ flex: 'none', minWidth: 0, width: '100%' }}>
      <Search className="i14" />
      <input
        id={id}
        className="inp"
        style={{ paddingLeft: 34 }}
        placeholder="Escribe el sector: Naco, Los Mina…"
        aria-label="Buscar sector"
        autoComplete="off"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setIndice(0);
          setAbierto(true);
          if (valor) onCambiar(null);
        }}
        onFocus={() => setAbierto(true)}
        onBlur={() => {
          window.clearTimeout(cierre.current);
          cierre.current = window.setTimeout(() => setAbierto(false), 120);
        }}
        onKeyDown={alTeclear}
      />
      <div className={`menu${abierto && !valor ? ' open' : ''}`} role="listbox" style={{ left: 0, right: 0, maxHeight: 220, overflow: 'auto' }}>
        {opciones()}
      </div>
    </div>
  );
};
