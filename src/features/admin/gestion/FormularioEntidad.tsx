import React, { useId, useState } from 'react';
import { ApiError } from '@/lib/api';
import type { OperacionConCuerpo } from '@/lib/api/restricciones';
import { erroresDeApi, validarCuerpo, type ErroresCampo } from '@/lib/api/validarPeticion';
import { estiloCampo, mensajeError } from '../components/Lista';
import { CampoMotivo } from './CampoMotivo';
import { errorMotivo } from './motivo';

export type Valores = Record<string, unknown>;

export interface PropsControl {
  id: string;
  valor: unknown;
  onCambiar: (valor: unknown) => void;
  invalido: boolean;
  describedBy?: string;
}

export interface CampoFormulario {
  /** Nombre del campo en el cuerpo de la petición (el mismo del contrato). Con punto, va anidado: `responsable.correo`. */
  nombre: string;
  etiqueta: string;
  tipo?: 'texto' | 'textarea' | 'numero' | 'select' | 'casilla';
  opciones?: { valor: string; etiqueta: string }[];
  ayuda?: string;
  placeholder?: string;
  /** Se muestra sin control de edición (§3.5). */
  soloLectura?: boolean;
  /** Control propio (por ejemplo, el selector de sectores). */
  control?: (props: PropsControl) => React.ReactNode;
  /** Lo que viaja en el cuerpo a partir del valor del control (por ejemplo, el `id` del sector escogido). */
  aCuerpo?: (valor: unknown) => unknown;
  /** Obligatorio en el formulario aunque el esquema no lo exija (por ejemplo, el sector de una dirección nueva). */
  obligatorio?: boolean;
  /** Título que se pinta antes del primer campo de cada grupo ("Responsable principal"). */
  seccion?: string;
}

export interface FormularioEntidadProps<R> {
  titulo: string;
  /** "MÉTODO /plantilla" del contrato: de aquí salen las reglas con que se valida el cuerpo. */
  operacion: OperacionConCuerpo;
  campos: CampoFormulario[];
  valoresIniciales: Valores;
  /**
   * Editar: solo se envían los campos que cambiaron (el contrato de los `PATCH` acepta cambios parciales).
   * Crear: se envían todos los que tienen valor.
   */
  modo: 'crear' | 'editar';
  /** Las escrituras del backoffice llevan motivo (§3.2). */
  conMotivo?: boolean;
  /** Errores de negocio de la API que se muestran junto a uno o varios campos (por ejemplo, un 409 de repetido). */
  erroresPorCodigo?: Record<string, { campo: string | string[]; mensaje: string }>;
  /** Valores que viajan siempre en el cuerpo y no se editan (por ejemplo, `versionPolitica`). */
  fijos?: Valores;
  etiquetaEnviar?: string;
  /** Todo se muestra sin controles de edición y sin botones (sin la capacidad o con la empresa suspendida). */
  soloLectura?: boolean;
  /** Aviso fijo junto a los botones (por ejemplo, que el precio nuevo no toca las reservas que ya existen). */
  aviso?: string;
  enviar: (cuerpo: Valores) => Promise<R>;
  onHecho: (resultado: R) => void;
  /** Sin `onCancelar` no se pinta el botón (formularios que viven en la página, como el perfil de la empresa). */
  onCancelar?: () => void;
}

function valorDeCuerpo(c: CampoFormulario, valor: unknown): unknown {
  if (c.aCuerpo) return c.aCuerpo(valor);
  return typeof valor === 'string' ? valor.trim() : valor;
}

function cuerpoDe(campos: CampoFormulario[], valores: Valores, iniciales: Valores, modo: 'crear' | 'editar'): Valores {
  const cuerpo: Valores = {};
  for (const c of campos) {
    if (c.soloLectura) continue;
    const valor = valorDeCuerpo(c, valores[c.nombre]);
    if (modo === 'editar') {
      const inicial = valorDeCuerpo(c, iniciales[c.nombre]);
      if (valor !== inicial) cuerpo[c.nombre] = valor === '' || valor === undefined ? null : valor;
    } else if (valor !== undefined && valor !== '' && valor !== null) {
      cuerpo[c.nombre] = valor;
    }
  }
  return cuerpo;
}

/** `{ "responsable.correo": "x" }` → `{ responsable: { correo: "x" } }`. */
function anidar(plano: Valores): Valores {
  const salida: Valores = {};
  for (const [clave, valor] of Object.entries(plano)) {
    const partes = clave.split('.');
    let destino = salida;
    for (const parte of partes.slice(0, -1)) {
      destino[parte] = (destino[parte] as Valores | undefined) ?? {};
      destino = destino[parte] as Valores;
    }
    destino[partes[partes.length - 1]] = valor;
  }
  return salida;
}

function textoDe(valor: unknown): string {
  if (valor === undefined || valor === null) return '';
  return String(valor);
}

/**
 * Formulario de alta y edición del backoffice (ORDEN-ALAN-WEB-5, Y1): valida el cuerpo con las reglas del contrato
 * de su operación antes de enviarlo y pone los errores de la API junto a cada campo.
 */
