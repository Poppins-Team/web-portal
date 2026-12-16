import React, { useState } from 'react';
import { cn } from '@/utils/cn';
import { SlidersHorizontal, FilterX, Flag } from 'lucide-react';

interface TarjetaFiltrosProps {
  campos: React.ReactNode;
  fila2?: React.ReactNode;
}

export function TarjetaFiltros({ campos, fila2 }: TarjetaFiltrosProps): JSX.Element {
  const [abierta, setAbierta] = useState(false);

  const alternar = () => setAbierta((a) => !a);

  return (
    <section
      className={cn('fcard', abierta && 'open')}
      aria-label="Filtros"
    >
      <div className="fgrid">{campos}</div>
      <div className="frow2">
        <button type="button" className="btn fmore" onClick={alternar}>
          <SlidersHorizontal className="i14" />
          {abierta ? 'Menos filtros' : 'Más filtros'}
        </button>
        {fila2}
      </div>
    </section>
  );
}

interface CampoFiltroProps {
  etiqueta: string;
  ancho2?: boolean;
  children: React.ReactNode;
}

export function CampoFiltro({ etiqueta, ancho2, children }: CampoFiltroProps): JSX.Element {
  return (
    <div className={cn('field', ancho2 && 'w2')}>
      <label>{etiqueta}</label>
      {children}
    </div>
  );
}

interface SelectFiltroProps {
  valor: string;
  opciones: Array<[string, string]>;
  onCambiar: (valor: string) => void;
  etiquetaAria?: string;
}

export function SelectFiltro({
  valor,
  opciones,
  onCambiar,
  etiquetaAria,
}: SelectFiltroProps): JSX.Element {
  return (
    <select
      className="fsel"
      value={valor}
      aria-label={etiquetaAria}
      onChange={(e) => onCambiar(e.target.value)}
    >
      {opciones.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

interface FechaFiltroProps {
  valor: string;
  onCambiar: (valor: string) => void;
  etiquetaAria?: string;
}

export function FechaFiltro({
  valor,
  onCambiar,
  etiquetaAria,
}: FechaFiltroProps): JSX.Element {
  return (
    <input
      className="inp"
      type="date"
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      aria-label={etiquetaAria}
    />
  );
}

interface InterruptorFiltroProps {
  activo: boolean;
  etiqueta: string;
  icono?: React.ReactNode;
  onCambiar: (activo: boolean) => void;
}

export function InterruptorFiltro({
  activo,
  etiqueta,
  icono,
  onCambiar,
}: InterruptorFiltroProps): JSX.Element {
  return (
    <button
      type="button"
      className={activo ? 'toggle on' : 'toggle'}
      aria-pressed={activo ? 'true' : 'false'}
      onClick={() => onCambiar(!activo)}
    >
      {icono ?? <Flag className="i14" />}
      {etiqueta}
    </button>
  );
}

interface BotonLimpiarProps {
  onClick: () => void;
}

export function BotonLimpiar({ onClick }: BotonLimpiarProps): JSX.Element {
  return (
    <button type="button" className="btn" onClick={onClick}>
      <FilterX className="i14" />
      Limpiar filtros
    </button>
  );
}

interface ResultadoInfoProps {
  n: number;
  singular: string;
  plural: string;
}

export function ResultadoInfo({ n, singular, plural }: ResultadoInfoProps): JSX.Element {
  return (
    <span className="resultinfo">
      {n} {n === 1 ? singular : plural}
    </span>
  );
}