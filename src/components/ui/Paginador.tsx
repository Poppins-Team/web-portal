import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Tamaño de página de las listas (D-4 de la ORDEN-ALAN-WEB-3; el máximo de la API es 50). */
export const TAMANO_PAGINA = 25;

interface PaginadorProps {
  pagina: number;
  limite: number;
  total: number;
  onCambiar: (pagina: number) => void;
  disabled?: boolean;
  /** Lo que se cuenta, en plural: «reservas», «empresas»… */
  unidad?: string;
}

/** Paginación de servidor: muestra el rango y el `total` que reporta la API. */
export const Paginador: React.FC<PaginadorProps> = ({
  pagina,
  limite,
  total,
  onCambiar,
  disabled,
  unidad = 'resultados',
}) => {
  const paginas = Math.max(1, Math.ceil(total / limite));
  if (paginas === 1) {
    return (
      <div className="tfoot">
        <span>
          {total} {unidad}
        </span>
      </div>
    );
  }
  const desde = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const hasta = Math.min(total, pagina * limite);
  return (
    <div className="tfoot">
      <span>
        Mostrando {desde}–{hasta} de {total} {unidad}
      </span>
      <div className="pager">
        <button
          type="button"
          className="btn sm"
          aria-label="Página anterior"
          disabled={disabled || pagina <= 1}
          onClick={() => onCambiar(pagina - 1)}
        >
          <ChevronLeft className="i14" />
        </button>
        <span>
          Página {pagina} de {paginas}
        </span>
        <button
          type="button"
          className="btn sm"
          aria-label="Página siguiente"
          disabled={disabled || pagina >= paginas}
          onClick={() => onCambiar(pagina + 1)}
        >
          <ChevronRight className="i14" />
        </button>
      </div>
    </div>
  );
};

export default Paginador;
