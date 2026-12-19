import React, { useEffect, useRef, useState } from 'react';
import { Building2, CircleAlert, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ESTADO_EMPRESA } from '@/components/ui/estadosInsignia';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { adminCompanyRepo } from '../services';
import type { CertificationStatus } from '../types';

const MOSTRAR = 8;
const MINIMO = 2;
const ESPERA_MS = 300;
const TEXTOS = {
  etiqueta: 'Buscar empresa',
  marcador: 'Nombre, razón social, RNC o correo…',
  vacio: 'Ninguna empresa con ese texto.',
  error: 'No se pudieron buscar las empresas.',
};

export interface Sugerencia {
  id: string;
  name: string;
  status?: CertificationStatus;
  /** Segunda línea en gris. */
  detalle?: string;
}
type Empresa = Sugerencia;

interface BuscadorEmpresaProps {
  /** Id de la empresa escogida (`''` = ninguna). */
  valor: string;
  /** Al escoger llegan también el nombre y la sugerencia; al limpiar, solo `''`. */
  onCambiar: (idEmpresa: string, nombre?: string, sugerencia?: Sugerencia) => void;
  /**
   * Para buscar otra cosa que no sea una empresa (cuentas): da las sugerencias en vez de `GET /admin/empresas`. Debe ser una
   * función estable, y quien la use pasa `nombreConocido` para lo escogido.
   */
  buscar?: (q: string, signal: AbortSignal) => Promise<Sugerencia[]>;
  textos?: { etiqueta: string; marcador: string; vacio: string; error: string };
  icono?: React.ReactNode;
  /** Limita las sugerencias a ese estado de certificación. */
  estado?: CertificationStatus;
  /** La sugerencia de una empresa que no está certificada lleva su estado. */
  conEstado?: boolean;
  /** Nombre de la empresa escogida si ya viene en los datos de la pantalla. */
  nombreConocido?: string;
  /** Mientras esos datos cargan no se consulta la empresa. */
  cargandoDatos?: boolean;
  /** El atajo `/` enfoca esta barra. Se apaga donde la pantalla ya tiene otro buscador o dentro de un panel. */
  atajo?: boolean;
  /** Para un formulario: el panel marca el campo si no hay empresa escogida. */
  id?: string;
  required?: boolean;
}

/**
 * Barra de búsqueda de una empresa, con el aspecto de `Buscador`. Las sugerencias salen de `GET /admin/empresas?q=&limite=8` (nombre comercial,
 * razón social, RNC o correo), desde 2 caracteres y 300 ms después de la última tecla; cada tecla cancela la consulta anterior, así que nunca hay
 * dos en curso. Si la empresa llega por la URL, su nombre sale de `nombreConocido` y, solo si no viene, de
 * `GET /admin/empresas/{id}`. Teclado: flechas, Enter, Escape y `/`.
 */
