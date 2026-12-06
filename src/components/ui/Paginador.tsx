import React from 'react';

/** Tamaño de página de las listas (D-4 de la ORDEN-ALAN-WEB-3; el máximo de la API es 50). */
export const TAMANO_PAGINA = 25;

interface PaginadorProps {
  pagina: number;
  limite: number;
  total: number;
  onCambiar: (pagina: number) => void;
  disabled?: boolean;
}

/** Paginación de servidor: muestra el rango y el `total` que reporta la API. */
export const Paginador: React.FC<PaginadorProps> = ({ pagina, limite, total, onCambiar, disabled }) => {
  const paginas = Math.max(1, Math.ceil(total / limite));
  const desde = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const hasta = Math.min(total, pagina * limite);
  return (
    <div
      className="proto-muted"
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', justifyContent: 'space-between' }}
    >
      <span>
        {desde}–{hasta} de {total}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="tbtn"
          disabled={disabled || pagina <= 1}
          onClick={() => onCambiar(pagina - 1)}
          aria-label="Página anterior"
        >
          ‹ Anterior
        </button>
        <span>
          Página {pagina} de {paginas}
        </span>
        <button
          type="button"
          className="tbtn"
          disabled={disabled || pagina >= paginas}
          onClick={() => onCambiar(pagina + 1)}
          aria-label="Página siguiente"
        >
          Siguiente ›
        </button>
      </span>
    </div>
  );
};

export default Paginador;
