import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import {
  adminBookingRepo,
  adminCompanyRepo,
  adminReportRepo,
  adminReviewRepo,
  adminTicketRepo,
  adminVerificationRepo,
} from '../services';
import { useAdminAuthStore } from '../store';
import { tieneCapacidad, type Capacidad } from '../capacidades';
import { STATUS_LABELS } from '@/utils/metrics';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { mensajeError } from '../components/Lista';
import { enTandas } from '@/utils/enTandas';
import type { AdminBookingStatus, Page } from '../types';

/** Resultado de un indicador: el valor que reporta la API o el error de esa consulta. */
type Resultado<T> = { ok: true; valor: T } | { ok: false; error: unknown };
type Indicador = Resultado<number>;

async function intentar<T>(consulta: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, valor: await consulta() };
  } catch (error) {
    return { ok: false, error };
  }
}

const total = <T,>(consulta: () => Promise<Page<T>>) => () => intentar(async () => (await consulta()).total);

const ESTADOS_RESERVA: AdminBookingStatus[] = ['agendada', 'confirmada', 'en_camino', 'en_ejecucion', 'completada', 'cancelada'];

type ClaveIndicador =
  | 'reservas'
  | 'revision'
  | 'certificadas'
  | 'pendientes'
  | 'verificaciones'
  | 'ticketsAbiertos'
  | 'ticketsVencidos'
  | 'resenasReportadas';

interface Datos {
  indicadores: Partial<Record<ClaveIndicador, Indicador>>;
  /** Reservas creadas en los últimos 12 meses por estado (`GET /admin/reportes/reservas`). */
  porEstado?: Resultado<Record<string, number>>;
}

const valor = (i: Indicador | undefined): string => (i && i.ok ? String(i.valor) : '—');
const fallo = (i: Resultado<unknown> | undefined): string | null =>
  i && !i.ok ? mensajeError(i.error, 'No se pudo consultar.') : null;

/**
 * A02 · Dashboard global (/admin/dashboard). Cada tarjeta es el `total` que devuelve la API con el
 * filtro correspondiente (limite=1), incluida "Requieren revisión" (`requiereRevision=true`, DEC-06), y el gráfico por estado sale de un solo reporte del servidor.
 * Solo se piden los indicadores que permiten las capacidades de `GET /yo`, y como mucho tres a la vez.
 * Si una consulta falla, esa tarjeta muestra el error y las demás siguen funcionando.
 */
