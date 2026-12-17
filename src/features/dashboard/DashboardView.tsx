import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  CalendarRange,
  ChevronRight,
  ClipboardList,
  Eye,
  Flag,
  Receipt,
  ShieldAlert,
  Star,
  UserRoundX,
  Wallet,
} from 'lucide-react';
import {
  availabilityRepository,
  bookingRepository,
  companyRepository,
  financeRepository,
  staffRepository,
} from '@/repositories';
import type { Booking } from '@/types';
import { PageHead } from '@/components/ui/PageHead';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Tabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Persona } from '@/components/ui/Persona';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { Anillo } from '@/components/ui/graficos/Anillo';
import { FilasAlerta } from '@/components/ui/graficos/FilasAlerta';
import { ParticipacionCategoria } from '@/components/ui/graficos/ParticipacionCategoria';
import { useConsulta, type EstadoConsulta } from '@/hooks/useConsulta';
import { useAvisosStore } from '@/features/cuenta-portal/avisosStore';
import { getErrorMessage } from '@/lib/api';
import { useAuthStore, useSoloLectura } from '@/store/authStore';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { dineroRD, fechaConDia, fechaLarga, hora12, primerNombre } from '@/utils/formato';
import { PrimerosPasos } from './PrimerosPasos';

const porcentaje = (tasa: number | null): number | null => (tasa === null ? null : Math.round(tasa * 100));

/** Esqueleto mientras llega el dato, error con «Reintentar» si falla y, si no, el contenido. */
function Bloque<T>({
  consulta,
  alto,
  children,
}: {
  consulta: EstadoConsulta<T>;
  alto: number;
  children: (dato: T) => React.ReactNode;
}): JSX.Element {
  if (consulta.cargando) return <div className="skel" style={{ height: alto }} />;
  if (consulta.error !== null || consulta.dato === null) {
    return <ErrorState message={getErrorMessage(consulta.error, 'No se pudo consultar.')} onRetry={consulta.recargar} />;
  }
  return <>{children(consulta.dato)}</>;
}

/**
 * M02-V02 · Dashboard de la empresa. Cada bloque tiene su propia consulta: si una falla, solo su mosaico o su
 * tarjeta muestra el error con «Reintentar». Los totales los entrega la API (el navegador no suma): servicios
 * de hoy y reservas sin personal de `GET /empresa/agenda`, ingresos e indicadores de `GET /empresa/metricas`,
 * «Requieren revisión» es el `total` de `GET /empresa/reservas?requiereRevision=true` y la calificación sale
 * del perfil.
 */
