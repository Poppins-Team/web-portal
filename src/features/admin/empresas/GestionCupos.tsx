import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CalendarPlus, CalendarRange, Info, Plus, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Paginador } from '@/components/ui/Paginador';
import { AvailabilityRepository, type CupoLista } from '@/repositories/availabilityRepository';
import { getErrorMessage } from '@/lib/api';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { fechaCorta } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { DIAS } from '@/features/staff/comun';
import { useListaServidor } from '../hooks';
import { destinoAdmin, type ControlSeccion, type Operacion, type PropsSeccion } from './comun';

interface Edicion {
  date: string;
  start: string;
  end: string;
  cap: string;
}

interface Nuevo extends Edicion {
  clave: string;
}

const POR_PAGINA = 20;
const CAPACIDAD_MIN = 1;
const CAPACIDAD_MAX = 50;
/** `GET /admin/empresas/{id}/cupos` acepta como mucho 31 días por consulta. */
const DIAS_MAXIMOS = 31;
let contador = 0;

const nombreDia = (fecha: string) => DIAS[(parseLocalDate(fecha).getDay() + 6) % 7].slice(0, 3);
const capacidadValida = (texto: string, minimo: number) => /^\d+$/.test(texto.trim()) && Number(texto) >= Math.max(CAPACIDAD_MIN, minimo) && Number(texto) <= CAPACIDAD_MAX;

