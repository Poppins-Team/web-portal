import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, CalendarRange, ChevronLeft, ChevronRight, Plus, UserRoundX, WandSparkles } from 'lucide-react';
import { availabilityRepository } from '@/repositories';
import type { Agenda, AgendaBooking, AgendaSlot } from '@/types';
import { PageHead } from '@/components/ui/PageHead';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { useSoloLectura } from '@/store/authStore';
import { useFiltrosUrl } from '@/hooks/useFiltrosUrl';
import { useRefresco } from '@/hooks/useRefresco';
import { cn } from '@/utils/cn';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { hora12, primerNombre } from '@/utils/formato';
import {
  DIAS,
  anclaDeAgenda,
  celdasDelMes,
  incluyeHoy,
  moverAncla,
  periodoDeAgenda,
  vistaDeAgenda,
  type VistaAgenda,
} from './calendarioCupos';
import { PanelAbrirCupos } from './PanelAbrirCupos';
import { PanelEditarCupo } from './PanelEditarCupo';
import { DialogoAsignarTodo } from './DialogoAsignarTodo';

/** La vista y la fecha de referencia viven en la URL: así se conservan al recargar. `fecha` vacía es «hoy». */
const POR_DEFECTO: Record<string, string> = { vista: 'semana', fecha: '' };

const OPCIONES_VISTA = [
  { valor: 'dia', etiqueta: 'Día' },
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
];

type Panel = { tipo: 'abrir'; fecha: string | null } | { tipo: 'editar'; cupo: AgendaSlot } | { tipo: 'asignar' } | null;

/** «08 a. m.»: la hora sin los minutos cuando son cero, como en el diseño. */
const horaCorta = (t: string) => hora12(t).replace(':00', '');

const EsqueletoCuerpo: React.FC<{ vista: VistaAgenda }> = ({ vista }) => {
  if (vista === 'dia') {
    return (
      <div className="cb" aria-busy="true" aria-label="Cargando">
        <div className="grid3" style={{ gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="skel" style={{ height: 74, borderRadius: 10 }} />
          ))}
        </div>
      </div>
    );
  }
  if (vista === 'mes') {
    return (
      <div className="mes" aria-busy="true" aria-label="Cargando">
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className="skel" style={{ height: 92, borderRadius: 10 }} />
        ))}
      </div>
    );
  }
  return (
    <div className="cal" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="col">
          <div className="skel" style={{ height: 22, width: '60%' }} />
          <div className="skel" style={{ height: 58, borderRadius: 10 }} />
          <div className="skel" style={{ height: 58, borderRadius: 10 }} />
        </div>
      ))}
    </div>
  );
};

const BotonCupo: React.FC<{ cupo: AgendaSlot; onAbrir: (c: AgendaSlot) => void }> = ({ cupo, onAbrir }) => {
  const agotado = cupo.occupied >= cupo.capacity;
  return (
    <button type="button" className={cn('slot', agotado && 'full')} onClick={() => onAbrir(cupo)}>
      <span className="sh">
        <span>
          {horaCorta(cupo.startTime)} – {horaCorta(cupo.endTime)}
        </span>
        <span>
          {cupo.occupied}/{cupo.capacity}
        </span>
      </span>
      {cupo.bookings.map((b) => (
        <span key={b.id} className={cn('bk', !b.staffName && 'sin')}>
          <span className="dt" />
          {b.code} · {b.staffName ? primerNombre(b.staffName) : 'Sin personal'}
        </span>
      ))}
      {agotado && (
        <Badge tono="wine" sinPunto>
          Cupo agotado
        </Badge>
      )}
    </button>
  );
};

/**
 * M04-V01 · Agenda de la empresa (`/empresa/agenda`): vistas Día, Semana y Mes con los cupos reales de
 * `GET /empresa/agenda`, mosaicos del periodo, «Abrir cupo» (panel con calendario), «Editar cupo» y «Asignar todo».
 */
