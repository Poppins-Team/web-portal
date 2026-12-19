import React, { useEffect, useState } from 'react';
import { AlarmClock, Ban, CircleAlert, Percent, Save, Timer } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import { cn } from '@/utils/cn';
import { adminConfigRepo } from '../services';
import type { AdminConfigParams } from '../types';

/** Límites de `PATCH /admin/configuracion` (`restricciones.ts`). */
const MAX_PORCENTAJE = 100;
const MAX_TOLERANCIA = 1440;
const MAX_SLA_HORAS = 8760;

interface CampoNumeroProps {
  id: string;
  etiqueta: string;
  valor: string;
  onCambiar: (valor: string) => void;
  error?: string;
  ayuda?: string;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  soloLectura: boolean;
}

const CampoNumero: React.FC<CampoNumeroProps> = ({ id, etiqueta, valor, onCambiar, error, ayuda, min = 0, max, step, placeholder, soloLectura }) => (
  <div className="field">
    <label htmlFor={id}>{etiqueta}</label>
    <input
      className={cn('inp', error && 'err')}
      id={id}
      type="number"
      inputMode="decimal"
      value={valor}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      readOnly={soloLectura}
      aria-invalid={error ? true : undefined}
      onChange={(e) => onCambiar(e.target.value)}
    />
    {ayuda && <span className="help">{ayuda}</span>}
    {error && (
      <div className="ferr">
        <CircleAlert className="i14" />
        {error}
      </div>
    )}
  </div>
);

/** Pie de las dos pestañas: «Última actualización», «Cambios sin guardar» y «Guardar cambios» (apagado mientras no haya cambios). */
const PieConfiguracion: React.FC<{ actualizado: string | null; sucio: boolean; enviando: boolean; soloLectura: boolean; onGuardar: (e: React.MouseEvent) => void }> = ({
  actualizado,
  sucio,
  enviando,
  soloLectura,
  onGuardar,
}) => (
  <div className="cfgfoot">
    {actualizado && (
      <span className="muted" style={{ fontSize: 11.5, marginRight: 'auto' }}>
        Última actualización: {fechaHoraDeReserva(actualizado)}
      </span>
    )}
    {soloLectura ? (
      <span className="muted" style={{ fontSize: 11.5 }}>
        Solo lectura
      </span>
    ) : (
      <>
        <span className={cn('dirty', sucio && 'on')}>Cambios sin guardar</span>
        <button type="submit" className="btn wine" disabled={!sucio || enviando} onClick={onGuardar}>
          <Save className="i14" />
          Guardar cambios
        </button>
      </>
    )}
  </div>
);

/** Valor del campo como texto del input (`15` → «15», `null` → vacío). */
const texto = (n: number | null): string => (n === null ? '' : String(n));

/** Número válido entre 0 y `max` (o `null` si el texto no sirve). */
function numero(valor: string, max: number, entero = false): number | null {
  if (valor.trim() === '') return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  if (entero && !Number.isInteger(n)) return null;
  return n;
}

/** Texto que lleva el diálogo antes de guardar: el contrato de `PATCH /admin/configuracion` no acepta `motivo`, así que se confirma y listo. */
const CONFIRMACION = 'Aplica a las operaciones nuevas; las que ya existen no cambian. Este cambio queda registrado en la bitácora.';

interface PestanaProps {
  config: AdminConfigParams;
  /** `edit_settings`: sin ella los campos se ven pero no se cambian. */
  puedeEditar: boolean;
  alGuardar: (nueva: AdminConfigParams) => void;
}

/**
 * M15-V01 · «Parámetros de cobro» (`/admin/configuracion?tab=cobro`). Comisión general, ITBIS, penalidades y tolerancia de puntualidad.
 * «Guardar cambios» (A03, `PATCH /admin/configuracion`, `edit_settings`) abre una confirmación y solo al aceptar se envía.
 */