export const BuscadorEmpresa: React.FC<BuscadorEmpresaProps> = ({ valor, onCambiar, nombreConocido, cargandoDatos, atajo = true, id, required, estado, conEstado, buscar, textos = TEXTOS, icono }) => {
  /** Lo que se está escribiendo; `null` = el campo muestra la empresa escogida. */
  const [texto, setTexto] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(0);
  const [intento, setIntento] = useState(0);
  /** Respuesta de la última búsqueda, con el texto al que corresponde. */
  const [respuesta, setRespuesta] = useState<{ q: string; items: Empresa[]; error: unknown } | null>(null);
  const [elegida, setElegida] = useState<Empresa | null>(null);
  const [errorNombre, setErrorNombre] = useState<unknown>(null);
  const [intentoNombre, setIntentoNombre] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const idLista = React.useId();

  const q = (texto ?? '').trim();
  const desplegado = abierto && q.length >= MINIMO;
  const actual = desplegado && respuesta?.q === q ? respuesta : null;
  const buscando = desplegado && !actual;
  const items = actual?.items ?? [];
  const nombre = !valor ? '' : elegida?.id === valor ? elegida.name : (nombreConocido ?? '');
  const contenido = texto ?? nombre;

  useEffect(() => {
    setTexto(null);
  }, [valor]);

  useEffect(() => {
    setErrorNombre(null);
    if (!valor || elegida?.id === valor) return;
    if (nombreConocido) {
      // Se guarda para que siga aunque otro filtro deje la lista vacía.
      setElegida({ id: valor, name: nombreConocido });
      return;
    }
    if (cargandoDatos) return;
    let vigente = true;
    adminCompanyRepo
      .getById(valor)
      .then((e) => {
        if (vigente) setElegida({ id: valor, name: e.name });
      })
      .catch((err) => {
        if (vigente) setErrorNombre(err);
      });
    return () => {
      vigente = false;
    };
  }, [valor, elegida?.id, nombreConocido, cargandoDatos, intentoNombre]);

  useEffect(() => {
    if (!desplegado) return;
    const control = new AbortController();
    const espera = window.setTimeout(() => {
      const pedir = buscar
        ? buscar(q, control.signal)
        : adminCompanyRepo.list({ q, estado, pagina: 1, limite: MOSTRAR }, { signal: control.signal }).then((res): Sugerencia[] => res.items);
      pedir
        .then((items) => {
          if (!control.signal.aborted) setRespuesta({ q, items, error: null });
        })
        .catch((error: unknown) => {
          if (!control.signal.aborted) setRespuesta({ q, items: [], error });
        });
    }, ESPERA_MS);
    return () => {
      window.clearTimeout(espera);
      control.abort();
    };
  }, [q, estado, desplegado, intento, buscar]);

  useEffect(() => {
    if (!atajo) return;
    const alPulsar = (e: KeyboardEvent) => {
      const activo = document.activeElement;
      const escribiendo = activo instanceof HTMLInputElement || activo instanceof HTMLTextAreaElement || activo instanceof HTMLSelectElement;
      if (e.key === '/' && !escribiendo) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [atajo]);

  const cerrar = () => {
    setTexto(null);
    setAbierto(false);
    setRespuesta(null);
  };

  const escoger = (empresa: Empresa) => {
    cerrar();
    setElegida(empresa);
    onCambiar(empresa.id, empresa.name, empresa);
  };

  const limpiar = () => {
    cerrar();
    if (valor) onCambiar('');
    inputRef.current?.focus();
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndice((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[indice]) escoger(items[indice]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      // Con algo que deshacer, Escape no llega al panel que contenga la barra.
      if (texto !== null) e.stopPropagation();
      cerrar();
    }
  };

  const sugerencias = () => {
    if (buscando) return <div className="muted" style={{ padding: 14 }}>Buscando…</div>;
    if (actual?.error) {
      return (
        <div style={{ padding: 14 }}>
          <div style={{ marginBottom: 8 }}>{getErrorMessage(actual.error, textos.error)}</div>
          <button
            type="button"
            className="llink"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setRespuesta(null);
              setIntento((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      );
    }
    if (items.length === 0) return <div className="muted" style={{ padding: 14 }}>{textos.vacio}</div>;
    return items.map((empresa, i) => (
      <a
        key={empresa.id}
        href="#"
        role="option"
        aria-selected={i === indice}
        onMouseDown={(e) => {
          e.preventDefault();
          escoger(empresa);
        }}
        onClick={(e) => e.preventDefault()}
        style={{ background: i === indice ? 'var(--soft)' : undefined }}
      >
        {icono ?? <Building2 className="i14" />}
        {empresa.detalle ? (
          <span style={{ minWidth: 0 }}>
            {empresa.name}
            <span className="muted" style={{ display: 'block', fontSize: 11, fontWeight: 400 }}>{empresa.detalle}</span>
          </span>
        ) : (
          empresa.name
        )}
        {conEstado && empresa.status && empresa.status !== 'certificada' && (
          <Badge tono={ESTADO_EMPRESA[empresa.status][1]}>{ESTADO_EMPRESA[empresa.status][0]}</Badge>
        )}
      </a>
    ));
  };

  return (
    <>
      <div className={cn('search', (contenido || valor) && 'has', buscando && 'loading')}>
        <Search className="i14" />
        <input
          ref={inputRef}
          id={id}
          required={required}
          type="search"
          role="combobox"
          aria-label={textos.etiqueta}
          aria-expanded={desplegado}
          aria-controls={idLista}
          placeholder={textos.marcador}
          autoComplete="off"
          maxLength={100}
          value={contenido}
          onChange={(e) => {
            setTexto(e.target.value);
            setIndice(0);
            setAbierto(true);
            if (e.target.value === '' && valor) onCambiar('');
          }}
          onFocus={(e) => e.target.select()}
          onBlur={cerrar}
          onKeyDown={alTeclear}
        />
        <span className="busy" />
        {atajo && <span className="kbd">/</span>}
        <button type="button" className="clear" aria-label="Limpiar búsqueda" onClick={limpiar}>
          <X className="i14" />
        </button>
        <div id={idLista} className={cn('menu', desplegado && 'open')} role="listbox" style={{ left: 0, right: 0, maxHeight: 320, overflow: 'auto' }}>
          {desplegado && sugerencias()}
        </div>
      </div>
      {Boolean(errorNombre) && (
        <div className="ferr" role="alert">
          <CircleAlert className="i14" /> No se pudo cargar el nombre de la empresa.{' '}
          <button type="button" className="llink" onClick={() => setIntentoNombre((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      )}
    </>
  );
};
