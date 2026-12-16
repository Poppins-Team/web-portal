import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { sectorRepository } from '@/repositories';
import type { Sector } from '@/types';
import { getErrorMessage } from '@/lib/api';

const MOSTRAR = 8;
const ESPERA_MS = 300;

interface SelectorZonasProps {
  zonas: Sector[];
  onCambiar: (zonas: Sector[]) => void;
}

/**
 * Selector de zonas de cobertura (M01-3, modo data-multi).
 * Busca sectores en el servidor (GET /catalogo/sectores) con debounce de 300 ms.
 * Permite elegir hasta 8 opciones; los sectores ya elegidos no se repiten.
 * Teclado: ArrowDown/ArrowUp mueven selección, Enter elige, Escape cierra.
 */
export const SelectorZonas: React.FC<SelectorZonasProps> = ({ zonas, onCambiar }) => {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState<Sector[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [abierto, setAbierto] = useState(false);
  const [idx, setIdx] = useState(0);
  const [intento, setIntento] = useState(0);
  const solicitud = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const cierreRef = useRef<number>();

  useEffect(() => () => window.clearTimeout(cierreRef.current), []);

  // Cerrar menú con demora
  const cerrarConDemora = () => {
    if (cierreRef.current) window.clearTimeout(cierreRef.current);
    cierreRef.current = window.setTimeout(() => setAbierto(false), 120);
  };

  // Buscar sectores al enfocar o escribir
  useEffect(() => {
    if (!abierto) return;
    const n = ++solicitud.current;
    const temporizador = setTimeout(() => {
      setError(null);
      sectorRepository
        .buscar({ q: q.trim() })
        .then((lista) => {
          if (n !== solicitud.current) return;
          setResultados(lista.slice(0, MOSTRAR));
        })
        .catch((err) => {
          if (n === solicitud.current) setError(err);
        });
    }, q.trim() === '' ? 0 : ESPERA_MS);
    return () => clearTimeout(temporizador);
  }, [q, abierto, intento]);

  // Teclado
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = resultados ?? [];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[idx]) elegir(items[idx]);
    } else if (e.key === 'Escape') {
      setAbierto(false);
    }
  };

  const elegir = (sector: Sector) => {
    if (!zonas.some((z) => z.id === sector.id)) {
      onCambiar([...zonas, sector]);
    }
    setQ('');
    setAbierto(false);
    setIdx(0);
    inputRef.current?.focus();
  };

  const quitar = (sectorId: string) => {
    onCambiar(zonas.filter((z) => z.id !== sectorId));
  };

  // Render opciones
  const renderOpciones = () => {
    if (error) {
      return (
        <div style={{ padding: 14 }}>
          <div className="empty" style={{ padding: 0, marginBottom: 8 }}>
            {getErrorMessage(error, 'No se pudo cargar la lista de sectores.')}
          </div>
          <button type="button" className="llink" onClick={() => setIntento((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      );
    }
    if (resultados === null) {
      return <div className="empty" style={{ padding: 14 }}>Cargando sectores…</div>;
    }
    const items = resultados;
    if (items.length === 0) {
      return <div className="empty" style={{ padding: 14 }}>Ese sector no está en la lista.</div>;
    }
    return items.map((s, i) => (
      <a
        key={s.id}
        href="#"
        role="option"
        onMouseDown={(e) => {
          e.preventDefault();
          elegir(s);
        }}
        style={{ background: i === idx ? 'var(--soft)' : undefined }}
      >
        <MapPin className="i14" />
        <span>
          {s.name} <span className="muted">· {s.province}</span>
        </span>
      </a>
    ));
  };

  return (
    <>
      <div className="lf">
        <div className="inpw" style={{ position: 'relative' }}>
          <Search className="i14" />
          <input
            ref={inputRef}
            placeholder="Escribe el sector: Naco, Los Mina…"
            aria-label="Buscar sector"
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onFocus={() => setAbierto(true)}
            onBlur={cerrarConDemora}
            onKeyDown={handleKeyDown}
          />
          <div
            className={'menu' + (abierto ? ' open' : '')}
            style={{ left: 0, right: 0, top: 'calc(100% + 4px)', maxHeight: 220, overflow: 'auto' }}
          >
            {renderOpciones()}
          </div>
        </div>
      </div>
      <div className="chips" id="reg-zonas" style={{ margin: '-4px 0 6px' }}>
        {zonas.map((z) => (
          <span key={z.id} className="chip">
            <MapPin className="i14" />
            {z.name} · {z.province}
            <button
              type="button"
              className="eye"
              aria-label={'Quitar ' + z.name}
              onClick={() => quitar(z.id)}
            >
              <X className="i14" />
            </button>
          </span>
        ))}
      </div>
    </>
  );
};