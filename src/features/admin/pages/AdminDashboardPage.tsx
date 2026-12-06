import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import {
  adminBookingRepo,
  adminCompanyRepo,
  adminReviewRepo,
  adminTicketRepo,
  adminVerificationRepo,
} from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { STATUS_LABELS } from '@/utils/metrics';
import { mensajeError } from '../components/Lista';
import type { AdminBookingStatus, Page } from '../types';

/** Resultado de un indicador: el total que reporta la API o el error de esa consulta. */
type Indicador = { ok: true; total: number } | { ok: false; error: unknown };

async function contar<T>(consulta: () => Promise<Page<T>>): Promise<Indicador> {
  try {
    return { ok: true, total: (await consulta()).total };
  } catch (error) {
    return { ok: false, error };
  }
}

const ESTADOS_RESERVA: AdminBookingStatus[] = ['agendada', 'confirmada', 'en_camino', 'en_ejecucion', 'completada', 'cancelada'];

interface Datos {
  reservas: Indicador;
  porEstado: Record<AdminBookingStatus, Indicador>;
  certificadas?: Indicador;
  pendientes?: Indicador;
  verificaciones?: Indicador;
  ticketsAbiertos?: Indicador;
  ticketsVencidos?: Indicador;
  resenasReportadas?: Indicador;
}

const valor = (i: Indicador | undefined): string => (i && i.ok ? String(i.total) : '—');
const fallo = (i: Indicador | undefined): string | null => (i && !i.ok ? mensajeError(i.error, 'No se pudo consultar.') : null);

/**
 * A02 · Dashboard global (/admin/dashboard). Cada tarjeta es el `total` que devuelve la API con el
 * filtro correspondiente (limite=1); si una consulta falla, esa tarjeta muestra el error y las demás
 * siguen funcionando. Las cifras no se calculan en el navegador.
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
    const puede = (p: Parameters<typeof hasPermission>[1]) => hasPermission(user.role, p);

    const [reservas, ...estados] = await Promise.all([
      contar(() => adminBookingRepo.list(uno)),
      ...ESTADOS_RESERVA.map((estado) => contar(() => adminBookingRepo.list({ ...uno, estado }))),
    ]);
    const porEstado = Object.fromEntries(ESTADOS_RESERVA.map((e, i) => [e, estados[i]])) as Datos['porEstado'];

    const [certificadas, pendientes, verificaciones, ticketsAbiertos, ticketsVencidos, resenasReportadas] = await Promise.all([
      puede('companies:view') ? contar(() => adminCompanyRepo.list({ ...uno, estado: 'certificada' })) : undefined,
      puede('companies:view') ? contar(() => adminCompanyRepo.list({ ...uno, estado: 'pendiente' })) : undefined,
      puede('verifications:review') ? contar(() => adminVerificationRepo.list({ ...uno, estado: 'pendiente' })) : undefined,
      puede('tickets:manage') ? contar(() => adminTicketRepo.list({ ...uno, estado: 'abierto' })) : undefined,
      puede('tickets:manage') ? contar(() => adminTicketRepo.list({ ...uno, sla: 'vencido' })) : undefined,
      puede('reviews:moderate') ? contar(() => adminReviewRepo.list({ ...uno, estadoModeracion: 'reportada' })) : undefined,
    ]);

    setData({ reservas, porEstado, certificadas, pendientes, verificaciones, ticketsAbiertos, ticketsVencidos, resenasReportadas });
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !user || !data) return <LoadingSkeleton rows={5} />;

  const maxEstado = Math.max(1, ...ESTADOS_RESERVA.map((e) => (data.porEstado[e].ok ? (data.porEstado[e] as { total: number }).total : 0)));
  const errores = [data.reservas, data.certificadas, data.pendientes, data.verificaciones, data.ticketsAbiertos, data.ticketsVencidos, data.resenasReportadas]
    .map(fallo)
    .filter((e): e is string => e !== null);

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
        {hasPermission(user.role, 'bookings:view') && (
          <div className="kpi c1" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/reservas')}>
            <div className="lb">Reservas totales</div>
            <div className="vl">{valor(data.reservas)}</div>
            <div className="dl">{valor(data.porEstado.confirmada)} confirmadas</div>
          </div>
        )}
        {data.certificadas && (
          <div className="kpi c2" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/empresas')}>
            <div className="lb">Empresas certificadas</div>
            <div className="vl">{valor(data.certificadas)}</div>
            <div className="dl">{valor(data.pendientes)} pendientes</div>
          </div>
        )}
        {data.verificaciones && (
          <div className="kpi c3" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/verificaciones?estado=pendiente')}>
            <div className="lb">Verificaciones pendientes</div>
            <div className="vl">{valor(data.verificaciones)}</div>
            <div className="dl">Personal y empresas por revisar</div>
          </div>
        )}
        {data.ticketsAbiertos && (
          <div className="kpi c4" style={{ cursor: 'pointer' }} onClick={() => navigate('/admin/soporte?estado=abierto')}>
            <div className="lb">Tickets abiertos</div>
            <div className="vl">{valor(data.ticketsAbiertos)}</div>
            <div className="dl">
              {valor(data.ticketsVencidos)} con SLA vencido
              {data.resenasReportadas ? ` · ${valor(data.resenasReportadas)} reseñas reportadas` : ''}
            </div>
          </div>
        )}
      </div>

      {hasPermission(user.role, 'bookings:view') && (
        <div className="proto-card" style={{ marginTop: 16 }}>
          <div className="cardhead">
            <div className="t">Reservas por estado · {valor(data.reservas)} en total</div>
            <div className="a" onClick={() => navigate('/admin/reservas')} role="button" tabIndex={0}>
              Supervisar reservas
            </div>
          </div>
          <div className="bars">
            {ESTADOS_RESERVA.map((estado) => {
              const ind = data.porEstado[estado];
              const total = ind.ok ? ind.total : 0;
              return (
                <div
                  key={estado}
                  className={`bar ${estado === 'confirmada' ? 'hl' : ''}`}
                  title={`${STATUS_LABELS[estado]}: ${valor(ind)}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/admin/reservas?estado=${estado}`)}
                >
                  <div className="col" style={{ height: `${Math.max(8, Math.round((total / maxEstado) * 100))}%` }} />
                  <div className="lb">
                    {STATUS_LABELS[estado]} ({valor(ind)})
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
