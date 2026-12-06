import React from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { ApiError, getErrorMessage } from '@/lib/api';
import type { Page } from '../types';

/** Estilo de los campos de formulario del backoffice. */
export const estiloCampo: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 10,
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: 12.5,
  background: '#fff',
};

/** Texto de un error de la API; el 403 se explica en lugar de mostrarse como falla genérica. */
export function mensajeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status === 403) {
    return 'Tu nivel de acceso no permite consultar esta información.';
  }
  return getErrorMessage(error, fallback);
}

interface ChipsProps<V extends string> {
  opciones: { valor: V; etiqueta: string }[];
  valor: V;
  onCambiar: (valor: V) => void;
}

/** Chips de filtro (el filtro lo aplica el servidor). */
export function Chips<V extends string>({ opciones, valor, onCambiar }: ChipsProps<V>) {
  return (
    <>
      {opciones.map((o) => (
        <div
          key={o.valor}
          className={`fchip ${valor === o.valor ? 'on' : ''}`}
          onClick={() => onCambiar(o.valor)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onCambiar(o.valor)}
        >
          {o.etiqueta}
        </div>
      ))}
    </>
  );
}

interface EstadoListaProps<T> {
  data: Page<T> | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  fallback: string;
  vacio: string;
  /** Si es true, el contenido se muestra aunque no haya filas (el vacío lo pinta quien llama). */
  children: (items: T[]) => React.ReactNode;
  onPagina: (pagina: number) => void;
}

/**
 * Cuerpo estándar de una lista de servidor: carga, error visible con reintento, vacío y paginador.
 * Nunca convierte un error de la API en una lista vacía.
 */
export function EstadoLista<T>({ data, loading, error, onRetry, fallback, vacio, children, onPagina }: EstadoListaProps<T>) {
  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (error || !data) return <ErrorState message={mensajeError(error, fallback)} onRetry={onRetry} />;
  return (
    <>
      {data.items.length === 0 ? (
        <p className="proto-muted" style={{ textAlign: 'center', padding: '28px 12px' }}>
          {vacio}
        </p>
      ) : (
        children(data.items)
      )}
      <Paginador pagina={data.page} limite={data.limit} total={data.total} onCambiar={onPagina} disabled={loading} />
    </>
  );
}
