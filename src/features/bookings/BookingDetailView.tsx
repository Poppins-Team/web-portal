import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, CircleAlert, CircleX, ExternalLink, Flag, History, LifeBuoy, Map, MapPin, NotebookPen, Receipt, Sparkles, UserCheck } from 'lucide-react';
import { bookingRepository } from '@/repositories';
import type { BookingDetail } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { showToast } from '@/utils/toast';
import { dineroRD } from '@/utils/formato';
import { useSoloLectura } from '@/store/authStore';
import { useRefresco } from '@/hooks/useRefresco';
import { useMigas } from '@/hooks/useMigas';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { Hero } from '@/components/ui/Hero';
import { ListaDatos, Tarjeta } from '@/components/ui/Tarjeta';
import { Avatar } from '@/components/ui/Persona';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { FormError } from '@/components/ui/ErrorState';
import { cn } from '@/utils/cn';
import { Cronologia, PastillasReserva } from '@/features/reservas/compartido';
import {
  fechaCortaDeReserva,
  fechaHoraDeReserva,
  fechaYHoraDeReserva,
  horaDeReserva,
  ICONOS_HITO,
  urlMapa,
  type Hito,
} from '@/features/reservas/formato';
import { PanelCrearTicket } from '@/features/reservas/PanelCrearTicket';

const MOTIVO_MIN: number = RESTRICCIONES['POST /empresa/reservas/{id}/reasignar'].campos.motivo.minLargo;
const CANCELAR_MIN: number = RESTRICCIONES['POST /empresa/reservas/{id}/cancelar'].campos.motivo.minLargo;

const ETIQUETA_PAGO: Record<string, string> = { pendiente: 'Pendiente', aprobado: 'Aprobado', rechazado: 'Rechazado', reembolsado: 'Reembolsado' };

/** Porcentaje que representa `parte` de `base`, redondeado, a partir de los montos que entrega la API. */
const porcentaje = (parte: number, base: number): string | null => (base > 0 ? `${Math.round((parte / base) * 100)}%` : null);

/**
 * M03-V10, V11 y V12 · Detalle de la reserva de la empresa.
 * - El avance operativo (en camino, en ejecución, completada) lo registra el personal en la app móvil.
 * - El selector ofrece solo `personalSugerido` (verificado, activo, disponible y libre en ese horario).
 * - Subtotal, ITBIS, comisión y neto vienen de la API; el portal no calcula montos.
 * - Asignar y reasignar se ofrecen mientras la reserva siga confirmada (DEC-03); una reserva agendada (BE-008) es solo de
 *   consulta: sin asignar, reasignar ni cancelar y sin la dirección completa. Si la API rechaza (409), se muestra su motivo.
 * - «Requiere revisión» (DEC-06) muestra el aviso con el motivo.
 */