export function FormularioEntidad<R>({
  titulo,
  operacion,
  campos,
  valoresIniciales,
  modo,
  conMotivo = true,
  erroresPorCodigo = {},
  fijos = {},
  etiquetaEnviar,
  soloLectura = false,
  aviso,
  enviar,
  onHecho,
  onCancelar,
}: FormularioEntidadProps<R>) {
  const base = useId();
  const [valores, setValores] = useState<Valores>(valoresIniciales);
  const [motivo, setMotivo] = useState('');
  const [errores, setErrores] = useState<ErroresCampo>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const idDe = (nombre: string) => `${base}-${nombre}`;
  const nombres = new Set(campos.map((c) => c.nombre));

  const alEnviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneral(null);
    const cuerpo = cuerpoDe(campos, valores, valoresIniciales, modo);
    if (modo === 'editar' && Object.keys(cuerpo).length === 0) {
      setErrores({});
      setGeneral('No hay cambios que guardar.');
      return;
    }
    const conFijos = anidar({ ...cuerpo, ...fijos });
    const conElMotivo = conMotivo ? { ...conFijos, motivo: motivo.trim() } : conFijos;
    const encontrados = validarCuerpo(operacion, conElMotivo);
    for (const c of campos) {
      const falta = modo === 'crear' ? !(c.nombre in cuerpo) : cuerpo[c.nombre] === null;
      if (c.obligatorio && falta && !encontrados[c.nombre]) encontrados[c.nombre] = 'Obligatorio.';
    }
    if (conMotivo) {
      const delMotivo = errorMotivo(motivo);
      if (delMotivo) encontrados.motivo = delMotivo;
      else delete encontrados.motivo;
    }
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      const sinCampo = Object.keys(encontrados).filter((n) => !nombres.has(n) && n !== 'motivo');
      if (sinCampo.length > 0) setGeneral(sinCampo.map((n) => `${n}: ${encontrados[n]}`).join(' '));
      return;
    }
    setEnviando(true);
    try {
      const resultado = await enviar(conElMotivo);
      setEnviando(false);
      onHecho(resultado);
    } catch (err) {
      setEnviando(false);
      const porCampo = erroresDeApi(err);
      const deNegocio = err instanceof ApiError ? erroresPorCodigo[err.codigo] : undefined;
      if (deNegocio) for (const campo of ([] as string[]).concat(deNegocio.campo)) porCampo[campo] = deNegocio.mensaje;
      setErrores(porCampo);
      const conocidos = Object.keys(porCampo).filter((n) => nombres.has(n) || n === 'motivo');
      if (conocidos.length === 0) setGeneral(mensajeError(err, 'No se pudo guardar.'));
    }
  };

  return (
    <form aria-label={titulo} noValidate onSubmit={alEnviar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {campos.map((c, i) => {
        const id = idDe(c.nombre);
        const titulo = c.seccion && c.seccion !== campos[i - 1]?.seccion ? c.seccion : null;
        const error = errores[c.nombre];
        const describedBy = [c.ayuda ? `${id}-ayuda` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
        const valor = valores[c.nombre];
        const cambiar = (v: unknown) => setValores((prev) => ({ ...prev, [c.nombre]: v }));
        const comunes = {
          id,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': describedBy,
          style: { ...estiloCampo, borderColor: error ? '#c0392b' : undefined },
        };
        let control: React.ReactNode;
        if (c.soloLectura || soloLectura) {
          control = (
            <div id={id} style={{ fontSize: 12.5, padding: '4px 0' }}>
              {textoDe(valor) || '—'}
            </div>
          );
        } else if (c.control) {
          control = c.control({ id, valor, onCambiar: cambiar, invalido: Boolean(error), describedBy });
        } else if (c.tipo === 'textarea') {
          control = <textarea {...comunes} rows={3} value={textoDe(valor)} placeholder={c.placeholder} onChange={(e) => cambiar(e.target.value)} />;
        } else if (c.tipo === 'select') {
          control = (
            <select {...comunes} value={textoDe(valor)} onChange={(e) => cambiar(e.target.value)}>
              <option value="">Escoge…</option>
              {(c.opciones ?? []).map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.etiqueta}
                </option>
              ))}
            </select>
          );
        } else if (c.tipo === 'casilla') {
          control = (
            <input
              id={id}
              type="checkbox"
              checked={valor === true}
              aria-describedby={describedBy}
              onChange={(e) => cambiar(e.target.checked)}
            />
          );
        } else if (c.tipo === 'numero') {
          control = (
            <input
              {...comunes}
              type="number"
              value={textoDe(valor)}
              placeholder={c.placeholder}
              onChange={(e) => cambiar(e.target.value === '' ? undefined : Number(e.target.value))}
            />
          );
        } else {
          control = <input {...comunes} type="text" value={textoDe(valor)} placeholder={c.placeholder} onChange={(e) => cambiar(e.target.value)} />;
        }
        return (
          <div key={c.nombre} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {titulo && (
              <div className="proto-muted" style={{ fontWeight: 700, fontSize: 12.5, marginTop: i > 0 ? 8 : 0 }}>
                {titulo}
              </div>
            )}
            <label htmlFor={id} style={{ fontSize: 12, fontWeight: 600 }}>
              {c.etiqueta}
            </label>
            {control}
            {c.ayuda && (
              <span id={`${id}-ayuda`} className="proto-muted" style={{ fontSize: 11 }}>
                {c.ayuda}
              </span>
            )}
            {error && (
              <p id={`${id}-error`} style={{ fontSize: 11.5, color: '#c0392b', margin: 0 }}>
                {error}
              </p>
            )}
          </div>
        );
      })}
      {aviso && !soloLectura && (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          {aviso}
        </p>
      )}
      {conMotivo && !soloLectura && <CampoMotivo id={idDe('motivo')} valor={motivo} onCambiar={setMotivo} error={errores.motivo} />}
      {general && (
        <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
          {general}
        </p>
      )}
      {!soloLectura && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          {onCancelar && (
            <button type="button" className="tbtn" onClick={onCancelar} disabled={enviando}>
              Cancelar
            </button>
          )}
          <button type="submit" className="tbtn pri" disabled={enviando}>
            {enviando ? 'Guardando…' : etiquetaEnviar ?? (modo === 'crear' ? 'Crear' : 'Guardar cambios')}
          </button>
        </div>
      )}
    </form>
  );
}
