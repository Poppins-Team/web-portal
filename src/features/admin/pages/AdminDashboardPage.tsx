import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlarmClockOff,
  Banknote,
  Building2,
  CalendarDays,
  ChartColumn,
  ChevronRight,
  Flag,
  LifeBuoy,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Tabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { Dona } from '@/components/ui/graficos/Dona';
import { FilasAlerta } from '@/components/ui/graficos/FilasAlerta';
import { GraficoBarras } from '@/components/ui/graficos/GraficoBarras';
import { useConsulta, type EstadoConsulta } from '@/hooks/useConsulta';
import { getErrorMessage } from '@/lib/api';
import { addDays, fechaSD, hoyEnSantoDomingo, horaSD, parseLocalDate, toISODate } from '@/utils/dates';
import { dineroRD, fechaConDia, fechaCorta, hora12, primerNombre } from '@/utils/formato';
import {
  adminBookingRepo,
  adminCompanyRepo,
  adminFinanceRepo,
  adminReportRepo,
  adminReviewRepo,
  adminTicketRepo,
  adminVerificationRepo,
} from '../services';
import { useAdminAuthStore } from '../store';
import { tieneCapacidad } from '../capacidades';
import type { AdminBookingRow, AdminBookingStatus } from '../types';

const ESTADOS: AdminBookingStatus[] = ['agendada', 'confirmada', 'en_camino', 'en_ejecucion', 'completada', 'cancelada'];

const COLOR_ESTADO: Record<AdminBookingStatus, string> = {
  agendada: '#B8A9A4',
  confirmada: '#2F5E8C',
  en_camino: '#FF9B54',
  en_ejecucion: '#E0A030',
  completada: '#2E7D4F',
  cancelada: '#B8304A',
};

const UNO = { pagina: 1, limite: 1 };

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

/** Estado de un mosaico que depende de una o más consultas: «Reintentar» recarga solo las que fallaron. */
function estado(...consultas: EstadoConsulta<unknown>[]) {
  return {
    cargando: consultas.some((c) => c.cargando),
    error: consultas.some((c) => c.error !== null),
    alReintentar: () => consultas.filter((c) => c.error !== null).forEach((c) => c.recargar()),
  };
}

const cantidad = (consulta: EstadoConsulta<number>): React.ReactNode =>
  consulta.dato ?? <span title={consulta.error !== null ? getErrorMessage(consulta.error, 'No se pudo consultar.') : undefined}>—</span>;

/**
 * M02-V01 · Dashboard global (/admin/dashboard). Cada número es lo que devuelve la API (el `total` con `limite=1` o un
 * reporte); el navegador no suma. Cada mosaico, alerta y tarjeta se muestra y se consulta solo si el nivel tiene su
 * capacidad en `GET /yo`. Cada consulta es independiente: si una falla, solo su mosaico o tarjeta muestra el error con
 * «Reintentar». Como mucho tres consultas en vuelo a la vez.
 */