export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Datos | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const uno = { pagina: 1, limite: 1 };
    const puede = (c: Capacidad) => tieneCapacidad(user, c);
    const hoy = hoyEnSantoDomingo();
    const haceUnAno = toISODate(addDays(parseLocalDate(hoy), -364));

    const consultas: [ClaveIndicador, () => Promise<Indicador>][] = [];
    if (puede('view_bookings')) {
      consultas.push(['reservas', total(() => adminBookingRepo.list(uno))]);
      consultas.push(['revision', total(() => adminBookingRepo.list({ ...uno, requiereRevision: 'true' }))]);
    }
    if (puede('view_companies')) {
      consultas.push(['certificadas', total(() => adminCompanyRepo.list({ ...uno, estado: 'certificada' }))]);
      consultas.push(['pendientes', total(() => adminCompanyRepo.list({ ...uno, estado: 'pendiente' }))]);
    }
    if (puede('certify_companies')) {
      consultas.push(['verificaciones', total(() => adminVerificationRepo.list({ ...uno, estado: 'pendiente' }))]);
    }
    if (puede('support_operations')) {
      consultas.push(['ticketsAbiertos', total(() => adminTicketRepo.list({ ...uno, estado: 'abierto' }))]);
      consultas.push(['ticketsVencidos', total(() => adminTicketRepo.list({ ...uno, sla: 'vencido' }))]);
      consultas.push(['resenasReportadas', total(() => adminReviewRepo.list({ ...uno, estadoModeracion: 'reportada' }))]);
    }
    const conGrafico = puede('view_bookings') && puede('view_reports');
    const tareas: (() => Promise<Resultado<unknown>>)[] = consultas.map(([, tarea]) => tarea);
    if (conGrafico) {
      tareas.push(() =>
        intentar(async () => {
          const reporte = await adminReportRepo.get('reservas', { desde: haceUnAno, hasta: hoy });
          return Object.fromEntries(reporte.rows.map((f) => [f.key, f.count]));
        })
      );
    }

    const resultados = await enTandas(tareas);
    const indicadores = Object.fromEntries(consultas.map(([clave], i) => [clave, resultados[i] as Indicador]));
    const porEstado = conGrafico ? (resultados[consultas.length] as Resultado<Record<string, number>>) : undefined;
    setData({ indicadores, porEstado });
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !user || !data) return <LoadingSkeleton rows={5} />;

  const ind = data.indicadores;
  const conteo = (estado: string): number | null =>
    data.porEstado?.ok ? data.porEstado.valor[estado] ?? 0 : null;
  const maxEstado = Math.max(1, ...ESTADOS_RESERVA.map((e) => conteo(e) ?? 0));
  const errores = [...Object.values(ind), data.porEstado].map(fallo).filter((e): e is string => e !== null);

  return (
    <div className="proto-pane">
      {errores.length > 0 && (
        <div className="proto-card" style={{ marginBottom: 12, borderColor: 'var(--red)' }} role="alert">
          <div className="proto-muted">
            Algunos indicadores no se pudieron cargar: {errores[0]}{' '}
            <button className="tbtn" onClick={load}>
              Reintentar
            </button>
          </div>
        </div>
      )}

      <div className="kpis">
        {ind.reservas && (
          <div className="kpi c1" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/reservas')}>
            <div className="lb">Reservas totales</div>
            <div className="vl">{valor(ind.reservas)}</div>
            <div className="dl">
              {conteo('confirmada') === null ? 'Todas las reservas' : `${conteo('confirmada')} confirmadas en los últimos 12 meses`}
            </div>
          </div>
        )}
        {ind.revision && (
          <div
            className="kpi c3"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/admin/reservas?requiereRevision=true')}
            aria-label={`Requieren revisión: ${valor(ind.revision)}`}
          >
            <div className="lb">Requieren revisión</div>
            <div className="vl">{valor(ind.revision)}</div>
            <div className="dl">Reservas atrasadas o con personal retirado</div>
          </div>
        )}
        {ind.certificadas && (
          <div className="kpi c2" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/empresas')}>
            <div className="lb">Empresas certificadas</div>
            <div className="vl">{valor(ind.certificadas)}</div>
            <div className="dl">{valor(ind.pendientes)} pendientes</div>
          </div>
        )}
        {ind.verificaciones && (
          <div className="kpi c3" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/verificaciones?estado=pendiente')}>
            <div className="lb">Verificaciones pendientes</div>
            <div className="vl">{valor(ind.verificaciones)}</div>
            <div className="dl">Personal y empresas por revisar</div>
          </div>
        )}
        {ind.ticketsAbiertos && (
          <div className="kpi c4" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/soporte?estado=abierto')}>
            <div className="lb">Tickets abiertos</div>
            <div className="vl">{valor(ind.ticketsAbiertos)}</div>
            <div className="dl">
              {valor(ind.ticketsVencidos)} con SLA vencido
              {ind.resenasReportadas ? ` · ${valor(ind.resenasReportadas)} reseñas reportadas` : ''}
            </div>
          </div>
        )}
      </div>

      {data.porEstado && (
        <div className="proto-card" style={{ marginTop: 16 }}>
          <div className="cardhead">
            <div className="t">Reservas por estado · creadas en los últimos 12 meses</div>
            <div className="a" onClick={() => navigate('/admin/reservas')} role="button" tabIndex={0}>
              Supervisar reservas
            </div>
          </div>
          <div className="bars">
            {ESTADOS_RESERVA.map((estado) => {
              const n = conteo(estado);
              return (
                <div
                  key={estado}
                  className={`bar ${estado === 'confirmada' ? 'hl' : ''}`}
                  title={`${STATUS_LABELS[estado]}: ${n ?? '—'}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/admin/reservas?estado=${estado}`)}
                >
                  <div className="col" style={{ height: `${Math.max(8, Math.round(((n ?? 0) / maxEstado) * 100))}%` }} />
                  <div className="lb">
                    {STATUS_LABELS[estado]} ({n ?? '—'})
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