export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();
  const user = useAuthStore((s) => s.user);
  const sinLeer = useAvisosStore((s) => s.sinLeer);
  const hoy = useMemo(() => hoyEnSantoDomingo(), []);

  const agenda = useConsulta(() => availabilityRepository.getAgenda({ from: hoy, to: hoy, view: 'dia' }));
  const metricas = useConsulta(() => financeRepository.getMetrics({ from: `${hoy.slice(0, 8)}01`, to: hoy }));
  const revision = useConsulta(() => bookingRepository.list({ requiresReview: true, limite: 1 }));
  const perfil = useConsulta(() => companyRepository.getProfile());
  const recientes = useConsulta(() => bookingRepository.list({ limite: 6 }));
  const personal = useConsulta(() => staffRepository.list());

  const serviciosHoy = (agenda.dato?.slots ?? [])
    .flatMap((cupo) => cupo.bookings)
    .filter((reserva) => reserva.status !== 'cancelada')
    .sort((a, b) => a.time.localeCompare(b.time));
  const sinPersonal = serviciosHoy.filter((reserva) => !reserva.staffId).length;
  const conVerificacionPendiente = personal.dato?.filter((p) => p.status !== 'aprobada').length;

  const estado = (consulta: EstadoConsulta<unknown>) => ({
    cargando: consulta.cargando,
    error: consulta.error !== null,
    alReintentar: consulta.recargar,
  });

  return (
    <div>
      {!soloLectura && <PrimerosPasos />}
      <PageHead titulo="Dashboard" subtitulo={`${fechaConDia(hoy)} · Bienvenido, ${primerNombre(user?.nombres)}`}>
        <Link className="btn" to="/empresa/agenda">
          <CalendarRange className="i14" />
          Ver agenda
        </Link>
        <Link className="btn pri" to="/empresa/reservas">
          <ClipboardList className="i14" />
          Ver reservas
        </Link>
      </PageHead>

      <Mosaicos
        items={[
          {
            icono: <CalendarCheck />,
            color: 'wine',
            valor: serviciosHoy.length,
            etiqueta: 'Servicios hoy',
            sub: `${sinPersonal} sin personal asignado`,
            tonoSub: 'bad',
            ruta: '/empresa/agenda',
            ...estado(agenda),
          },
          {
            icono: <UserRoundX />,
            color: 'tang',
            valor: agenda.dato?.unassigned.length,
            etiqueta: 'Reservas por asignar',
            sub: 'Asigna personal antes de la hora',
            ruta: '/empresa/agenda',
            ...estado(agenda),
          },
          {
            icono: <Wallet />,
            color: 'ok',
            valor: metricas.dato && dineroRD(metricas.dato.grossIncome),
            etiqueta: 'Ingresos del mes',
            sub: metricas.dato && `${dineroRD(metricas.dato.netIncome)} netos`,
            ruta: '/empresa/ingresos',
            ...estado(metricas),
          },
          {
            icono: <Flag />,
            color: 'bad',
            valor: revision.dato?.total,
            etiqueta: 'Requieren revisión',
            sub: 'Atrasadas o con personal retirado',
            ruta: '/empresa/reservas?requiereRevision=true',
            ...estado(revision),
          },
          {
            icono: <Star />,
            color: 'warn',
            valor: perfil.dato && (perfil.dato.totalReviews > 0 ? perfil.dato.rating.toFixed(1) : '—'),
            etiqueta: 'Calificación',
            sub: perfil.dato && `${perfil.dato.totalReviews} ${perfil.dato.totalReviews === 1 ? 'reseña' : 'reseñas'}`,
            ruta: '/empresa/resenas',
            ...estado(perfil),
          },
        ]}
      />

      <div className="grid2 stretch" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <Tarjeta
          titulo="Servicios completados por categoría"
          descripcion="Mes en curso"
          derecha={
            <Link className="btn sm ghost" to="/empresa/metricas">
              Ver métricas
              <ChevronRight className="i14" />
            </Link>
          }
        >
          <Bloque consulta={metricas} alto={200}>
            {(m) => <ParticipacionCategoria lista={m.servicesByCategory} />}
          </Bloque>
        </Tarjeta>
        <Tarjeta titulo="Indicadores del mes">
          <Bloque consulta={metricas} alto={200}>
            {(m) => (
              <>
                <Anillo
                  porcentaje={porcentaje(m.punctuality.rate)}
                  titulo="Puntualidad"
                  subtitulo={`${m.punctuality.onTime} de ${m.punctuality.measured} llegadas a tiempo (±${m.punctualityToleranceMinutes} min)`}
                />
                <Anillo
                  porcentaje={porcentaje(m.repurchase.rate)}
                  titulo="Hogares que repiten"
                  subtitulo={`${m.repurchase.repeating} de ${m.repurchase.households} hogares`}
                />
                <div className="ind">
                  <div
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: '50%',
                      background: 'var(--soft)',
                      border: '1px solid var(--line)',
                      display: 'grid',
                      placeItems: 'center',
                      color: 'var(--wine)',
                      flexShrink: 0,
                    }}
                  >
                    <Receipt />
                  </div>
                  <div>
                    <div className="t">{dineroRD(m.averageTicket)}</div>
                    <div className="s">Ticket promedio por reserva pagada</div>
                  </div>
                </div>
              </>
            )}
          </Bloque>
        </Tarjeta>
      </div>

      <div className="grid2 stretch" style={{ marginTop: 16, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.6fr)' }}>
        <Tarjeta titulo="Panel de atención">
          <FilasAlerta
            filas={[
              {
                texto: 'Reservas sin personal asignado',
                cantidad: agenda.dato?.unassigned.length ?? '—',
                tono: 'bad',
                ruta: '/empresa/agenda',
                icono: <UserRoundX className="i14" />,
              },
              {
                texto: 'Reservas que requieren revisión',
                cantidad: revision.dato?.total ?? '—',
                tono: 'tang',
                ruta: '/empresa/reservas?requiereRevision=true',
                icono: <Flag className="i14" />,
              },
              {
                texto: 'Personal con verificación pendiente o rechazada',
                cantidad: conVerificacionPendiente ?? '—',
                tono: 'wine',
                ruta: '/empresa/personal',
                icono: <ShieldAlert className="i14" />,
              },
              {
                texto: 'Avisos sin leer',
                cantidad: sinLeer ?? '—',
                tono: 'info',
                ruta: '/empresa/avisos',
                icono: <Bell className="i14" />,
              },
            ]}
          />
        </Tarjeta>
        <Tarjeta
          titulo="Agenda del día"
          plana
          derecha={
            <Link className="btn sm ghost" to="/empresa/agenda">
              Agenda
              <ChevronRight className="i14" />
            </Link>
          }
        >
          <Bloque consulta={agenda} alto={200}>
            {() =>
              serviciosHoy.length === 0 ? (
                <EmptyState title="No hay servicios programados para hoy" description="" />
              ) : (
                <div className="agenda-day">
                  {serviciosHoy.map((reserva) => {
                    const [etiqueta, tono] = ESTADO_RESERVA[reserva.status];
                    return (
                      <Link key={reserva.id} className="agi" to={`/empresa/reservas/${reserva.id}`}>
                        <span className="h">{hora12(reserva.time)}</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {reserva.category} · <span className="mono">{reserva.code}</span>
                          </div>
                          <div className="muted" style={{ fontSize: '11.5px' }}>
                            {reserva.sector} · {reserva.staffName ?? <span className="t-bad">Sin personal</span>}
                          </div>
                        </div>
                        <Badge tono={tono}>{etiqueta}</Badge>
                      </Link>
                    );
                  })}
                </div>
              )
            }
          </Bloque>
        </Tarjeta>
      </div>

      <div style={{ marginTop: 16 }}>
        <Tarjeta
          titulo="Reservas recientes"
          plana
          derecha={
            <Link className="btn sm ghost" to="/empresa/reservas">
              Ver todas
              <ChevronRight className="i14" />
            </Link>
          }
        >
          <Bloque consulta={recientes} alto={200}>
            {({ items }) =>
              items.length === 0 ? (
                <EmptyState title="Todavía no tienes reservas" description="" />
              ) : (
                <>
                  <Tabla<Booking>
                    columnas={[
                      { clave: 'reserva', titulo: 'Reserva', celda: (r) => <b className="mono">{r.code}</b> },
                      { clave: 'servicio', titulo: 'Servicio', celda: (r) => r.serviceName },
                      {
                        clave: 'fecha',
                        titulo: 'Fecha',
                        celda: (r) => (
                          <>
                            {fechaLarga(r.date)} <span className="muted">· {hora12(r.time)}</span>
                          </>
                        ),
                      },
                      { clave: 'zona', titulo: 'Zona', celda: (r) => r.zone },
                      {
                        clave: 'personal',
                        titulo: 'Personal asignado',
                        celda: (r) =>
                          r.assignedStaffName ? (
                            <Persona nombre={r.assignedStaffName} color="#CE4257" />
                          ) : (
                            <Badge tono="warn">Sin asignar</Badge>
                          ),
                      },
                      {
                        clave: 'estado',
                        titulo: 'Estado',
                        celda: (r) => (
                          <Badge tono={ESTADO_RESERVA[r.status][1]}>{ESTADO_RESERVA[r.status][0]}</Badge>
                        ),
                      },
                      { clave: 'monto', titulo: 'Monto', num: true, celda: (r) => <b>{dineroRD(r.totalAmount)}</b> },
                      {
                        clave: 'ver',
                        titulo: '',
                        num: true,
                        sinEtiqueta: true,
                        celda: (r) => (
                          <Link className="btn sm" to={`/empresa/reservas/${r.id}`}>
                            <Eye className="i14" />
                            Ver
                          </Link>
                        ),
                      },
                    ]}
                    filas={items}
                    idFila={(r) => r.id}
                    alAbrir={(r) => navigate(`/empresa/reservas/${r.id}`)}
                  />
                  <div className="tfoot">
                    <span>
                      {items.length} {items.length === 1 ? 'reserva' : 'reservas'}
                    </span>
                  </div>
                </>
              )
            }
          </Bloque>
        </Tarjeta>
      </div>
    </div>
  );
};

export default DashboardView;
