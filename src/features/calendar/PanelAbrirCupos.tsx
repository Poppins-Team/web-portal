import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Eraser,
  Info,
  Minus,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { availabilityRepository } from '@/repositories';
import { cn } from '@/utils/cn';
import { hoyEnSantoDomingo, parseLocalDate } from '@/utils/dates';
import { enTandas } from '@/utils/enTandas';
import { hora12 } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import {
  DIAS,
  DIAS_VISIBLES,
  MESES_ADELANTE,
  claveMes,
  diasMarcablesDelMes,
  distanciaEnMeses,
  etiquetaDia,
  formaDelMes,
  isoDe,
  limitesDelMes,
  moverMes,
  repartirDias,
  tituloMes,
  type FranjaExistente,
  type MesVisible,
} from './calendarioCupos';
import { mensajeCupo } from './mensajesCupo';

interface PanelAbrirCuposProps {
  /** El día del botón «Abrir cupo» desde el que se abrió (ya marcado). Vacío: se abre sin ningún día marcado. */
  fechaInicial: string | null;
  onClose: () => void;
  /** Después de abrir cupos: recargar la agenda. */
  onCambio: () => void | Promise<void>;
}

/** Los cupos conocidos de cada mes que se ha mirado; `'error'` si la consulta de ese mes falló. */
type CuposPorMes = Record<string, FranjaExistente[] | 'error'>;

interface FalloDia {
  fecha: string;
  mensaje: string;
}

const PRESETS_HORARIO: Array<{ valor: string; texto: string }> = [
  { valor: '08:00|12:00', texto: 'Mañana · 8:00–12:00' },
  { valor: '13:00|17:00', texto: 'Tarde · 1:00–5:00' },
  { valor: '08:00|17:00', texto: 'Día completo' },
];

/**
 * M04-P01 · «Abrir cupos»: un calendario mensual para marcar varios días (clic, arrastre, teclado, día de la semana,
 * atajos) y una sola franja y capacidad. Abre un cupo por día con `POST /empresa/cupos`; los días que ya tienen esa
 * misma franja se omiten y, si algún día falla, se dice cuál y los que se abrieron se conservan.
 */