export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAdminAuthStore((s) => s.user);
  const puede = (...capacidades: Parameters<typeof tieneCapacidad>[1][]) => capacidades.every((c) => tieneCapacidad(user, c));

  const verReservas = puede('view_bookings');
  const verReservasYReportes = puede('view_bookings', 'view_reports');
  const verEmpresas = puede('view_companies');
  const verVerificaciones = puede('certify_companies');
  const verSoporte = puede('support_operations');
  const verIngresos = puede('view_payments', 'view_reports');
  const verReembolsos = puede('finance_operations');

  const hoy = useMemo(() => hoyEnSantoDomingo(), []);
  const haceUnAno = toISODate(addDays(parseLocalDate(hoy), -364));
  const inicioMes = `${hoy.slice(0, 8)}01`;

  const reservas = useConsulta(
    async () => {
      const reporte = await adminReportRepo.get('reservas', { desde: haceUnAno, hasta: hoy });
      return Object.fromEntries(reporte.rows.map((f) => [f.key, f.count]));
    },
    verReservasYReportes,
    true
  );
  const revision = useConsulta(
    async () => (await adminBookingRepo.list({ ...UNO, requiereRevision: 'true' })).total,
    verReservas,
    true
  );
  const certificadas = useConsulta(async () => (await adminCompanyRepo.list({ ...UNO, estado: 'certificada' })).total, verEmpresas, true);
  const empresasPendientes = useConsulta(async () => (await adminCompanyRepo.list({ ...UNO, estado: 'pendiente' })).total, verEmpresas, true);
  const verificaciones = useConsulta(
    async () => (await adminVerificationRepo.list({ ...UNO, estado: 'pendiente' })).total,
    verVerificaciones,
    true
  );
  const ticketsAbiertos = useConsulta(async () => (await adminTicketRepo.list({ ...UNO, estado: 'abierto' })).total, verSoporte, true);
  const ticketsVencidos = useConsulta(async () => (await adminTicketRepo.list({ ...UNO, sla: 'vencido' })).total, verSoporte, true);
  const resenas = useConsulta(
    async () => (await adminReviewRepo.list({ ...UNO, estadoModeracion: 'reportada' })).total,
    verSoporte,
    true
  );
  const ingresos = useConsulta(() => adminReportRepo.get('ingresos', { desde: inicioMes, hasta: hoy }), verIngresos, true);
  const reembolsos = useConsulta(async () => (await adminFinanceRepo.listPendingRefunds(UNO)).total, verReembolsos, true);
  const ultimas = useConsulta(async () => (await adminBookingRepo.list({ pagina: 1, limite: 6 })).items, verReservas, true);

  const porEstado = (estadoReserva: AdminBookingStatus) => reservas.dato?.[estadoReserva] ?? 0;
  const pendientes = empresasPendientes.dato ?? 0;

  const mosaicos = [
    verReservasYReportes && {
      icono: <CalendarDays />,
      color: 'info' as const,
      valor: reservas.dato && ESTADOS.reduce((suma, e) => suma + porEstado(e), 0),
      etiqueta: 'Reservas totales',
      sub: reservas.dato && `${porEstado('confirmada')} confirmadas en 12 meses`,
      tonoSub: 'info' as const,
      ruta: '/admin/reservas',
      ...estado(reservas),
    },
    verReservas && {
      icono: <Flag />,
      color: 'bad' as const,
      valor: revision.dato,
      etiqueta: 'Requieren revisión',
      sub: 'Atrasadas o con personal retirado',
      ruta: '/admin/reservas?requiereRevision=true',
      ...estado(revision),
    },
    verEmpresas && {
      icono: <Building2 />,
      color: 'ok' as const,
      valor: certificadas.dato,
      etiqueta: 'Empresas certificadas',
      sub: empresasPendientes.dato !== null && `${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'} de certificar`,
      tonoSub: 'warn' as const,
      ruta: '/admin/empresas',
      ...estado(certificadas, empresasPendientes),
    },
    verVerificaciones && {
      icono: <ShieldCheck />,
      color: 'warn' as const,
      valor: verificaciones.dato,
      etiqueta: 'Verificaciones pendientes',
      sub: 'Personal y empresas por revisar',
      ruta: '/admin/verificaciones?estado=pendiente',
      ...estado(verificaciones),
    },
    verSoporte && {
      icono: <LifeBuoy />,
      color: 'tang' as const,
      valor: ticketsAbiertos.dato,
      etiqueta: 'Tickets abiertos',
      sub: ticketsVencidos.dato !== null && `${ticketsVencidos.dato} con SLA vencido`,
      tonoSub: 'bad' as const,
      ruta: '/admin/soporte?estado=abierto',
      ...estado(ticketsAbiertos, ticketsVencidos),
    },
    verIngresos && {
      icono: <Banknote />,
      color: 'wine' as const,
      valor: ingresos.dato && dineroRD(ingresos.dato.totals?.grossRD ?? 0),
      etiqueta: 'Ingreso bruto del mes',
      sub: ingresos.dato && `${dineroRD(ingresos.dato.totals?.commissionRD ?? 0)} de comisión`,
      ruta: '/admin/pagos',
      ...estado(ingresos),
    },
  ].filter((m) => m !== false);

  const alertas = [
    verReservas && {
      texto: 'Reservas que requieren revisión',
      cantidad: cantidad(revision),
      tono: 'bad' as const,
      ruta: '/admin/reservas?requiereRevision=true',
      icono: <Flag className="i14" />,
    },
    verSoporte && {
      texto: 'Tickets con SLA vencido',
      cantidad: cantidad(ticketsVencidos),
      tono: 'tang' as const,
      ruta: '/admin/soporte?sla=vencido',
      icono: <AlarmClockOff className="i14" />,
    },
    verVerificaciones && {
      texto: 'Verificaciones pendientes',
      cantidad: cantidad(verificaciones),
      tono: 'warn' as const,
      ruta: '/admin/verificaciones?estado=pendiente',
      icono: <ShieldAlert className="i14" />,
    },
    verSoporte && {
      texto: 'Reseñas reportadas',
      cantidad: cantidad(resenas),
      tono: 'wine' as const,
      ruta: '/admin/resenas?estadoModeracion=reportada',
      icono: <MessageSquareWarning className="i14" />,
    },
    verEmpresas && {
      texto: 'Empresas pendientes de certificar',
      cantidad: cantidad(empresasPendientes),
      tono: 'info' as const,
      ruta: '/admin/empresas?estado=pendiente',
      icono: <Building2 className="i14" />,
    },
    verReembolsos && {
      texto: 'Reembolsos pendientes',
      cantidad: cantidad(reembolsos),
      tono: 'bad' as const,
      ruta: '/admin/pagos?vista=pendientes',
      icono: <Undo2 className="i14" />,
    },
  ].filter((a) => a !== false);

  const tarjetaAlertas = alertas.length > 0 && (
    <Tarjeta titulo="Panel de alertas">
      <FilasAlerta filas={alertas} />
    </Tarjeta>
  );

  const tarjetaUltimas = verReservas && (
    <Tarjeta
      titulo="Últimas reservas"
      plana
      derecha={
        <Link className="btn sm ghost" to="/admin/reservas">
          Ver todas
          <ChevronRight className="i14" />
        </Link>
      }
    >
      <Bloque consulta={ultimas} alto={250}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState title="Todavía no hay reservas" description="" />
          ) : (
            <>
              <Tabla<AdminBookingRow>
                columnas={[
                  { clave: 'reserva', titulo: 'Reserva', celda: (r) => <b className="mono">{r.code}</b> },
                  { clave: 'empresa', titulo: 'Empresa', celda: (r) => r.companyName },
                  {
                    clave: 'fecha',
                    titulo: 'Fecha',
                    celda: (r) => (
                      <>
                        {fechaCorta(fechaSD(r.dateTime))} <span className="muted">· {hora12(horaSD(r.dateTime))}</span>
                      </>
                    ),
                  },
                  {
                    clave: 'estado',
                    titulo: 'Estado',
                    celda: (r) => <Badge tono={ESTADO_RESERVA[r.status][1]}>{ESTADO_RESERVA[r.status][0]}</Badge>,
                  },
                  { clave: 'total', titulo: 'Total', num: true, celda: (r) => <b>{dineroRD(r.totalRD)}</b> },
                ]}
                filas={items}
                idFila={(r) => r.id}
                alAbrir={(r) => navigate(`/admin/reservas/${r.id}`)}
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
  );

  return (
    <div>
      <PageHead titulo="Dashboard" subtitulo={`${fechaConDia(hoy)} · Bienvenido, ${primerNombre(user?.nombres)}`}>
        {verReservasYReportes && (
          <Link className="btn" to="/admin/reportes">
            <ChartColumn className="i14" />
            Reportes
          </Link>
        )}
        {verReservas && (
          <Link className="btn pri" to="/admin/reservas">
            <CalendarDays className="i14" />
            Supervisar reservas
          </Link>
        )}
      </PageHead>

      <Mosaicos items={mosaicos} />

      {verReservasYReportes && (
        <div className="grid2 stretch" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)' }}>
          <Tarjeta
            titulo="Reservas por estado"
            descripcion="Creadas en los últimos 12 meses"
            derecha={
              <Link className="btn sm ghost" to="/admin/reservas">
                Supervisar
                <ChevronRight className="i14" />
              </Link>
            }
          >
            <Bloque consulta={reservas} alto={250}>
              {() => (
                <GraficoBarras
                  datos={ESTADOS.map((e) => ({ etiqueta: ESTADO_RESERVA[e][0], valor: porEstado(e) }))}
                  alto={250}
                  resaltar={4}
                />
              )}
            </Bloque>
          </Tarjeta>
          <Tarjeta titulo="Estado de la operación" descripcion="Distribución actual">
            <Bloque consulta={reservas} alto={250}>
              {() => (
                <Dona
                  segmentos={ESTADOS.map((e) => ({ etiqueta: ESTADO_RESERVA[e][0], valor: porEstado(e), color: COLOR_ESTADO[e] }))}
                />
              )}
            </Bloque>
          </Tarjeta>
        </div>
      )}

      {tarjetaAlertas && tarjetaUltimas ? (
        <div className="grid2 stretch" style={{ marginTop: 16, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.7fr)' }}>
          {tarjetaAlertas}
          {tarjetaUltimas}
        </div>
      ) : (
        <div style={{ marginTop: 16 }}>{tarjetaAlertas || tarjetaUltimas}</div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
