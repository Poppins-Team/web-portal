import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck, Building2, CalendarClock, CalendarDays, CircleX, Flag, History, LifeBuoy, MapPin, Pencil, Receipt, TriangleAlert, Undo2, UserCheck,
} from 'lucide-react';
import { useRefresco } from '@/hooks/useRefresco';
import { useMigas } from '@/hooks/useMigas';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { Hero } from '@/components/ui/Hero';
import { ListaDatos, Tarjeta } from '@/components/ui/Tarjeta';
import { Badge } from '@/components/ui/Badge';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { ESTADO_TICKET, LIQUIDACION } from '@/components/ui/estadosInsignia';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { Cronologia, PastillasReserva } from '@/features/reservas/compartido';
import { fechaCortaDeReserva, fechaHoraDeReserva, fechaYHoraDeReserva, horaDeReserva, ICONOS_HITO, type Hito } from '@/features/reservas/formato';
import { adminBookingRepo } from '../services';
import { usePuede } from '../capacidades';
import { HistorialBitacora } from '../components/Detalle';
import { mensajeError } from '../components/Lista';
import { admiteIncidencia, TIPO_INCIDENCIA } from '../soporte/comun';
import { PanelAsignar, PanelCancelarRevision, PanelCompletarRevision, PanelInstrucciones, PanelNuevaIncidencia, PanelReprogramar } from '../reservas/PanelesReserva';
import type { AdminBookingDetail } from '../types';

const ETIQUETA_PAGO: Record<string, string> = { pendiente: 'Pendiente', aprobado: 'Aprobado', rechazado: 'Rechazado', reembolsado: 'Reembolsado' };
const METODO_PAGO: Record<string, string> = { tarjeta_credito: 'Tarjeta de crédito', tarjeta_debito: 'Tarjeta de débito', transferencia: 'Transferencia' };
const ESTADO_INCIDENCIA: Record<string, [string, 'warn' | 'tang' | 'ok']> = {
  abierta: ['Abierta', 'warn'],
  en_revision: ['En revisión', 'tang'],
  resuelta: ['Resuelta', 'ok'],
};

type Panel = 'asignar' | 'instrucciones' | 'reprogramar' | 'completar' | 'cancelarRev' | 'incidencia' | null;

/** Los hitos del servidor (`evento_seguimiento`) con el título que ve el administrador. */
const TITULO_EVENTO: Record<string, [string, Hito['icono']]> = {
  asignado: ['Personal asignado', ICONOS_HITO.asignado],
  recepcion_confirmada: ['Recepción confirmada', ICONOS_HITO.recepcion],
  en_camino: ['En camino', ICONOS_HITO.enCamino],
  llegada: ['Llegada al hogar', ICONOS_HITO.llegada],
  inicio_limpieza: ['Inicio del servicio', ICONOS_HITO.inicio],
  fin_limpieza: ['Limpieza terminada', ICONOS_HITO.completado],
  completada: ['Servicio terminado', ICONOS_HITO.completado],
};

/**
 * M03-V05 a V09 · Detalle de una reserva para el administrador (`/admin/reservas/:id`). Cada botón sale solo cuando el
 * servidor lo acepta para ese estado (y con `manage_bookings`); todas las escrituras piden motivo (5 a 500):
 * - asignar o reasignar personal: solo mientras esté confirmada (DEC-03; una agendada responde 409);
 * - editar instrucciones: mientras no esté completada ni cancelada;
 * - reprogramar: agendada o confirmada, con un ticket relacionado con la reserva (409 `ticket_not_related`);
 * - marcar como completada o cancelar y reembolsar: solo si el servidor la marcó «Requiere revisión» (DEC-06);
 * - cancelar por intervención: confirmada o en camino, con el 100 % de reembolso que calcula el servidor.
 */