export const PestanaCobro: React.FC<PestanaProps> = ({ config, puedeEditar, alGuardar }) => {
  const inicial = {
    comision: texto(config.comisionPorDefecto),
    itbis: texto(config.itbis),
    confirmada: texto(config.penalidadConfirmada),
    camino: texto(config.penalidadEnCamino),
    tolerancia: texto(config.toleranciaPuntualidadMinutos),
  };
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<Partial<Record<keyof typeof inicial, string>>>({});
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setValores(inicial);
    setErrores({});
    // Se vuelve a leer solo cuando el servidor devuelve otra configuración.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const sucio = (Object.keys(inicial) as Array<keyof typeof inicial>).some((k) => valores[k] !== inicial[k]);
  const poner = (campo: keyof typeof inicial) => (valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const validar = () => {
    const faltas: typeof errores = {};
    const mensaje = (max: number, entero = false) =>
      `${entero ? 'Escribe un número entero' : 'Escribe un número'} entre 0 y ${max}.`;
    if (numero(valores.comision, MAX_PORCENTAJE) === null) faltas.comision = mensaje(MAX_PORCENTAJE);
    if (numero(valores.itbis, MAX_PORCENTAJE) === null) faltas.itbis = mensaje(MAX_PORCENTAJE);
    if (numero(valores.confirmada, MAX_PORCENTAJE) === null) faltas.confirmada = mensaje(MAX_PORCENTAJE);
    if (numero(valores.camino, MAX_PORCENTAJE) === null) faltas.camino = mensaje(MAX_PORCENTAJE);
    if (numero(valores.tolerancia, MAX_TOLERANCIA, true) === null) faltas.tolerancia = mensaje(MAX_TOLERANCIA, true);
    setErrores(faltas);
    return Object.keys(faltas).length === 0;
  };

  const pedirConfirmacion = (e: React.MouseEvent) => {
    e.preventDefault();
    if (validar()) setConfirmando(true);
    else showToast('Revisa los campos marcados.', 'error');
  };

  const guardar = async () => {
    setEnviando(true);
    try {
      const nueva = await adminConfigRepo.update({
        comisionPorDefecto: numero(valores.comision, MAX_PORCENTAJE) ?? 0,
        itbis: numero(valores.itbis, MAX_PORCENTAJE) ?? 0,
        penalidadConfirmada: numero(valores.confirmada, MAX_PORCENTAJE) ?? 0,
        penalidadEnCamino: numero(valores.camino, MAX_PORCENTAJE) ?? 0,
        toleranciaPuntualidadMinutos: numero(valores.tolerancia, MAX_TOLERANCIA, true) ?? 0,
      });
      setConfirmando(false);
      showToast('Parámetros guardados.', 'success');
      alGuardar(nueva);
    } catch (err) {
      setConfirmando(false);
      showToast(getErrorMessage(err, 'No se pudieron guardar los parámetros.'), 'error');
    } finally {
      setEnviando(false);
    }
  };

  const soloLectura = !puedeEditar;
  return (
    <div className="cfgcard">
      <form className="edit-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="cfgsec">
          <Percent className="i14" />
          Comisión e impuestos
        </div>
        <div className="frow">
          <CampoNumero id="cfg-comision" etiqueta="Comisión general (%)" valor={valores.comision} onCambiar={poner('comision')} error={errores.comision} max={MAX_PORCENTAJE} step={0.5} ayuda="Aplica a las empresas sin tasa propia." soloLectura={soloLectura} />
          <CampoNumero id="cfg-itbis" etiqueta="ITBIS (%)" valor={valores.itbis} onCambiar={poner('itbis')} error={errores.itbis} max={MAX_PORCENTAJE} soloLectura={soloLectura} />
        </div>
        <div className="cfgsec">
          <Ban className="i14" />
          Penalidades por cancelación del hogar
        </div>
        <div className="frow">
          <CampoNumero id="cfg-confirmada" etiqueta="Reserva confirmada (%)" valor={valores.confirmada} onCambiar={poner('confirmada')} error={errores.confirmada} max={MAX_PORCENTAJE} soloLectura={soloLectura} />
          <CampoNumero id="cfg-camino" etiqueta="Con el personal en camino (%)" valor={valores.camino} onCambiar={poner('camino')} error={errores.camino} max={MAX_PORCENTAJE} soloLectura={soloLectura} />
        </div>
        <div className="cfgsec">
          <Timer className="i14" />
          Puntualidad
        </div>
        <div className="frow">
          <CampoNumero id="cfg-tolerancia" etiqueta="Tolerancia de puntualidad (minutos)" valor={valores.tolerancia} onCambiar={poner('tolerancia')} error={errores.tolerancia} max={MAX_TOLERANCIA} ayuda="Se usa en las métricas de las empresas." soloLectura={soloLectura} />
        </div>
        <PieConfiguracion actualizado={config.updatedAt} sucio={sucio} enviando={enviando} soloLectura={soloLectura} onGuardar={pedirConfirmacion} />
      </form>
      <ConfirmDialog
        isOpen={confirmando}
        icon={<Percent />}
        title="¿Guardar los parámetros de cobro?"
        description={CONFIRMACION}
        confirmLabel="Confirmar"
        isLoading={enviando}
        onConfirm={() => void guardar()}
        onCancel={() => setConfirmando(false)}
      />
    </div>
  );
};

const PRIORIDADES = [
  ['alta', 'Prioridad alta'],
  ['media', 'Prioridad media'],
  ['baja', 'Prioridad baja'],
] as const;

/**
 * M15-V03 · «SLA de soporte» (`/admin/configuracion?tab=sla`). Horas por prioridad; vacío = sin SLA (`null`). Guarda con la misma confirmación que
 * los parámetros de cobro y solo envía `slaHoras`.
 */
export const PestanaSla: React.FC<PestanaProps> = ({ config, puedeEditar, alGuardar }) => {
  const inicial = { alta: texto(config.slaHoras.alta), media: texto(config.slaHoras.media), baja: texto(config.slaHoras.baja) };
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<Partial<Record<keyof typeof inicial, string>>>({});
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setValores(inicial);
    setErrores({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const sucio = PRIORIDADES.some(([k]) => valores[k] !== inicial[k]);
  const poner = (campo: keyof typeof inicial) => (valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  /** Vacío es «sin SLA»; si se escribe, tiene que ser un número mayor que 0 y hasta 8760 horas (un año). */
  const horas = (valor: string): number | null | undefined => {
    if (valor.trim() === '') return null;
    const n = Number(valor);
    return Number.isFinite(n) && n > 0 && n <= MAX_SLA_HORAS ? n : undefined;
  };

  const pedirConfirmacion = (e: React.MouseEvent) => {
    e.preventDefault();
    const faltas: typeof errores = {};
    for (const [k] of PRIORIDADES) if (horas(valores[k]) === undefined) faltas[k] = `Escribe las horas (hasta ${MAX_SLA_HORAS}) o déjalo vacío.`;
    setErrores(faltas);
    if (Object.keys(faltas).length > 0) showToast('Revisa los campos marcados.', 'error');
    else setConfirmando(true);
  };

  const guardar = async () => {
    setEnviando(true);
    try {
      const nueva = await adminConfigRepo.update({
        slaHoras: { alta: horas(valores.alta) ?? null, media: horas(valores.media) ?? null, baja: horas(valores.baja) ?? null },
      });
      setConfirmando(false);
      showToast('SLA guardado.', 'success');
      alGuardar(nueva);
    } catch (err) {
      setConfirmando(false);
      showToast(getErrorMessage(err, 'No se pudo guardar el SLA.'), 'error');
    } finally {
      setEnviando(false);
    }
  };

  const soloLectura = !puedeEditar;
  return (
    <div className="cfgcard">
      <form className="edit-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="cfgsec">
          <AlarmClock className="i14" />
          SLA de soporte · horas por prioridad (vacío = sin SLA)
        </div>
        <div className="frow c3">
          {PRIORIDADES.map(([clave, etiqueta]) => (
            <CampoNumero key={clave} id={`cfg-sla-${clave}`} etiqueta={etiqueta} valor={valores[clave]} onCambiar={poner(clave)} error={errores[clave]} min={1} max={MAX_SLA_HORAS} placeholder="Sin SLA" soloLectura={soloLectura} />
          ))}
        </div>
        <PieConfiguracion actualizado={null} sucio={sucio} enviando={enviando} soloLectura={soloLectura} onGuardar={pedirConfirmacion} />
      </form>
      <ConfirmDialog
        isOpen={confirmando}
        icon={<AlarmClock />}
        title="¿Guardar el SLA de soporte?"
        description={CONFIRMACION}
        confirmLabel="Confirmar"
        isLoading={enviando}
        onConfirm={() => void guardar()}
        onCancel={() => setConfirmando(false)}
      />
    </div>
  );
};
