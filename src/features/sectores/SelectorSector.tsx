import React, { useEffect, useRef, useState } from 'react';
import { sectorRepository } from '@/repositories';
import type { Sector } from '@/types';
import { getErrorMessage } from '@/lib/api';

const campo: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 10,
  border: '1px solid var(--line, #EBDCDC)',
  font: 'inherit',
  fontSize: 13,
  background: '#fff',
  minWidth: 0,
};

/** Cuántos resultados se muestran; con más, se pide afinar la búsqueda (la lista la filtra el servidor). */
const MOSTRAR = 12;
const ESPERA_MS = 300;

interface SelectorSectorProps {
  /** `id` del campo de búsqueda (para el `label` de afuera o el propio). */
  id: string;
  /** Texto visible del campo; sin él, se espera un `label` afuera con `htmlFor={id}`. */
  etiqueta?: string;
  valor: Sector | null;
  onCambiar: (sector: Sector | null) => void;
  /** Sectores ya escogidos: se muestran, pero no se pueden volver a escoger. */
  ocupados?: string[];
  invalido?: boolean;
  describedBy?: string;
}

/**
 * Selector de sectores (DEC-08, ORDEN-ALAN-WEB-5 Y2): búsqueda por nombre y filtro por provincia, los dos en el
 * servidor (`GET /catalogo/sectores?q&provincia`). Reemplaza el texto libre de las zonas: solo se puede escoger un
 * sector de la lista.
 */
export const SelectorSector: React.FC<SelectorSectorProps> = ({ id, etiqueta, valor, onCambiar, ocupados = [], invalido, describedBy }) => {
  const [q, setQ] = useState('');
  const [provincia, setProvincia] = useState('');
  const [provincias, setProvincias] = useState<string[]>([]);
  const [resultados, setResultados] = useState<Sector[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);
  const solicitud = useRef(0);

  useEffect(() => {
    if (valor) return;
    const n = ++solicitud.current;
    const sinFiltros = q.trim() === '' && provincia === '';
    const temporizador = setTimeout(
      () => {
        sectorRepository
          .buscar({ q, provincia })
          .then((lista) => {
            if (n !== solicitud.current) return;
            setResultados(lista);
            setError(null);
            // Las provincias del filtro salen de la lista completa (la primera consulta, sin filtros).
            if (sinFiltros) setProvincias([...new Set(lista.map((s) => s.province))].sort((a, b) => a.localeCompare(b, 'es')));
          })
          .catch((err) => {
            if (n === solicitud.current) setError(err);
          });
      },
      sinFiltros ? 0 : ESPERA_MS
    );
    return () => clearTimeout(temporizador);
  }, [q, provincia, valor, intento]);

  if (valor) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {etiqueta && (
          <span id={`${id}-etiqueta`} style={{ fontSize: 12, fontWeight: 600 }}>
            {etiqueta}:
          </span>
        )}
        <output id={id} aria-describedby={describedBy} style={{ fontSize: 13, fontWeight: 600 }}>
          {valor.province ? `${valor.name} · ${valor.province}` : valor.name}
        </output>
        <button type="button" className="tbtn" onClick={() => onCambiar(null)}>
          Cambiar sector
        </button>
      </div>
    );
  }

  const visibles = resultados?.slice(0, MOSTRAR) ?? [];
  const resto = (resultados?.length ?? 0) - visibles.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {etiqueta && (
        <label htmlFor={id} style={{ fontSize: 12, fontWeight: 600 }}>
          {etiqueta}
        </label>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          id={id}
          type="search"
          value={q}
          maxLength={100}
          placeholder="Busca el sector (p. ej. Naco)"
          onChange={(e) => setQ(e.target.value)}
          aria-invalid={invalido ? true : undefined}
          aria-describedby={describedBy}
          style={{ ...campo, flex: 2, borderColor: invalido ? '#c0392b' : undefined }}
        />
        <select aria-label="Provincia del sector" value={provincia} onChange={(e) => setProvincia(e.target.value)} style={{ ...campo, flex: 1 }}>
          <option value="">Todas las provincias</option>
          {provincias.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <div role="alert" style={{ fontSize: 12, color: '#a8071a' }}>
          {getErrorMessage(error, 'No se pudo cargar la lista de sectores.')}{' '}
          <button type="button" className="tbtn" onClick={() => setIntento((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      ) : resultados === null ? (
        <div className="proto-muted" style={{ fontSize: 12 }}>
          Cargando sectores…
        </div>
      ) : resultados.length === 0 ? (
        <div className="proto-muted" style={{ fontSize: 12 }}>
          No hay sectores con esa búsqueda. Si falta el tuyo, pídelo a soporte de Poppins.
        </div>
      ) : (
        <ul aria-label="Sectores encontrados" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {visibles.map((s) => {
            const ocupado = ocupados.includes(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className="tbtn"
                  disabled={ocupado}
                  title={ocupado ? 'Ya está en la lista' : undefined}
                  onClick={() => onCambiar(s)}
                >
                  {s.name} · {s.province}
                  {ocupado ? ' (ya agregado)' : ''}
                </button>
              </li>
            );
          })}
          {resto > 0 && (
            <li className="proto-muted" style={{ fontSize: 12, alignSelf: 'center' }}>
              y {resto} más: escribe para afinar la búsqueda.
            </li>
          )}
        </ul>
      )}
    </div>
  );
};
