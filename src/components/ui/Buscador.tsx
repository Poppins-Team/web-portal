import React, { useState, useEffect, useRef, useCallback } from 'react';
import { cn } from '@/utils/cn';
import { Search, X } from 'lucide-react';

interface BuscadorProps {
  valor: string;                     // valor ya aplicado (el que vive en la URL)
  onBuscar: (texto: string) => void;   // se llama tras 300 ms sin escribir
  etiqueta: string;                    // aria-label del input
  placeholder: string;
  ocupado?: boolean;                   // muestra el indicador .busy
  minimo?: number;                     // mínimo de caracteres para consultar (por defecto 0)
  esperaMs?: number;                   // por defecto 300
}

export function Buscador({
  valor,
  onBuscar,
  etiqueta,
  placeholder,
  ocupado,
  minimo = 0,
  esperaMs = 300,
}: BuscadorProps): JSX.Element {
  const [texto, setTexto] = useState(valor);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sincroniza cuando cambia `valor` desde fuera (p. ej. «Limpiar filtros»)
  useEffect(() => {
    setTexto(valor);
  }, [valor]);

  // Manejo del temporizador
  const programaBusqueda = useCallback(
    (t: string) => {
      if (temporizadorRef.current) {
        clearTimeout(temporizadorRef.current);
      }

      const textoRecortado = t.trim();

      // Mínimo: si minimo > 0 y el texto recortado tiene entre 1 y minimo - 1 caracteres, no se llama a onBuscar
      if (minimo > 0 && textoRecortado.length > 0 && textoRecortado.length < minimo) {
        return;
      }

      temporizadorRef.current = setTimeout(() => {
        onBuscar(textoRecortado);
      }, esperaMs);
    },
    [minimo, esperaMs, onBuscar]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nuevoTexto = e.target.value;
    setTexto(nuevoTexto);
    programaBusqueda(nuevoTexto);
  };

  // Botón «Limpiar búsqueda»
  const manejarLimpiar = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (temporizadorRef.current) {
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = null;
    }
    setTexto('');
    onBuscar('');
    inputRef.current?.focus();
  };

  // Atajo `/`
  useEffect(() => {
    const manejarKeydown = (e: KeyboardEvent) => {
      if (e.key === '/') {
        const activo = document.activeElement;
        if (
          !(activo instanceof HTMLInputElement ||
            activo instanceof HTMLTextAreaElement ||
            activo instanceof HTMLSelectElement ||
            (activo instanceof HTMLElement && activo.isContentEditable))
        ) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }
    };

    document.addEventListener('keydown', manejarKeydown);
    return () => document.removeEventListener('keydown', manejarKeydown);
  }, []);

  // Limpiar temporizador al desmontar
  useEffect(() => {
    return () => {
      if (temporizadorRef.current) {
        clearTimeout(temporizadorRef.current);
      }
    };
  }, []);

  return (
    <div
      className={cn(
        'search',
        texto && 'has',
        ocupado && 'loading'
      )}
    >
      <Search className="i14" />
      <input
        type="search"
        aria-label={etiqueta}
        placeholder={placeholder}
        value={texto}
        autoComplete="off"
        ref={inputRef}
        onChange={handleChange}
      />
      <span className="busy" />
      <span className="kbd">/</span>
      <button
        type="button"
        className="clear"
        aria-label="Limpiar búsqueda"
        onClick={manejarLimpiar}
      >
        <X className="i14" />
      </button>
    </div>
  );
}