export const PanelAbrirCupos: React.FC<PanelAbrirCuposProps> = ({ fechaInicial, onClose, onCambio }) => {
  const hoy = hoyEnSantoDomingo();
  const idInicio = useId();
  const idFin = useId();
  const idCap = useId();
  const inicial = parseLocalDate(fechaInicial && fechaInicial >= hoy ? fechaInicial : hoy);

  const [visible, setVisible] = useState<MesVisible>({ y: inicial.getFullYear(), m: inicial.getMonth() });
  const [sel, setSel] = useState<Set<string>>(() => new Set(fechaInicial && fechaInicial >= hoy ? [fechaInicial] : []));
  const [tocado, setTocado] = useState(false);
  const [ini, setIni] = useState('08:00');
  const [fin, setFin] = useState('12:00');
  const [cap, setCap] = useState('3');
  const [errCal, setErrCal] = useState(false);
  const [errFin, setErrFin] = useState(false);
  const [errCap, setErrCap] = useState(false);
  const [fallos, setFallos] = useState<FalloDia[]>([]);
  const [cuposPorMes, setCuposPorMes] = useState<CuposPorMes>({});

  const calendarioRef = useRef<HTMLDivElement>(null);
  /** `true` mientras se arrastra marcando; `false` desmarcando; `null` sin arrastre. */
  const pintando = useRef<boolean | null>(null);
  const pidiendo = useRef(new Set<string>());
  const montado = useRef(true);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // El calendario queda a la vista: el panel no se desplaza al primer campo de hora que enfoca el panel al abrir.
  useEffect(() => {
    const t = window.setTimeout(() => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      const cuerpo = calendarioRef.current?.closest('.drw-b');
      if (cuerpo) cuerpo.scrollTop = 0;
    }, 80);
    return () => window.clearTimeout(t);
  }, []);

  // Los cupos que ya existen en el mes que se ve: el punto de «ya hay cupos» y los días que se omiten por repetidos.
  const clave = claveMes(visible.y, visible.m);
  useEffect(() => {
    if (cuposPorMes[clave] !== undefined || pidiendo.current.has(clave)) return;
    pidiendo.current.add(clave);
    const { desde, hasta } = limitesDelMes(visible);
    availabilityRepository
      .getAgenda({ from: desde, to: hasta, view: 'mes' })
      .then((agenda) => agenda.slots.map((s): FranjaExistente => ({ date: s.date, startTime: s.startTime, endTime: s.endTime })))
      .catch((): 'error' => 'error')
      .then((resultado) => {
        pidiendo.current.delete(clave);
        if (montado.current) setCuposPorMes((previo) => ({ ...previo, [clave]: resultado }));
      });
  }, [clave, cuposPorMes, visible]);

  useEffect(() => {
    const terminar = () => {
      pintando.current = null;
    };
    window.addEventListener('pointerup', terminar);
    window.addEventListener('pointercancel', terminar);
    return () => {
      window.removeEventListener('pointerup', terminar);
      window.removeEventListener('pointercancel', terminar);
    };
  }, []);

  const existentes = useMemo(
    () => Object.values(cuposPorMes).flatMap((c) => (c === 'error' ? [] : c)),
    [cuposPorMes]
  );
  const conCupos = useMemo(() => {
    const delMes = cuposPorMes[clave];
    return new Set(delMes && delMes !== 'error' ? delMes.map((c) => c.date) : []);
  }, [cuposPorMes, clave]);

  const capNum = Number(cap);
  const horaMala = fin <= ini;
  const { nuevos, repetidos } = useMemo(() => repartirDias(sel, existentes, ini, fin), [sel, existentes, ini, fin]);

  const marcar = (iso: string, on: boolean) => {
    if (iso < hoy) return;
    setSel((previo) => {
      if (previo.has(iso) === on) return previo;
      const siguiente = new Set(previo);
      if (on) siguiente.add(iso);
      else siguiente.delete(iso);
      return siguiente;
    });
    setTocado(true);
    setErrCal(false);
  };

  const marcarVarios = (dias: string[], on: boolean) => {
    setSel((previo) => {
      const siguiente = new Set(previo);
      for (const d of dias) {
        if (on) siguiente.add(d);
        else siguiente.delete(d);
      }
      return siguiente;
    });
    setTocado(true);
    setErrCal(false);
  };

  const diaDe = (e: React.SyntheticEvent): HTMLButtonElement | null =>
    (e.target as HTMLElement).closest<HTMLButtonElement>('.cc-d');

  const alBajar = (e: React.PointerEvent) => {
    const b = diaDe(e);
    if (!b || b.disabled || e.button) return;
    const iso = b.dataset.date as string;
    pintando.current = !sel.has(iso);
    marcar(iso, pintando.current);
  };

  const alPasar = (e: React.PointerEvent) => {
    if (pintando.current === null || e.buttons !== 1) return;
    const b = diaDe(e);
    if (!b || b.disabled) return;
    marcar(b.dataset.date as string, pintando.current);
  };

  // Con el teclado (Enter o Espacio) el clic llega sin puntero (`detail` 0); el del ratón ya se atendió al bajar.
  const alHacerClic = (e: React.MouseEvent) => {
    const b = diaDe(e);
    if (!b || b.disabled || e.detail !== 0) return;
    const iso = b.dataset.date as string;
    marcar(iso, !sel.has(iso));
  };

  const alternarDiaDeSemana = (indice: number) => {
    const dias = diasMarcablesDelMes(visible, hoy, (i) => i === indice);
    const todos = dias.length > 0 && dias.every((d) => sel.has(d));
    marcarVarios(dias, !todos);
  };

  const atajoDias = (cual: 'lv' | 'all' | 'no') => {
    if (cual === 'no') {
      setSel(new Set());
      setTocado(true);
      return;
    }
    marcarVarios(diasMarcablesDelMes(visible, hoy, (i) => cual === 'all' || i < 5), true);
  };

  const cambiarCapacidad = (delta: number) => {
    setCap(String(Math.min(50, Math.max(1, (Number(cap) || 1) + delta))));
    setTocado(true);
    setErrCap(false);
  };

  const reintentarMes = () =>
    setCuposPorMes((previo) => {
      const siguiente = { ...previo };
      delete siguiente[clave];
      return siguiente;
    });

  const confirmar = async (): Promise<boolean> => {
    setFallos([]);
    if (!sel.size) {
      setErrCal(true);
      showToast('Marca al menos un día en el calendario.', 'error');
      return false;
    }
    if (fin <= ini) {
      setErrFin(true);
      showToast('La hora de fin debe ser posterior a la de inicio.', 'error');
      return false;
    }
    if (!(Number.isInteger(capNum) && capNum >= 1 && capNum <= 50)) {
      setErrCap(true);
      showToast('La capacidad va de 1 a 50.', 'error');
      return false;
    }
    if (!nuevos.length) {
      showToast('Esos días ya tienen esa franja.', 'warning');
      return false;
    }

    const resultados = await enTandas(
      nuevos.map((fecha) => async () => {
        try {
          const creado = await availabilityRepository.createSlot({ date: fecha, startTime: ini, endTime: fin, capacity: capNum });
          return { fecha, ok: true as const, advertencia: creado.advertencia };
        } catch (err) {
          return { fecha, ok: false as const, mensaje: mensajeCupo(err, 'No se pudo abrir el cupo.') };
        }
      })
    );
    const abiertos = resultados.filter((r) => r.ok);
    const fallidos = resultados.flatMap((r) => (r.ok ? [] : [{ fecha: r.fecha, mensaje: r.mensaje }]));
    const avisos = [...new Set(abiertos.flatMap((r) => (r.ok && r.advertencia ? [r.advertencia] : [])))];

    // Lo abierto se conserva: se recarga la agenda y se olvida lo que se sabía de los meses.
    setCuposPorMes({});
    await onCambio();
    if (!montado.current) return true;

    const omitidos = repetidos.length;
    const cuantos = abiertos.length;
    const abrimos = `Abrimos ${cuantos} ${cuantos === 1 ? 'cupo' : 'cupos'}`;
    const omitidosTexto = omitidos ? ` (${omitidos} ya existía${omitidos === 1 ? '' : 'n'})` : '';
    avisos.forEach((a) => showToast(a, 'warning'));

    if (!fallidos.length) {
      showToast(`${abrimos}${omitidosTexto}.`, 'success');
      return true;
    }
    // Quedan solo los días que fallaron: así «Abrir cupo» los reintenta sin repetir los que ya se abrieron.
    setSel(new Set(fallidos.map((f) => f.fecha)));
    setFallos(fallidos);
    showToast(
      cuantos
        ? `${abrimos}${omitidosTexto}. No se pudo abrir ${fallidos.length === 1 ? 'un día' : `${fallidos.length} días`}.`
        : `No se pudo abrir ${fallidos.length === 1 ? 'el cupo' : 'ningún cupo'}.`,
      cuantos ? 'warning' : 'error'
    );
    return false;
  };

  const { dias: nDias, desfase } = formaDelMes(visible);
  const ordenados = [...sel].sort();
  const delMesConError = cuposPorMes[clave] === 'error';

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Abrir cupos"
      description="Marca los días y la franja: se abre un cupo por cada día"
      icon={<CalendarRange />}
      confirmLabel={nuevos.length > 1 ? `Abrir ${nuevos.length} cupos` : 'Abrir cupo'}
      onConfirm={confirmar}
      conCambios={tocado}
    >
      <div className="dsec">
        <CalendarDays className="i14" />
        Días
      </div>
      <div className={cn('cupocal', errCal && 'err')} id="cc" ref={calendarioRef}>
        <div className="cc-h">
          <button
            type="button"
            className="ibtn"
            aria-label="Mes anterior"
            disabled={distanciaEnMeses(visible, hoy) <= 0}
            onClick={() => setVisible(moverMes(visible, -1))}
          >
            <ChevronLeft />
          </button>
          <b id="cc-t">{tituloMes(visible.y, visible.m)}</b>
          <button
            type="button"
            className="ibtn"
            aria-label="Mes siguiente"
            disabled={distanciaEnMeses(visible, hoy) >= MESES_ADELANTE}
            onClick={() => setVisible(moverMes(visible, 1))}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="cc-w">
          {DIAS.map((dia, i) => (
            <button
              key={dia}
              type="button"
              title={`Marcar todos los ${dia.toLowerCase()}${i >= 5 ? 's' : ''} del mes`}
              onClick={() => alternarDiaDeSemana(i)}
            >
              {dia.slice(0, 3)}
            </button>
          ))}
        </div>
        <div className="cc-g" id="cc-g" onPointerDown={alBajar} onPointerOver={alPasar} onClick={alHacerClic}>
          {Array.from({ length: desfase }, (_, i) => (
            <span key={`b${i}`} className="cc-b" />
          ))}
          {Array.from({ length: nDias }, (_, i) => {
            const iso = isoDe(visible.y, visible.m, i + 1);
            const marcado = sel.has(iso);
            return (
              <button
                key={iso}
                type="button"
                className={cn('cc-d', marcado && 'on', conCupos.has(iso) && 'has', iso === hoy && 'td')}
                data-date={iso}
                disabled={iso < hoy}
                aria-pressed={marcado}
                aria-label={etiquetaDia(iso)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="cc-q">
          <button type="button" className="cc-pre" onClick={() => atajoDias('lv')}>
            <Briefcase className="i14" />
            Lun a vie del mes
          </button>
          <button type="button" className="cc-pre" onClick={() => atajoDias('all')}>
            <CalendarCheck className="i14" />
            Todo el mes
          </button>
          <button type="button" className="cc-pre" onClick={() => atajoDias('no')}>
            <Eraser className="i14" />
            Limpiar
          </button>
        </div>
      </div>
      <div className="cc-hint">
        <Info className="i14" />
        <span>
          Toca o arrastra para marcar días. Toca un día de la semana para marcarlo en todo el mes. El punto indica que ya hay cupos ese día.
        </span>
      </div>
      {delMesConError && (
        <div className="ferr" role="alert">
          <CircleAlert className="i14" />
          <span>
            No pudimos consultar los cupos de este mes: no se ven los puntos ni se omiten los días repetidos.{' '}
            <button type="button" className="btn sm" onClick={reintentarMes}>
              Reintentar
            </button>
          </span>
        </div>
      )}
      <div className="cc-sel" id="cc-sel">
        {ordenados.length ? (
          <>
            <span className="cc-n">
              {ordenados.length} {ordenados.length === 1 ? 'día' : 'días'}
            </span>
            {ordenados.slice(0, DIAS_VISIBLES).map((d) => (
              <span key={d} className="chip">
                {etiquetaDia(d)}
                <button type="button" className="eye" aria-label={`Quitar ${etiquetaDia(d)}`} onClick={() => marcar(d, false)}>
                  <X className="i14" />
                </button>
              </span>
            ))}
            {ordenados.length > DIAS_VISIBLES && <span className="cc-more">+{ordenados.length - DIAS_VISIBLES} más</span>}
          </>
        ) : (
          <span className="cc-none">Aún no marcas ningún día.</span>
        )}
      </div>

      <div className="dsec">
        <Clock className="i14" />
        Horario
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor={idInicio}>Inicio</label>
          <input
            id={idInicio}
            className="inp"
            name="ini"
            type="time"
            value={ini}
            required
            onChange={(e) => {
              setIni(e.target.value);
              setErrFin(false);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor={idFin}>Fin</label>
          <input
            id={idFin}
            className={cn('inp', errFin && 'err')}
            name="fin"
            type="time"
            value={fin}
            required
            onChange={(e) => {
              setFin(e.target.value);
              setErrFin(false);
            }}
          />
        </div>
      </div>
      <div className="cc-q" style={{ marginTop: -4 }}>
        {PRESETS_HORARIO.map((p) => (
          <button
            key={p.valor}
            type="button"
            className="cc-pre"
            onClick={() => {
              const [i, f] = p.valor.split('|');
              setIni(i);
              setFin(f);
              setTocado(true);
              setErrFin(false);
            }}
          >
            {p.texto}
          </button>
        ))}
      </div>

      <div className="dsec">
        <Users className="i14" />
        Capacidad
      </div>
      <div className="field">
        <label htmlFor={idCap}>
          Servicios a la vez <span className="hint">de 1 a 50</span>
        </label>
        <div className="stepper">
          <button type="button" aria-label="Menos" onClick={() => cambiarCapacidad(-1)}>
            <Minus />
          </button>
          <input
            id={idCap}
            className={cn('inp', errCap && 'err')}
            name="cap"
            type="number"
            value={cap}
            min={1}
            max={50}
            required
            onChange={(e) => {
              setCap(e.target.value);
              setErrCap(false);
            }}
          />
          <button type="button" aria-label="Más" onClick={() => cambiarCapacidad(1)}>
            <Plus />
          </button>
        </div>
        <span className="help">Si la capacidad supera al personal disponible, el sistema te avisa.</span>
      </div>

      <div className="sumbox" id="cc-sum" aria-live="polite">
        {!sel.size ? (
          <span className="muted">Marca al menos un día para ver el resumen.</span>
        ) : horaMala ? (
          <span className="t-err">
            <CircleAlert className="i14" /> La hora de fin debe ser posterior a la de inicio.
          </span>
        ) : (
          <>
            <b>
              {nuevos.length} {nuevos.length === 1 ? 'cupo nuevo' : 'cupos nuevos'}
            </b>{' '}
            · {hora12(ini)} a {hora12(fin)} · {capNum || '—'} {capNum === 1 ? 'servicio' : 'servicios'} a la vez
            {repetidos.length > 0 && (
              <div className="muted" style={{ marginTop: 4 }}>
                {repetidos.length} {repetidos.length === 1 ? 'día ya tiene' : 'días ya tienen'} esa misma franja y no se repite.
              </div>
            )}
          </>
        )}
      </div>

      <div className="ferr" id="drw-err" role="alert" hidden={!fallos.length}>
        <CircleAlert className="i14" />
        <div>
          {fallos.length === 1 ? 'No se pudo abrir este día:' : 'No se pudieron abrir estos días:'}
          {fallos.map((f) => (
            <div key={f.fecha}>
              {etiquetaDia(f.fecha)}: {f.mensaje}
            </div>
          ))}
        </div>
      </div>
    </Drawer>
  );
};
