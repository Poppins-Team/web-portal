import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarPlus, CreditCard, Info, Sparkles, User } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { Avatar } from '@/components/ui/Persona';
import { ListaDatos } from '@/components/ui/Tarjeta';
import type { CatalogService, CompanyAddon } from '@/types';
import type { CupoLista } from '@/repositories';
import { dineroRD } from '@/utils/formato';
import { mensajeError } from '../components/Lista';
import { adminBookingRepo, adminCatalogRepo, adminCompanyRepo, adminConfigRepo, adminHogarRepo, adminTicketRepo, adminUserRepo } from '../services';
import type { AdminBookingDetail, AdminCompany, HouseholdAddress, HouseholdPaymentMethod, SupportTicketDetail, SupportTicketRow, UserAccountDetail } from '../types';
import { catalogoDeEmpresa, cuposDeEmpresa, etiquetaCupo, itbisRD } from './comun';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';

const TIPO_METODO: Record<HouseholdPaymentMethod['type'], string> = {
  tarjeta_credito: 'Tarjeta de crédito',
  tarjeta_debito: 'Tarjeta de débito',
  transferencia: 'Transferencia',
};

const nombreMetodo = (m: HouseholdPaymentMethod) => [TIPO_METODO[m.type], m.brand, m.lastDigits ? `•••• ${m.lastDigits}` : null].filter(Boolean).join(' · ');
const nombreDireccion = (d: HouseholdAddress) => [d.alias, [d.street, d.sector].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

interface Oferta {
  servicios: CatalogService[];
  adicionales: CompanyAddon[];
  cupos: CupoLista[];
}

interface Props {
  /** Con un ticket ya escogido (desde Soporte) no se pide; sin él, se escoge entre los que abrieron los hogares. */
  ticket?: SupportTicketDetail;
  onClose: () => void;
  /** Se creó la reserva: llega con el aviso de pago ya mostrado. */
  onCreada: (reserva: AdminBookingDetail) => void;
}

/**
 * M03-P01 · «Nueva reserva» del administrador (`POST /admin/reservas` con `idTicket` e `Idempotency-Key`). El cliente es
 * el hogar que abrió el ticket; la empresa sale del cupo (no se envía `idEmpresa`) y el método de pago es uno que el hogar
 * ya guardó. El total es una estimación; el real lo calcula el servidor. Se monta solo mientras está abierto.
 */
export const PanelNuevaReserva: React.FC<Props> = ({ ticket: ticketFijo, onClose, onCreada }) => {
  const clave = useRef(crypto.randomUUID());
  const [tickets, setTickets] = useState<SupportTicketRow[] | null>(ticketFijo ? [] : null);
  const [idTicket, setIdTicket] = useState(ticketFijo?.id ?? '');
  const [ticket, setTicket] = useState<SupportTicketDetail | null>(ticketFijo ?? null);
  const [hogar, setHogar] = useState<UserAccountDetail | null>(null);
  const [direcciones, setDirecciones] = useState<HouseholdAddress[]>([]);
  const [metodos, setMetodos] = useState<HouseholdPaymentMethod[]>([]);
  const [categorias, setCategorias] = useState<{ id: string; name: string }[]>([]);
  const [empresas, setEmpresas] = useState<AdminCompany[]>([]);
  const [porcentajeItbis, setPorcentajeItbis] = useState<number | null>(null);

  const [idDireccion, setIdDireccion] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [idEmpresa, setIdEmpresa] = useState('');
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [idCupo, setIdCupo] = useState('');
  const [habitaciones, setHabitaciones] = useState('');
  const [idsAdicionales, setIdsAdicionales] = useState<string[]>([]);
  const [notas, setNotas] = useState('');
  const [idMetodo, setIdMetodo] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Lo que no depende del hogar: tickets abiertos por hogares, categorías, empresas certificadas e ITBIS.
  useEffect(() => {
    let vigente = true;
    Promise.all([
      ticketFijo ? Promise.resolve(null) : adminTicketRepo.list({ abiertoPor: 'hogar', limite: 50 }),
      adminCatalogRepo.listActiveForFilter(),
      adminCompanyRepo.list({ estado: 'certificada', limite: 100 }),
      adminConfigRepo.get(),
    ])
      .then(([lista, cats, emps, config]) => {
        if (!vigente) return;
        if (lista) setTickets(lista.items.filter((t) => t.status !== 'resuelto'));
        setCategorias(cats);
        setEmpresas(emps.items);
        setPorcentajeItbis(config.itbis);
      })
      .catch((err) => vigente && setError(mensajeError(err, 'No se pudieron cargar los datos para agendar.')));
    return () => {
      vigente = false;
    };
  }, [ticketFijo]);

  // Al escoger el ticket: su detalle (el hogar), sus direcciones y sus métodos de pago.
  useEffect(() => {
    if (!idTicket) {
      setTicket(null);
      setHogar(null);
      return;
    }
    let vigente = true;
    (async () => {
      try {
        const detalle = ticketFijo?.id === idTicket ? ticketFijo : await adminTicketRepo.getById(idTicket);
        if (!vigente) return;
        setTicket(detalle);
        if (!detalle.householdId) return;
        const [cuenta, dirs, mets] = await Promise.all([
          adminUserRepo.getById('hogar', detalle.householdId),
          adminHogarRepo.listAddresses(detalle.householdId),
          adminHogarRepo.listPaymentMethods(detalle.householdId),
        ]);
        if (!vigente) return;
        setHogar(cuenta);
        setDirecciones(dirs);
        setMetodos(mets);
        setIdDireccion(dirs.find((x) => x.main)?.id ?? '');
        setIdMetodo(mets.find((x) => x.isDefault)?.id ?? '');
      } catch (err) {
        if (vigente) setError(mensajeError(err, 'No se pudieron cargar los datos del hogar.'));
      }
    })();
    return () => {
      vigente = false;
    };
  }, [idTicket, ticketFijo]);

  // Al escoger la empresa: su oferta (servicios y adicionales) y sus cupos.
  useEffect(() => {
    setOferta(null);
    setIdCupo('');
    setIdsAdicionales([]);
    if (!idEmpresa) return;
    let vigente = true;
    const catalogo = catalogoDeEmpresa(idEmpresa);
    Promise.all([catalogo.list(), catalogo.listAddons(), cuposDeEmpresa(idEmpresa)])
      .then(([servicios, adicionales, cupos]) => vigente && setOferta({ servicios, adicionales, cupos }))
      .catch((err) => vigente && setError(mensajeError(err, 'No se pudo cargar la oferta de la empresa.')));
    return () => {
      vigente = false;
    };
  }, [idEmpresa]);

  const servicio = oferta?.servicios.find((s) => s.id === idCategoria) ?? null;
  const servicioDisponible = servicio !== null && servicio.offered && !servicio.paused && servicio.price !== null;
  const adicionalesDisponibles = useMemo(() => (oferta?.adicionales ?? []).filter((a) => a.offered && !a.paused && a.price !== null), [oferta]);

  const resumen = useMemo(() => {
    if (!servicioDisponible || porcentajeItbis === null || !servicio?.price) return null;
    const adicionales = adicionalesDisponibles.filter((a) => idsAdicionales.includes(a.id)).reduce((t, a) => t + (a.price ?? 0), 0);
    const subtotal = servicio.price + adicionales;
    const itbis = itbisRD(subtotal, porcentajeItbis);
    return { base: servicio.price, adicionales, itbis, total: Math.round((subtotal + itbis) * 100) / 100 };
  }, [servicioDisponible, servicio, porcentajeItbis, adicionalesDisponibles, idsAdicionales]);

  const sinOferta = Boolean(idEmpresa && oferta && idCategoria && !servicioDisponible);

  const crear = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (!ticket?.householdId) {
      setError('Escoge un ticket que haya abierto un hogar.');
      return false;
    }
    if (!servicioDisponible) {
      setError('La empresa escogida no ofrece esa categoría ahora. Escoge otra empresa.');
      return false;
    }
    try {
      const res = await adminBookingRepo.create(
        {
          householdId: ticket.householdId,
          addressId: idDireccion,
          categoryId: idCategoria,
          slotId: idCupo,
          addonIds: idsAdicionales,
          rooms: habitaciones ? Number(habitaciones) : undefined,
          notes: notas,
          paymentMethodId: idMetodo,
          ticketId: ticket.id,
        },
        motivo,
        clave.current
      );
      onCreada(res.booking);
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la reserva.'));
      return false;
    }
  };

  const cuerpoHogar = Boolean(ticket?.householdId);

  return (
    <Drawer
      isOpen
      wide
      onClose={onClose}
      title="Nueva reserva"
      description="A nombre de un hogar, desde un ticket que el hogar abrió"
      icon={<CalendarPlus />}
      confirmLabel="Crear reserva"
      onConfirm={crear}
      motivo
    >
      <div className="dsec">
        <User className="i14" />
        Cliente
      </div>
      <div className="field">
        <label>Ticket del hogar</label>
        <select className="inp" name="tk" aria-label="Ticket del hogar" required value={idTicket} disabled={Boolean(ticketFijo)} onChange={(e) => setIdTicket(e.target.value)}>
          {ticketFijo ? (
            <option value={ticketFijo.id}>
              {ticketFijo.code} · {TICKET_TYPE_LABELS[ticketFijo.type] ?? ticketFijo.type}
            </option>
          ) : (
            <>
              <option value="">{tickets === null ? 'Cargando tickets…' : 'Escoge el ticket…'}</option>
              {(tickets ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} · {TICKET_TYPE_LABELS[t.type] ?? t.type}
                </option>
              ))}
            </>
          )}
        </select>
        <span className="help">La reserva queda ligada al ticket. Sin ticket no se puede agendar a nombre de un hogar.</span>
        {tickets?.length === 0 && !ticketFijo && <span className="help">No hay tickets abiertos por un hogar.</span>}
      </div>

      {hogar && (
        <div className="sumbox" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Avatar nombre={hogar.name} color="#C24E1F" tamano={30} />
          <div>
            <b>{hogar.name}</b>
            <div className="muted" style={{ fontSize: 11.5 }}>
              {[hogar.email, hogar.phone].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
      )}

      {cuerpoHogar && (
        <>
          <div className="field">
            <label>Dirección</label>
            <select className="inp" name="dir" aria-label="Dirección" required value={idDireccion} onChange={(e) => setIdDireccion(e.target.value)}>
              <option value="">Escoge una dirección…</option>
              {direcciones.map((d) => (
                <option key={d.id} value={d.id}>
                  {nombreDireccion(d)}
                </option>
              ))}
            </select>
          </div>

          <div className="dsec">
            <Sparkles className="i14" />
            Servicio
          </div>
          <div className="frow">
            <div className="field">
              <label>Categoría</label>
              <select className="inp" name="cat" aria-label="Categoría" required value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)}>
                <option value="">Escoge una categoría…</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Empresa</label>
              <select className="inp" name="emp" aria-label="Empresa" required value={idEmpresa} onChange={(e) => setIdEmpresa(e.target.value)}>
                <option value="">Escoge una empresa…</option>
                {empresas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <span className="help">Solo empresas certificadas.</span>
            </div>
          </div>

          {sinOferta && (
            <p className="note" role="alert" style={{ margin: 0 }}>
              <Info />
              <span>
                {empresas.find((e) => e.id === idEmpresa)?.name} no ofrece {categorias.find((c) => c.id === idCategoria)?.name ?? 'esa categoría'} ahora. Escoge otra empresa.
              </span>
            </p>
          )}

          <div className="frow">
            <div className="field">
              <label>Cupo</label>
              <select className="inp" name="cupo" aria-label="Cupo" required value={idCupo} disabled={!oferta} onChange={(e) => setIdCupo(e.target.value)}>
                <option value="">{!idEmpresa ? 'Escoge primero la empresa' : oferta && oferta.cupos.length === 0 ? 'La empresa no tiene cupos en los próximos días' : 'Escoge un cupo…'}</option>
                {(oferta?.cupos ?? []).filter((c) => c.free > 0).map((c) => (
                  <option key={c.id} value={c.id}>
                    {etiquetaCupo(c)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Habitaciones</label>
              <input className="inp" name="hab" aria-label="Habitaciones" type="number" min={1} max={20} value={habitaciones} onChange={(e) => setHabitaciones(e.target.value)} />
            </div>
          </div>

          {adicionalesDisponibles.length > 0 && (
            <div className="field">
              <label>
                Adicionales <span className="hint">opcional</span>
              </label>
              <div className="chips">
                {adicionalesDisponibles.map((a) => (
                  <label key={a.id} className="chip" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      name="ad"
                      value={a.id}
                      checked={idsAdicionales.includes(a.id)}
                      style={{ accentColor: 'var(--wine)', margin: 0 }}
                      onChange={() => setIdsAdicionales((ids) => (ids.includes(a.id) ? ids.filter((x) => x !== a.id) : [...ids, a.id]))}
                    />
                    {a.name} · {dineroRD(a.price ?? 0)}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="field">
            <label>
              Instrucciones para el personal <span className="hint">opcional</span>
            </label>
            <textarea className="inp" name="notas" aria-label="Instrucciones para el personal" maxLength={500} placeholder="Ej.: El perro se queda en el patio." value={notas} onChange={(e) => setNotas(e.target.value)} />
          </div>

          <div className="dsec">
            <CreditCard className="i14" />
            Pago
          </div>
          <div className="field">
            <label>Método de pago guardado del hogar</label>
            <select className="inp" name="pago" aria-label="Método de pago guardado del hogar" required value={idMetodo} onChange={(e) => setIdMetodo(e.target.value)}>
              <option value="">{metodos.length === 0 ? 'El hogar no tiene métodos guardados' : 'Escoge un método…'}</option>
              {metodos.map((m) => (
                <option key={m.id} value={m.id}>
                  {nombreMetodo(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="sumbox" id="nr-sum">
            {resumen ? (
              <ListaDatos
                filas={[
                  ['Servicio', dineroRD(resumen.base)],
                  ['Adicionales', dineroRD(resumen.adicionales)],
                  [`ITBIS (${porcentajeItbis}%)`, dineroRD(resumen.itbis)],
                  [<b style={{ color: 'var(--ink)' }}>Total estimado</b>, <b>{dineroRD(resumen.total)}</b>],
                ]}
              />
            ) : (
              <span className="muted">Escoge la categoría y una empresa que la ofrezca para ver el total.</span>
            )}
          </div>

          <p className="note" style={{ margin: 0 }}>
            <Info />
            <span>El cupo queda retenido 25 minutos mientras se procesa el pago. Los precios se congelan al crear la reserva.</span>
          </p>
        </>
      )}

      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