/** M08-V12 · «Cupos»: lista de cupos del rango con sus ocupados, edición de fecha, horario y capacidad, cupos nuevos y borrado de los que no tienen reservas. */
export const GestionCupos: React.FC<PropsSeccion> = ({ empresa, registrar, alSucio }) => {
  const hoy = hoyEnSantoDomingo();
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(toISODate(addDays(parseLocalDate(hoy), 6)));
  const [pagina, setPagina] = useState(1);
  const [ediciones, setEdiciones] = useState<Record<string, Partial<Edicion>>>({});
  const [borrados, setBorrados] = useState<string[]>([]);
  const [nuevos, setNuevos] = useState<Nuevo[]>([]);
  const [errores, setErrores] = useState(false);
  // Los cupos que ya se vieron, para saber qué borrar o editar aunque el rango cambie.
  const vistos = useRef<Record<string, CupoLista>>({});

  const dias = Math.round((parseLocalDate(hasta).getTime() - parseLocalDate(desde).getTime()) / 86_400_000) + 1;
  const rangoMalo = !desde || !hasta || dias < 1 || dias > DIAS_MAXIMOS;
  const lista = useListaServidor(
    async () => {
      const res = await new AvailabilityRepository(destinoAdmin(empresa.id)).listSlots({ from: desde, to: hasta, page: pagina, limit: POR_PAGINA });
      return { items: res.items, total: res.total, page: pagina, limit: POR_PAGINA };
    },
    `${empresa.id}|${desde}|${hasta}|${pagina}`,
    false,
    !rangoMalo
  );
  const items = useMemo(() => lista.data?.items ?? [], [lista.data]);
  useEffect(() => {
    for (const c of items) vistos.current[c.id] = c;
  }, [items]);

  const valor = (c: CupoLista): Edicion => ({ date: c.date, start: c.startTime, end: c.endTime, cap: String(c.capacity), ...ediciones[c.id] });
  const editado = (c: CupoLista) => {
    const e = valor(c);
    return e.date !== c.date || e.start !== c.startTime || e.end !== c.endTime || e.cap !== String(c.capacity);
  };
  const ponerEdicion = (c: CupoLista, cambios: Partial<Edicion>) => setEdiciones((p) => ({ ...p, [c.id]: { ...p[c.id], ...cambios } }));
  const ponerNuevo = (clave: string, cambios: Partial<Edicion>) => setNuevos((l) => l.map((n) => (n.clave === clave ? { ...n, ...cambios } : n)));

  const edicionesReales = Object.keys(ediciones).filter((id) => vistos.current[id] && !borrados.includes(id) && editado(vistos.current[id]));
  const sucio = borrados.length > 0 || nuevos.length > 0 || edicionesReales.length > 0;
  useEffect(() => {
    alSucio(sucio);
  }, [sucio, alSucio]);

  const problema = (e: Edicion, minimo: number): string | null => {
    if (!e.date) return 'Elige la fecha de cada cupo.';
    if (!e.start || !e.end || e.end <= e.start) return 'La hora de fin tiene que ser después de la de inicio.';
    if (!capacidadValida(e.cap, minimo)) return `La capacidad es de ${Math.max(CAPACIDAD_MIN, minimo)} a ${CAPACIDAD_MAX}.`;
    return null;
  };

  const validar = (): string | null => {
    setErrores(true);
    for (const id of edicionesReales) {
      const c = vistos.current[id];
      const p = problema(valor(c), c.occupied);
      if (p) return p;
    }
    for (const n of nuevos) {
      const p = problema(n, 0);
      if (p) return p;
    }
    return null;
  };

  const operaciones = (motivo: string): Operacion[] => {
    const repo = new AvailabilityRepository(destinoAdmin(empresa.id, motivo));
    const ops: Operacion[] = [];
    const avisar = (r: { advertencia: string | null }) => {
      if (r.advertencia) showToast(r.advertencia, 'warning');
    };
    for (const id of borrados) {
      const c = vistos.current[id];
      ops.push({ clave: `cupo-borrar:${id}`, texto: `Borrar el cupo del ${c ? fechaCorta(c.date) : ''}`.trim(), ejecutar: () => repo.deleteSlot(id, motivo) });
    }
    for (const id of edicionesReales) {
      const c = vistos.current[id];
      const e = valor(c);
      const cuerpo = { date: e.date, startTime: e.start, endTime: e.end, capacity: Number(e.cap) };
      ops.push({ clave: `cupo:${id}:${JSON.stringify(cuerpo)}`, texto: `Guardar el cupo del ${fechaCorta(c.date)}`, ejecutar: async () => avisar(await repo.updateSlot(id, cuerpo, motivo)) });
    }
    for (const n of nuevos) {
      const cuerpo = { date: n.date, startTime: n.start, endTime: n.end, capacity: Number(n.cap) };
      ops.push({ clave: `cupo-nuevo:${JSON.stringify(cuerpo)}`, texto: `Abrir el cupo del ${fechaCorta(n.date)}`, ejecutar: async () => avisar(await repo.createSlot(cuerpo, motivo)) });
    }
    return ops;
  };

  const control: ControlSeccion = { validar, operaciones };
  const ref = useRef(control);
  ref.current = control;
  useEffect(() => {
    registrar(() => ref.current);
  }, [registrar]);

  const visibles = items.filter((c) => !borrados.includes(c.id));

  return (
    <section className="ecard">
      <div className="eh">
        <span className="ico">
          <CalendarRange />
        </span>
        <h3>Cupos de atención</h3>
        <span className="r">
          <input
            className="inp"
            type="date"
            value={desde}
            aria-label="Desde"
            style={{ height: 32, width: 150 }}
            onChange={(e) => {
              setDesde(e.target.value);
              setPagina(1);
            }}
          />
          <input
            className="inp"
            type="date"
            value={hasta}
            aria-label="Hasta"
            style={{ height: 32, width: 150 }}
            onChange={(e) => {
              setHasta(e.target.value);
              setPagina(1);
            }}
          />
        </span>
      </div>
      <div className="eb">
        <button
          type="button"
          className="addbtn"
          onClick={() => setNuevos((l) => [{ clave: `n${++contador}`, date: desde || hoy, start: '08:00', end: '12:00', cap: '3' }, ...l])}
        >
          <Plus className="i14" />
          Nuevo cupo
        </button>
        {rangoMalo && (
          <div className="ferr" role="alert">
            <Info className="i14" />
            Elige un rango de fechas de 1 a {DIAS_MAXIMOS} días.
          </div>
        )}
        <div className="grid2" style={{ gap: 12 }} id="gs-cupos">
          {nuevos.map((n) => (
            <div className="item" key={n.clave} style={{ borderColor: 'var(--tang)' }}>
              <div className="it">
                <CalendarPlus className="i14" />
                Cupo nuevo
                <span className="r">
                  <button type="button" className="xbtn" onClick={() => setNuevos((l) => l.filter((x) => x.clave !== n.clave))}>
                    <X />
                    Quitar
                  </button>
                </span>
              </div>
              <CamposCupo valor={n} minimo={1} invalido={errores ? problema(n, 0) : null} alCambiar={(c) => ponerNuevo(n.clave, c)} id={n.clave} />
            </div>
          ))}
          {visibles.map((c) => {
            const e = valor(c);
            const minimo = Math.max(c.occupied, 1);
            return (
              <div className="item" key={c.id}>
                <div className="it">
                  <Calendar className="i14" />
                  {nombreDia(c.date)} {fechaCorta(c.date)}
                  <span className="r">
                    {c.bookings > 0 ? (
                      <Badge tono="tang" sinPunto>
                        {c.bookings} {c.bookings === 1 ? 'reserva' : 'reservas'}
                      </Badge>
                    ) : (
                      <button
                        type="button"
                        className="xbtn"
                        onClick={() => {
                          setBorrados((l) => [...l, c.id]);
                          showToast('El cupo se borra al guardar los cambios.', 'warning');
                        }}
                      >
                        <X />
                        Eliminar
                      </button>
                    )}
                  </span>
                </div>
                <CamposCupo valor={e} minimo={minimo} invalido={errores && editado(c) ? problema(e, c.occupied) : null} alCambiar={(cambios) => ponerEdicion(c, cambios)} id={c.id} />
                <div className="bar" title={`${c.occupied} de ${c.capacity} ocupados`}>
                  <span style={{ width: `${c.capacity ? Math.min(100, (c.occupied / c.capacity) * 100) : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        {!rangoMalo && lista.loading && !lista.data && <TarjetaTablaEsqueleto filas={3} />}
        {!rangoMalo && Boolean(lista.error) && !lista.data && <ErrorState message={getErrorMessage(lista.error, 'No se pudieron cargar los cupos.')} onRetry={() => void lista.recargar()} />}
        {!rangoMalo && lista.data && visibles.length === 0 && nuevos.length === 0 && (
          <EmptyState title="Sin cupos en estas fechas" description="Cambia el rango o abre uno con «Nuevo cupo»." />
        )}
        {lista.data && lista.data.total > POR_PAGINA && (
          <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="cupos" onCambiar={setPagina} />
        )}
        <p className="note" style={{ margin: 0 }}>
          <Info />
          Un cupo con reservas no se elimina y su capacidad no baja de lo ya ocupado.
        </p>
      </div>
    </section>
  );
};

const CamposCupo: React.FC<{ valor: Edicion; minimo: number; invalido: string | null; alCambiar: (c: Partial<Edicion>) => void; id: string }> = ({ valor, minimo, invalido, alCambiar, id }) => (
  <div className="frow c4">
    <div className="field">
      <label htmlFor={`cp-fecha-${id}`}>Fecha</label>
      <input className={cn('inp', invalido && !valor.date && 'err')} id={`cp-fecha-${id}`} type="date" value={valor.date} onChange={(e) => alCambiar({ date: e.target.value })} />
    </div>
    <div className="field">
      <label htmlFor={`cp-ini-${id}`}>Inicio</label>
      <input className="inp" id={`cp-ini-${id}`} type="time" value={valor.start} onChange={(e) => alCambiar({ start: e.target.value })} />
    </div>
    <div className="field">
      <label htmlFor={`cp-fin-${id}`}>Fin</label>
      <input className={cn('inp', invalido && valor.end <= valor.start && 'err')} id={`cp-fin-${id}`} type="time" value={valor.end} onChange={(e) => alCambiar({ end: e.target.value })} />
    </div>
    <div className="field">
      <label htmlFor={`cp-cap-${id}`}>
        Capacidad <span className="hint">mín. {minimo}</span>
      </label>
      <input
        className={cn('inp', invalido && !capacidadValida(valor.cap, minimo) && 'err')}
        id={`cp-cap-${id}`}
        type="number"
        min={minimo}
        max={CAPACIDAD_MAX}
        value={valor.cap}
        onChange={(e) => alCambiar({ cap: e.target.value })}
      />
    </div>
  </div>
);