export const CalendarPageView: React.FC = () => {
  const soloLectura = useSoloLectura();
  const { filtros, fijar } = useFiltrosUrl(POR_DEFECTO);
  const hoy = hoyEnSantoDomingo();
  const vista = vistaDeAgenda(filtros.vista);
  const ancla = anclaDeAgenda(filtros.fecha, hoy);
  const periodo = useMemo(() => periodoDeAgenda(vista, ancla), [vista, ancla]);

  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const pedido = useRef(0);

  const cargar = useCallback(
    async (silencioso = false) => {
      const numero = ++pedido.current;
      if (!silencioso) {
        setCargando(true);
        setError(null);
      }
      try {
        const res = await availabilityRepository.getAgenda({ from: periodo.desde, to: periodo.hasta, view: vista });
        if (numero === pedido.current) {
          setAgenda(res);
          setError(null);
        }
      } catch (err) {
        if (numero === pedido.current && !silencioso) setError(getErrorMessage(err, 'No fue posible cargar la agenda.'));
      } finally {
        if (numero === pedido.current) setCargando(false);
      }
    },
    [periodo.desde, periodo.hasta, vista]
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Se refresca sola cada minuto, salvo con un panel abierto (para no pisar lo que se está escribiendo).
  useRefresco(() => void cargar(true), 60_000, panel === null);

  const cerrarPanel = () => setPanel(null);
  const abrirCupos = (fecha: string | null) => {
    if (!soloLectura) setPanel({ tipo: 'abrir', fecha });
  };

  const cambiarVista = (v: string) => fijar({ vista: v, fecha: '' });
  const mover = (dir: -1 | 1) => {
    const siguiente = moverAncla(vista, ancla, dir);
    fijar({ fecha: incluyeHoy(vista, siguiente, hoy) ? '' : siguiente });
  };
  const irADia = (fecha: string) => fijar({ vista: 'dia', fecha: fecha === hoy ? '' : fecha });

  const datos = useMemo(() => {
    const dias = new Set(periodo.dias);
    const cupos = (agenda?.slots ?? []).filter((s) => dias.has(s.date));
    const sinPersonal = (agenda?.unassigned ?? []).filter((b) => dias.has(b.date));
    const programadas = new Map<string, AgendaBooking>();
    cupos.forEach((c) => c.bookings.forEach((b) => programadas.set(b.id, b)));
    sinPersonal.forEach((b) => programadas.set(b.id, b));
    const porDia = new Map<string, AgendaSlot[]>();
    (agenda?.slots ?? []).forEach((s) => porDia.set(s.date, [...(porDia.get(s.date) ?? []), s]));
    porDia.forEach((lista) => lista.sort((a, b) => a.startTime.localeCompare(b.startTime)));
    return { cupos, sinPersonal, programadas: programadas.size, porDia };
  }, [agenda, periodo.dias]);

  const cuposDe = (fecha: string) => datos.porDia.get(fecha) ?? [];
  const abrirEditar = (cupo: AgendaSlot) => setPanel({ tipo: 'editar', cupo });

  const renderSemana = () => (
    <div className="cal">
      {periodo.dias.map((d, i) => (
        <div key={d} className={cn('col', d === hoy && 'today')}>
          <div className="dh">
            <span>{DIAS[i].slice(0, 3)}</span>
            <b>{Number(d.slice(8))}</b>
          </div>
          {cuposDe(d).map((c) => (
            <BotonCupo key={c.id} cupo={c} onAbrir={abrirEditar} />
          ))}
          {!soloLectura && (
            <button type="button" className="addslot" onClick={() => abrirCupos(d)}>
              <Plus className="i14" />
              Abrir cupo
            </button>
          )}
        </div>
      ))}
    </div>
  );

  const renderDia = () => {
    const cupos = cuposDe(ancla);
    return (
      <div className="cb">
        {cupos.length ? (
          <div className="grid3" style={{ gap: 12 }}>
            {cupos.map((c) => (
              <BotonCupo key={c.id} cupo={c} onAbrir={abrirEditar} />
            ))}
          </div>
        ) : (
          <EmptyState title="No hay cupos este día" description="Abre un cupo para recibir reservas." />
        )}
        {!soloLectura && (
          <button type="button" className="addbtn" style={{ marginTop: 12 }} onClick={() => abrirCupos(ancla)}>
            <Plus className="i14" />
            Abrir cupo este día
          </button>
        )}
      </div>
    );
  };

  const renderMes = () => (
    <div className="mes">
      {DIAS.map((d) => (
        <div key={d} className="mh">
          {d.slice(0, 3)}
        </div>
      ))}
      {celdasDelMes(ancla).map((d) => {
        const cupos = cuposDe(d);
        const ocupados = cupos.reduce((a, c) => a + c.occupied, 0);
        const capacidad = cupos.reduce((a, c) => a + c.capacity, 0);
        return (
          <button
            key={d}
            type="button"
            className={cn('md2', d.slice(0, 7) !== ancla.slice(0, 7) && 'out', d === hoy && 'today')}
            onClick={() => irADia(d)}
          >
            <b>{Number(d.slice(8))}</b>
            {cupos.length ? (
              <>
                <span className="mt">
                  {cupos.length} {cupos.length === 1 ? 'cupo' : 'cupos'}
                </span>
                <span className="bar">
                  <span style={{ width: `${capacidad ? (ocupados / capacidad) * 100 : 0}%` }} />
                </span>
                <span className="mt">
                  {ocupados}/{capacidad} ocupados
                </span>
              </>
            ) : (
              <span className="mt faint">Sin cupos</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sinPersonal = datos.sinPersonal.length;
  const mosaicos = [
    {
      icono: <CalendarRange />,
      color: 'wine' as const,
      valor: datos.cupos.length,
      etiqueta: 'Cupos abiertos',
      sub: 'En este periodo',
      tonoSub: 'neu' as const,
      cargando,
    },
    {
      icono: <CalendarCheck />,
      color: 'info' as const,
      valor: datos.programadas,
      etiqueta: 'Servicios programados',
      sub: 'En este periodo',
      tonoSub: 'neu' as const,
      cargando,
    },
    {
      icono: <UserRoundX />,
      color: 'bad' as const,
      valor: sinPersonal,
      etiqueta: 'Servicios sin personal',
      sub: sinPersonal ? 'Usa “Asignar todo”' : 'Todo asignado',
      tonoSub: sinPersonal ? ('bad' as const) : ('ok' as const),
      cargando,
    },
  ];

  return (
    <>
      <PageHead titulo="Agenda" subtitulo="Un cupo es una franja horaria con la cantidad de servicios que tu empresa puede atender.">
        <FiltrosEstado opciones={OPCIONES_VISTA} valor={vista} onCambiar={cambiarVista} etiquetaAria="Vista de la agenda" />
        {!soloLectura && (
          <button type="button" className="btn pri" onClick={() => abrirCupos(vista === 'dia' ? ancla : null)}>
            <Plus className="i14" />
            Abrir cupo
          </button>
        )}
      </PageHead>

      {!error && <Mosaicos items={mosaicos} />}

      <section className="card">
        <div className="ch" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn sm" aria-label="Anterior" onClick={() => mover(-1)}>
            <ChevronLeft className="i14" />
          </button>
          <button type="button" className="btn sm" disabled={incluyeHoy(vista, ancla, hoy)} onClick={() => fijar({ fecha: '' })}>
            Hoy
          </button>
          <button type="button" className="btn sm" aria-label="Siguiente" onClick={() => mover(1)}>
            <ChevronRight className="i14" />
          </button>
          <h3 style={{ marginLeft: 6 }}>{periodo.titulo}</h3>
          <div className="r">
            <span className="muted" style={{ fontSize: '11.5px' }}>
              {vista === 'mes' ? 'Toca un día para verlo' : 'El número de cada cupo es ocupados/capacidad'}
            </span>
            {!cargando && !error && !soloLectura && sinPersonal > 0 && (
              <button type="button" className="btn sm pri" onClick={() => setPanel({ tipo: 'asignar' })}>
                <WandSparkles className="i14" />
                Asignar todo
              </button>
            )}
          </div>
        </div>
        {cargando ? (
          <EsqueletoCuerpo vista={vista} />
        ) : error || !agenda ? (
          <div className="cb">
            <ErrorState message={error ?? 'No fue posible cargar la agenda.'} onRetry={() => void cargar()} />
          </div>
        ) : vista === 'dia' ? (
          renderDia()
        ) : vista === 'mes' ? (
          renderMes()
        ) : (
          renderSemana()
        )}
      </section>

      {panel?.tipo === 'abrir' && <PanelAbrirCupos fechaInicial={panel.fecha} onClose={cerrarPanel} onCambio={() => cargar(true)} />}
      {panel?.tipo === 'editar' && (
        <PanelEditarCupo key={panel.cupo.id} cupo={panel.cupo} soloLectura={soloLectura} onClose={cerrarPanel} onCambio={() => cargar(true)} />
      )}
      {panel?.tipo === 'asignar' && <DialogoAsignarTodo reservas={datos.sinPersonal} onClose={cerrarPanel} onCambio={() => cargar(true)} />}
    </>
  );
};

export default CalendarPageView;