export const AdminBookingDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const puede = usePuede();

  const [reserva, setReserva] = useState<AdminBookingDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [cancelando, setCancelando] = useState(false);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setCargando(true);
        const detalle = await adminBookingRepo.getById(id);
        setReserva(detalle);
        setErrorCarga(null);
      } catch (err) {
        if (!silencioso) setErrorCarga(err);
      } finally {
        setCargando(false);
      }
    },
    [id]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  const migas = useMemo(
    () => (reserva ? [{ etiqueta: 'Inicio', ruta: '/admin/dashboard' }, { etiqueta: 'Reservas', ruta: '/admin/reservas' }, { etiqueta: reserva.code }] : null),
    [reserva]
  );
  useMigas(migas);

  if (cargando && !reserva) return <EsqueletoPagina tipo="perfil" />;

  if (errorCarga || !reserva) {
    return <ErrorDetalle error={errorCarga} entidad="Reserva" onRetry={() => void cargar()} onBack={() => navigate('/admin/reservas')} backLabel="Volver a Reservas" />;
  }

  const { address, breakdown, payment } = reserva;
  const escribe = puede('manage_bookings');
  const viva = reserva.status !== 'completada' && reserva.status !== 'cancelada';
  const tras = () => {
    setPanel(null);
    void cargar(true);
  };

  const cancelarIntervencion = async (motivo: string) => {
    setCancelando(false);
    try {
      await adminBookingRepo.cancelByIntervention(reserva.id, motivo);
      showToast(`Cancelamos ${reserva.code}. El hogar recibe su reembolso.`, 'warning');
      void cargar(true);
    } catch (err) {
      showToast(mensajeError(err, 'No se pudo cancelar la reserva.'), 'error');
    }
  };

  const tituloEvento = (evento: string, eta: number | null): { titulo: string; icono: Hito['icono'] } => {
    const [titulo, icono] = TITULO_EVENTO[evento] ?? [evento, ICONOS_HITO.creada];
    return { titulo: evento === 'en_camino' && eta !== null ? `${titulo} · ETA ${eta} min` : titulo, icono };
  };
  const hitos: Hito[] = [
    { clave: 'creada', titulo: 'Reserva creada', fecha: fechaHoraDeReserva(reserva.createdAt), icono: ICONOS_HITO.creada },
    ...reserva.milestones.map((h) => ({ clave: `${h.event}-${h.date}`, ...tituloEvento(h.event, h.etaMinutes), fecha: fechaHoraDeReserva(h.date) })),
  ];

  const asignar = reserva.status === 'confirmada';
  const tipoTicket = (t: string) => TICKET_TYPE_LABELS[t as keyof typeof TICKET_TYPE_LABELS] ?? t;

  return (
    <>
      <BotonVolver ruta="/admin/reservas" texto="Volver a Reservas" />
      <Hero
        avatar={<CalendarDays />}
        titulo={`${reserva.code} · ${reserva.category}`}
        meta={[reserva.companyName, address.sector, fechaYHoraDeReserva(reserva.dateTime)]}
        acciones={
          puede('view_companies') ? (
            <Link className="hbtn" to={`/admin/empresas?id=${reserva.companyId}`}>
              <Building2 className="i14" />
              Ver empresa
            </Link>
          ) : undefined
        }
        pastilla={<PastillasReserva estado={reserva.status} requiereRevision={reserva.requiresReview} />}
        estadisticas={[
          [
            'Fecha y hora',
            <>
              {fechaCortaDeReserva(reserva.dateTime)} <small>{horaDeReserva(reserva.dateTime)}</small>
            </>,
          ],
          ['Total', dineroRD(reserva.totalRD)],
          ['Pago', payment ? (ETIQUETA_PAGO[payment.status] ?? payment.status) : 'Pendiente'],
          [
            'Personal',
            reserva.staff ? <small style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{reserva.staff.name}</small> : <small>Sin asignar</small>,
          ],
          ['Neto empresa', payment ? dineroRD(reserva.status === 'cancelada' ? 0 : payment.netRD) : '—'],
        ]}
      />

      <div className="arow">
        {escribe && asignar && (
          <button type="button" className="abtn solid" onClick={() => setPanel('asignar')}>
            <UserCheck className="i14" />
            {reserva.staff ? 'Reasignar personal' : 'Asignar personal'}
          </button>
        )}
        {escribe && viva && (
          <button type="button" className="abtn neu" onClick={() => setPanel('instrucciones')}>
            <Pencil className="i14" />
            Editar instrucciones
          </button>
        )}
        {escribe && (reserva.status === 'agendada' || reserva.status === 'confirmada') && (
          <button type="button" className="abtn info" onClick={() => setPanel('reprogramar')}>
            <CalendarClock className="i14" />
            Reprogramar
          </button>
        )}
        {escribe && reserva.requiresReview && viva && (
          <>
            <button type="button" className="abtn ok" onClick={() => setPanel('completar')}>
              <BadgeCheck className="i14" />
              Marcar como completada
            </button>
            <button type="button" className="abtn tang" onClick={() => setPanel('cancelarRev')}>
              <Undo2 className="i14" />
              Cancelar y reembolsar
            </button>
          </>
        )}
        {escribe && (reserva.status === 'confirmada' || reserva.status === 'en_camino') && (
          <button type="button" className="abtn dg" onClick={() => setCancelando(true)}>
            <CircleX className="i14" />
            Cancelar por intervención
          </button>
        )}
        {puede('support_operations') && admiteIncidencia(reserva) && (
          <button type="button" className="abtn neu" onClick={() => setPanel('incidencia')}>
            <TriangleAlert className="i14" />
            Nueva incidencia
          </button>
        )}
        {puede('support_operations') && (
          <Link className="abtn neu" to="/admin/soporte">
            <LifeBuoy className="i14" />
            Tickets
          </Link>
        )}
      </div>

      {reserva.requiresReview && (
        <p className="note" style={{ color: 'var(--red)', margin: '10px 0 0' }} role="status">
          <Flag />
          <span>
            <b>Requiere revisión.</b> {reserva.reviewReason ?? 'El servidor la marcó para revisión.'}
          </span>
        </p>
      )}

      <div className="grid2" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Tarjeta titulo="Servicio y ubicación" icono={<MapPin />}>
            <ListaDatos
              filas={[
                ['Servicio', reserva.category],
                ['Dirección', address.street],
                ['Sector', address.sector],
                ['Instrucciones', reserva.notes || null],
                ...(reserva.rooms !== null ? ([['Habitaciones', String(reserva.rooms)]] as Array<[string, string]>) : []),
                ...(reserva.cancelReason ? ([['Motivo de cancelación', reserva.cancelReason]] as Array<[string, string]>) : []),
              ]}
            />
          </Tarjeta>

          <Tarjeta titulo="Pago" icono={<Receipt />}>
            <ListaDatos
              filas={[
                ['Servicio base', dineroRD(breakdown.categoryRD)],
                ...breakdown.addons.map((a): [string, string] => [a.name, dineroRD(a.priceRD)]),
                ['ITBIS', dineroRD(breakdown.itbisRD)],
                ['Total', <b>{dineroRD(breakdown.totalRD)}</b>],
                ['Método', payment ? (METODO_PAGO[payment.method] ?? payment.method) : null],
                ['Comisión', payment ? dineroRD(payment.commissionRD) : null],
                ['Neto empresa', payment ? dineroRD(payment.netRD) : null],
                ['Reembolsado', payment ? dineroRD(payment.refundedRD) : null],
                [
                  'Liquidación',
                  payment ? <Badge tono={LIQUIDACION[payment.settlement][1]}>{LIQUIDACION[payment.settlement][0]}</Badge> : null,
                ],
              ]}
            />
          </Tarjeta>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Tarjeta titulo="Hitos" icono={<History />}>
            <Cronologia hitos={hitos} />
          </Tarjeta>

          <Tarjeta titulo="Incidencias y tickets" icono={<TriangleAlert />}>
            {reserva.incidents.length === 0 && reserva.tickets.length === 0 ? (
              <span className="faint">Sin incidencias ni tickets.</span>
            ) : (
              <ul className="tl">
                {reserva.tickets.map((t) => (
                  <li key={t.id}>
                    <span className="dotc">
                      <LifeBuoy />
                    </span>
                    <div>
                      <div className="t">
                        <Link className="mono" to={`/admin/soporte?id=${t.id}`}>
                          {t.code}
                        </Link>{' '}
                        <Badge tono={ESTADO_TICKET[t.status as keyof typeof ESTADO_TICKET]?.[1] ?? 'neu'}>{ESTADO_TICKET[t.status as keyof typeof ESTADO_TICKET]?.[0] ?? t.status}</Badge>
                      </div>
                      <div className="s">{tipoTicket(t.type)}</div>
                    </div>
                  </li>
                ))}
                {reserva.incidents.map((i) => (
                  <li key={i.id}>
                    <span className="dotc">
                      <TriangleAlert />
                    </span>
                    <div>
                      <div className="t">
                        Incidencia <Badge tono={ESTADO_INCIDENCIA[i.status]?.[1] ?? 'neu'}>{ESTADO_INCIDENCIA[i.status]?.[0] ?? i.status}</Badge>
                      </div>
                      <div className="s">{TIPO_INCIDENCIA[i.type as keyof typeof TIPO_INCIDENCIA] ?? i.type}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>
      </div>

      {puede('view_audit_log') && (
        <div style={{ marginTop: 16 }}>
          <HistorialBitacora entidad="reserva" idEntidad={reserva.id} />
        </div>
      )}

      {panel === 'asignar' && <PanelAsignar reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      {panel === 'instrucciones' && <PanelInstrucciones reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      {panel === 'incidencia' && <PanelNuevaIncidencia reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      {panel === 'reprogramar' && <PanelReprogramar reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      {panel === 'completar' && <PanelCompletarRevision reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      {panel === 'cancelarRev' && <PanelCancelarRevision reserva={reserva} onClose={() => setPanel(null)} onHecho={tras} />}
      <PedirMotivo
        isOpen={cancelando}
        accion={`Vas a cancelar ${reserva.code} por intervención de Poppins: se libera el cupo y el hogar recibe el 100 % de reembolso`}
        onGuardar={(motivo) => void cancelarIntervencion(motivo)}
        onCancelar={() => setCancelando(false)}
      />
    </>
  );
};

export default AdminBookingDetailPage;