export const BookingDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();

  const [reserva, setReserva] = useState<BookingDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const [idElegido, setIdElegido] = useState('');
  const [motivo, setMotivo] = useState('');
  const [motivoMal, setMotivoMal] = useState(false);
  const [asignando, setAsignando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [dialogoCancelar, setDialogoCancelar] = useState(false);
  const [motivoCancelar, setMotivoCancelar] = useState('');
  const [motivoCancelarMal, setMotivoCancelarMal] = useState(false);
  const [panelTicket, setPanelTicket] = useState(false);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!id) return;
      try {
        if (!silencioso) setCargando(true);
        const dato = await bookingRepository.getById(id);
        setReserva(dato);
        setErrorCarga(null);
        setIdElegido((actual) => (dato.suggestedStaff.some((p) => p.id === actual) ? actual : (dato.suggestedStaff[0]?.id ?? '')));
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
    () =>
      reserva
        ? [{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Reservas', ruta: '/empresa/reservas' }, { etiqueta: reserva.code }]
        : null,
    [reserva]
  );
  useMigas(migas);

  if (cargando && !reserva) return <EsqueletoPagina tipo="perfil" />;

  if (errorCarga || !reserva) {
    return (
      <ErrorDetalle
        error={errorCarga}
        entidad="Reserva"
        onRetry={() => void cargar()}
        onBack={() => navigate('/empresa/reservas')}
        backLabel="Volver a la bandeja de reservas"
      />
    );
  }

  const { address, breakdown, payment } = reserva;
  const reasignando = Boolean(reserva.assignedStaffId);
  const cancelada = reserva.status === 'cancelada';
  // DEC-03 y BE-008: se asigna, reasigna o cancela solo mientras la reserva siga confirmada.
  const puedeAsignar = reserva.status === 'confirmada' && !soloLectura;
  const direccion = [address.street, address.sector, address.city].some(Boolean)
    ? urlMapa([address.street, address.sector, address.city])
    : null;
  const mapa = address.street ? direccion : null;
  const lugar = [address.sector, address.city].filter(Boolean).join(', ');
  const adicionales = breakdown.extras.map((e) => e.name).join(', ');

  const hitos: Hito[] = [
    { clave: 'creada', titulo: 'Reserva creada', fecha: reserva.createdAt, icono: ICONOS_HITO.creada },
    { clave: 'asignado', titulo: 'Personal asignado', fecha: reserva.assignedAt ?? '', icono: ICONOS_HITO.asignado },
    { clave: 'recepcion', titulo: 'Recepción confirmada por el personal', fecha: reserva.receptionConfirmedAt ?? '', icono: ICONOS_HITO.recepcion },
    { clave: 'camino', titulo: 'En camino', fecha: reserva.onTheWayAt ?? '', icono: ICONOS_HITO.enCamino },
    { clave: 'llegada', titulo: 'Llegada al hogar', fecha: reserva.arrivedAt ?? '', icono: ICONOS_HITO.llegada },
    { clave: 'inicio', titulo: 'Inicio del servicio', fecha: reserva.startedAt ?? '', icono: ICONOS_HITO.inicio },
    { clave: 'fin', titulo: 'Servicio completado', fecha: reserva.finishedAt ?? '', icono: ICONOS_HITO.completado },
  ]
    .filter((h) => Boolean(h.fecha))
    .map((h) => ({ ...h, fecha: fechaHoraDeReserva(h.fecha) }));

  const irAAsignar = () => document.getElementById('asignar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const asignar = async () => {
    const elegido = reserva.suggestedStaff.find((p) => p.id === idElegido);
    if (!elegido) {
      showToast('Elige a la persona que vas a asignar.', 'error');
      return;
    }
    if (reasignando && motivo.trim().length < MOTIVO_MIN) {
      setMotivoMal(true);
      showToast('Escribe el motivo de la reasignación.', 'error');
      return;
    }
    setMotivoMal(false);
    setErrorAccion(null);
    setAsignando(true);
    try {
      const actualizada = reasignando
        ? await bookingRepository.reassignStaff(reserva.id, elegido.id, motivo)
        : await bookingRepository.assignStaff(reserva.id, elegido.id);
      setReserva(actualizada);
      setMotivo('');
      showToast(
        reasignando
          ? `Reasignamos la reserva a ${actualizada.assignedStaffName ?? elegido.name}.`
          : `Asignamos a ${actualizada.assignedStaffName ?? elegido.name}. Le llega un aviso a la app.`,
        'success'
      );
    } catch (err) {
      // El 409 trae el motivo en español (p. ej. «Solo se reasigna una reserva confirmada…»).
      const msg = getErrorMessage(err, reasignando ? 'No se pudo reasignar el personal.' : 'No se pudo asignar el personal.');
      setErrorAccion(reasignando ? `No se pudo reasignar: ${msg}` : msg);
      void cargar(true);
    } finally {
      setAsignando(false);
    }
  };

  const cancelarPorFalta = async () => {
    if (motivoCancelar.trim().length < CANCELAR_MIN) {
      setMotivoCancelarMal(true);
      return;
    }
    setMotivoCancelarMal(false);
    setErrorAccion(null);
    setCancelando(true);
    try {
      setReserva(await bookingRepository.cancelNoStaff(reserva.id, motivoCancelar));
      setDialogoCancelar(false);
      setMotivoCancelar('');
      showToast('Reserva cancelada. El hogar recibe su reembolso.', 'warning');
    } catch (err) {
      setErrorAccion(getErrorMessage(err, 'No se pudo cancelar la reserva.'));
      setDialogoCancelar(false);
      void cargar(true);
    } finally {
      setCancelando(false);
    }
  };

  return (
    <>
      <BotonVolver ruta="/empresa/reservas" texto="Volver a reservas" />
      <Hero
        avatar={<CalendarDays />}
        titulo={reserva.serviceName}
        meta={[<span className="mono">{reserva.code}</span>, lugar, fechaYHoraDeReserva(reserva.startsAt)]}
        pastilla={<PastillasReserva estado={reserva.status} requiereRevision={reserva.requiresReview} />}
        estadisticas={[
          [
            'Fecha y hora',
            <>
              {fechaCortaDeReserva(reserva.startsAt)} <small>{horaDeReserva(reserva.startsAt)}</small>
            </>,
          ],
          ['Total (incl. ITBIS)', dineroRD(reserva.totalAmount)],
          [
            'Personal',
            reserva.assignedStaffName ? (
              <small style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{reserva.assignedStaffName}</small>
            ) : (
              <small>Sin asignar</small>
            ),
          ],
          ['Pago', payment ? (ETIQUETA_PAGO[payment.status] ?? payment.status) : 'Pendiente'],
          ['Neto a liquidar', payment ? dineroRD(cancelada ? 0 : payment.net) : '—'],
        ]}
      />

      <div className="arow">
        {puedeAsignar && (
          <button type="button" className="abtn solid" onClick={irAAsignar}>
            <UserCheck className="i14" />
            {reasignando ? 'Reasignar personal' : 'Asignar personal'}
          </button>
        )}
        {mapa && (
          <a className="abtn info" href={mapa} target="_blank" rel="noopener noreferrer">
            <Map className="i14" />
            Ver en el mapa
          </a>
        )}
        <button type="button" className="abtn neu" onClick={() => setPanelTicket(true)}>
          <LifeBuoy className="i14" />
          Abrir ticket
        </button>
        {reserva.status === 'confirmada' && !reserva.assignedStaffId && !soloLectura && (
          <button type="button" className="abtn dg" disabled={cancelando} onClick={() => setDialogoCancelar(true)}>
            <CircleX className="i14" />
            Cancelar por falta de personal
          </button>
        )}
      </div>

      {reserva.requiresReview && (
        <p className="note" style={{ color: 'var(--red)', margin: '10px 0 0' }} role="status">
          <Flag />
          <span>
            <b>Requiere revisión.</b> {reserva.reviewReason ?? 'Poppins marcó esta reserva para revisión.'}
          </span>
        </p>
      )}

      {errorAccion && (
        <div style={{ marginTop: 10 }}>
          <FormError message={errorAccion} />
        </div>
      )}

      <div className="grid2" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Tarjeta titulo="Detalle del servicio contratado" icono={<Sparkles />}>
            <ListaDatos
              filas={[
                ['Servicio', reserva.serviceName],
                ['Habitaciones', reserva.rooms === null ? null : String(reserva.rooms)],
                ['Adicionales', adicionales || null],
                ['Instrucciones del hogar', reserva.notes || null],
              ]}
            />
          </Tarjeta>

          <Tarjeta
            titulo="Ubicación"
            icono={<MapPin />}
            derecha={
              mapa ? (
                <a className="btn sm" href={mapa} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="i14" />
                  Ver en el mapa
                </a>
              ) : undefined
            }
          >
            <ListaDatos
              filas={[
                ...(address.street ? ([['Dirección', address.street]] as Array<[string, string]>) : []),
                ['Sector', address.sector],
                ...(address.city ? ([['Ciudad', address.city]] as Array<[string, string]>) : []),
              ]}
            />
          </Tarjeta>

          <Tarjeta titulo="Desglose financiero" icono={<Receipt />}>
            <ListaDatos
              filas={[
                ['Precio del servicio', dineroRD(breakdown.categoryPrice)],
                ...breakdown.extras.map((e): [string, string] => [e.name, dineroRD(e.price)]),
                ['Subtotal', dineroRD(breakdown.subtotal)],
                [`ITBIS${porcentaje(breakdown.itbis, breakdown.subtotal) ? ` (${porcentaje(breakdown.itbis, breakdown.subtotal)})` : ''}`, dineroRD(breakdown.itbis)],
                [<b style={{ color: 'var(--ink)' }}>Total cobrado al hogar</b>, <b>{dineroRD(breakdown.total)}</b>],
                ...(payment
                  ? ([
                      [
                        `Comisión Poppins${porcentaje(payment.commission, breakdown.total) ? ` (${porcentaje(payment.commission, breakdown.total)})` : ''}`,
                        <span className="t-bad">−{dineroRD(payment.commission)}</span>,
                      ],
                      ['Reembolsado al hogar', dineroRD(payment.refunded)],
                      [<b style={{ color: 'var(--ink)' }}>Neto a liquidar</b>, <b className="t-ok">{dineroRD(payment.net)}</b>],
                    ] as Array<[React.ReactNode, React.ReactNode]>)
                  : []),
              ]}
            />
            {!payment && (
              <p className="note" style={{ margin: '10px 0 0' }}>
                <CircleAlert />
                <span>Esta reserva todavía no tiene un pago registrado.</span>
              </p>
            )}
          </Tarjeta>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {puedeAsignar && (
            <section className="ecard" id="asignar">
              <div className="eh">
                <span className="ico">
                  <UserCheck />
                </span>
                <h3>{reasignando ? 'Reasignar personal' : 'Asignar personal'}</h3>
                {reasignando && (
                  <span className="r">
                    Asignada: <b style={{ color: 'var(--ink)' }}>{reserva.assignedStaffName}</b>
                  </span>
                )}
              </div>
              <div className="eb">
                <div className="field">
                  <span className="lb">Personal sugerido</span>
                  {reserva.suggestedStaff.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {reserva.suggestedStaff.map((p) => (
                        <label key={p.id} className={cn('ck', idElegido === p.id && 'on')}>
                          <input type="radio" name="sug" value={p.id} checked={idElegido === p.id} onChange={() => setIdElegido(p.id)} />
                          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Avatar nombre={p.name} color="#CE4257" tamano={28} />
                            <span>
                              <span className="t">{p.name}</span>
                              <br />
                              <span className="s">Disponible · verificada y libre en ese horario</span>
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <span className="faint">No hay personal sugerido para este horario.</span>
                  )}
                </div>
                {reasignando && (
                  <div className="field">
                    <label htmlFor="reasig-mot">
                      Motivo de la reasignación <span className="req">*</span>
                    </label>
                    <input
                      id="reasig-mot"
                      className={cn('inp', motivoMal && 'err')}
                      placeholder="Ej. Reajuste de ruta"
                      maxLength={500}
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <button type="button" className="btn pri" disabled={reserva.suggestedStaff.length === 0 || asignando} onClick={() => void asignar()}>
                    <UserCheck className="i14" />
                    {reasignando ? 'Reasignar' : 'Asignar'}
                  </button>
                </div>
              </div>
            </section>
          )}

          <Tarjeta titulo="Cronología" icono={<History />}>
            {hitos.length === 0 && <span className="faint">Aún no hay hitos registrados para esta reserva.</span>}
            <Cronologia hitos={hitos} />
            {cancelada && reserva.cancelReason && (
              <p className="note" style={{ margin: '8px 0 0' }}>
                <CircleAlert />
                <span>Motivo de cancelación: {reserva.cancelReason}</span>
              </p>
            )}
          </Tarjeta>
        </div>
      </div>

      <ConfirmDialog
        isOpen={dialogoCancelar}
        onCancel={() => setDialogoCancelar(false)}
        onConfirm={() => void cancelarPorFalta()}
        title="¿Cancelar la reserva por falta de personal?"
        description="Se libera el cupo y el hogar recibe el reembolso completo y un aviso."
        confirmLabel="Sí, cancelar la reserva"
        cancelLabel="Volver"
        variant="danger"
        isLoading={cancelando}
        icon={<NotebookPen />}
      >
        <div className="field">
          <label htmlFor="cmot">
            Motivo de la cancelación <span className="req">*</span>
          </label>
          <textarea
            id="cmot"
            className={cn('inp', motivoCancelarMal && 'err')}
            maxLength={500}
            placeholder="Ej.: La única persona disponible está de licencia."
            value={motivoCancelar}
            onChange={(e) => setMotivoCancelar(e.target.value)}
          />
        </div>
      </ConfirmDialog>

      {panelTicket && (
        <PanelCrearTicket
          reserva={{ id: reserva.id, codigo: reserva.code }}
          onClose={() => setPanelTicket(false)}
          onCreado={(t) => {
            showToast(`Creamos el ticket ${t.code}.`, 'success');
            navigate(`/empresa/tickets?id=${t.id}`);
          }}
        />
      )}
    </>
  );
};

export default BookingDetailView;
