import React, { useEffect, useRef, useState } from 'react';
import { estiloCampo } from './Lista';

/** D-2: la búsqueda espera 300 ms sin teclear y necesita al menos 2 caracteres (o vacío para quitarla). */
const ESPERA_BUSQUEDA_MS = 300;
const MINIMO_BUSQUEDA = 2;

interface CampoBusquedaProps {
  valor: string;
  onCambiar: (valor: string | undefined) => void;
  placeholder: string;
  etiqueta?: string;
  ancho?: number;
}

/** Campo de búsqueda conectado a la URL (`q` o `codigo`); el filtro lo aplica el servidor. */
export function CampoBusqueda({ valor, onCambiar, placeholder, etiqueta, ancho = 240 }: CampoBusquedaProps) {
  const [texto, setTexto] = useState(valor);
  const onCambiarRef = useRef(onCambiar);
  onCambiarRef.current = onCambiar;
  const ultimo = useRef(valor);

  useEffect(() => {
    setTexto(valor);
    ultimo.current = valor;
  }, [valor]);

  useEffect(() => {
    const limpio = texto.trim();
    if (limpio === ultimo.current) return;
    if (limpio.length > 0 && limpio.length < MINIMO_BUSQUEDA) return;
    const t = setTimeout(() => {
      ultimo.current = limpio;
      onCambiarRef.current(limpio || undefined);
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(t);
  }, [texto]);

  const corto = texto.trim().length > 0 && texto.trim().length < MINIMO_BUSQUEDA;
  return (
    <div className="busqueda-legacy" style={{ width: ancho }} title={corto ? `Escribe al menos ${MINIMO_BUSQUEDA} caracteres` : undefined}>
      <span aria-hidden>🔎</span>
      <input
        type="search"
        placeholder={placeholder}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-label={etiqueta ?? placeholder}
      />
    </div>
  );
}

export interface OpcionOrden {
  valor: string;
  etiqueta: string;
}

interface SelectorOrdenProps {
  opciones: OpcionOrden[];
  orden: string;
  direccion: string;
  onCambiar: (cambios: { orden?: string; direccion?: string }) => void;
}

/** Orden del servidor (D-1 de la ORDEN-CC-BACKEND-2): campo de la lista blanca y dirección; por defecto, descendente. */
export function SelectorOrden({ opciones, orden, direccion, onCambiar }: SelectorOrdenProps) {
  return (
    <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      Ordenar por
      <select
        aria-label="Ordenar por"
        value={orden}
        onChange={(e) => onCambiar({ orden: e.target.value || undefined })}
        style={{ ...estiloCampo, width: 'auto' }}
      >
        <option value="">Predeterminado</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
      <select
        aria-label="Dirección del orden"
        value={direccion || 'desc'}
        onChange={(e) => onCambiar({ direccion: e.target.value === 'desc' ? undefined : e.target.value })}
        style={{ ...estiloCampo, width: 'auto' }}
      >
        <option value="desc">Descendente</option>
        <option value="asc">Ascendente</option>
      </select>
    </label>
  );
}

interface RangoFechasProps {
  desde: string;
  hasta: string;
  onCambiar: (cambios: { desde?: string; hasta?: string }) => void;
}

/** Desde y hasta (ambos días incluidos para la persona; el servicio ajusta el "hasta" del servidor). */
export function RangoFechas({ desde, hasta, onCambiar }: RangoFechasProps) {
  return (
    <>
      <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        Desde
        <input type="date" aria-label="Desde" value={desde} onChange={(e) => onCambiar({ desde: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
      </label>
      <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        Hasta
        <input type="date" aria-label="Hasta" value={hasta} onChange={(e) => onCambiar({ hasta: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
      </label>
    </>
  );
}

interface FiltroSelectProps {
  etiqueta: string;
  valor: string;
  opciones: { valor: string; etiqueta: string }[];
  onCambiar: (valor: string | undefined) => void;
  todos?: string;
}

/** Lista desplegable de un filtro del servidor (tipo, nivel, calificación…). */
export function FiltroSelect({ etiqueta, valor, opciones, onCambiar, todos = 'Todos' }: FiltroSelectProps) {
  return (
    <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {etiqueta}
      <select aria-label={etiqueta} value={valor} onChange={(e) => onCambiar(e.target.value || undefined)} style={{ ...estiloCampo, width: 'auto' }}>
        <option value="">{todos}</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
    </label>
  );
}

interface FiltroActivoProps {
  etiqueta: string;
  onQuitar: () => void;
}

/** Filtro por un registro concreto (empresa, personal, cliente) que llegó desde otro detalle. */
export function FiltroActivo({ etiqueta, onQuitar }: FiltroActivoProps) {
  return (
    <button className="tbtn" onClick={onQuitar}>
      {etiqueta} ✕
    </button>
  );
}
