import React, { useEffect, useRef, useState } from 'react';
import { CircleAlert, MapPin, Search, X } from 'lucide-react';
import { sectorRepository } from '@/repositories';
import type { Sector } from '@/types';
import { getErrorMessage } from '@/lib/api';

const MOSTRAR = 8;
const ESPERA_MS = 300;

interface PickerSectoresProps {
  sectores: Sector[];
  onCambiar: (sectores: Sector[]) => void;
  /** Muestra «Agrega al menos un sector.» (M08-P01). */
  invalido?: boolean;
  id?: string;
}

/**
 * M08-P01 · Sectores de la empresa nueva (`[data-picker][data-multi]` del prototipo): se busca en el servidor
 * (`GET /catalogo/sectores`, con espera de 300 ms) y cada sector escogido queda como una etiqueta que se puede quitar.
 * Teclado: flechas para moverse, Enter para escoger y Escape para cerrar.
 */
export const PickerSectores: React.FC<PickerSectoresProps> = ({ sectores, onCambiar, invalido = false, id = 'ps-sectores' }) => {
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState<Sector[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(0);
  const [intento, setIntento] = useState(0);
  const solicitud = useRef(0);
  const entrada = useRef<HTMLInputElement>(null);
  const cierre = useRef<number>();

  useEffect(() => () => window.clearTimeout(cierre.current), []);

  useEffect(() => {
    if (!abierto) return;
    const n = ++solicitud.current;
    const espera = window.setTimeout(
      () => {
        setError(null);
        sectorRepository
          .buscar({ q: q.trim() })
          .then((lista) => {
            if (n === solicitud.current) setResultados(lista.filter((s) => !sectores.some((e) => e.id === s.id)).slice(0, MOSTRAR));
          })
          .catch((err) => {
            if (n === solicitud.current) setError(err);
          });
      },
      q.trim() === '' ? 0 : ESPERA_MS
    );
    return () => window.clearTimeout(espera);
  }, [q, abierto, intento, sectores]);

  const cerrarConDemora = () => {
    window.clearTimeout(cierre.current);
    cierre.current = window.setTimeout(() => setAbierto(false), 120);
  };

  const escoger = (sector: Sector) => {
    if (!sectores.some((s) => s.id === sector.id)) onCambiar([...sectores, sector]);
    setQ('');
    setAbierto(false);
    setIndice(0);
    entrada.current?.focus();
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
      if (abierto) e.stopPropagation();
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
    <>
      <div className="search" style={{ flex: 'none', minWidth: 0, width: '100%' }}>
        <Search className="i14" />
        <input
          ref={entrada}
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
          }}
          onFocus={() => setAbierto(true)}
          onBlur={cerrarConDemora}
          onKeyDown={alTeclear}
        />
        <div className={`menu${abierto ? ' open' : ''}`} role="listbox" style={{ left: 0, right: 0, maxHeight: 220, overflow: 'auto' }}>
          {opciones()}
        </div>
      </div>
      <div className="chips" style={{ marginTop: 8 }} aria-label="Sectores escogidos">
        {sectores.map((s) => (
          <span key={s.id} className="chip">
            <MapPin className="i14" />
            {s.name} · {s.province}
            <button type="button" className="eye" aria-label={`Quitar ${s.name}`} onClick={() => onCambiar(sectores.filter((e) => e.id !== s.id))}>
              <X className="i14" />
            </button>
          </span>
        ))}
      </div>
      {invalido && (
        <div className="ferr" role="alert">
          <CircleAlert className="i14" />
          Agrega al menos un sector.
        </div>
      )}
    </>
  );
};
