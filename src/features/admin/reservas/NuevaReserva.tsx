import React, { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CatalogService, CompanyAddon } from '@/types';
import type { CupoLista } from '@/repositories';
import { formatCurrencyRD, formatDateTime } from '@/utils/format';
import { adminBookingRepo, adminCatalogRepo, adminCompanyRepo, adminConfigRepo, adminHogarRepo } from '../services';
import type { AdminBookingDetail, AdminCompany, AdminPaymentSession, HouseholdAddress, HouseholdPaymentMethod, SupportTicketDetail } from '../types';
import { estiloCampo, mensajeError } from '../components/Lista';
import { CampoMotivo } from '../gestion/CampoMotivo';
import { errorMotivo } from '../gestion/motivo';
import { catalogoDeEmpresa, cuposDeEmpresa, etiquetaCupo, itbisRD } from './comun';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };
const TIPO_METODO: Record<HouseholdPaymentMethod['type'], string> = {
  tarjeta_credito: 'Tarjeta de crédito',
  tarjeta_debito: 'Tarjeta de débito',
  transferencia: 'Transferencia',
};

const nombreMetodo = (m: HouseholdPaymentMethod) =>
  [TIPO_METODO[m.type], m.brand, m.lastDigits ? `•••• ${m.lastDigits}` : null].filter(Boolean).join(' · ');

const nombreDireccion = (d: HouseholdAddress) => [d.alias, d.street, d.sector].filter(Boolean).join(' · ');

/** Lo que trae la empresa escogida: su oferta, sus adicionales y sus cupos. */
interface OfertaEmpresa {
  servicios: CatalogService[];
  adicionales: CompanyAddon[];
  cupos: CupoLista[];
}

interface Creada {
  reserva: AdminBookingDetail;
  pago: AdminPaymentSession;
}

/**
 * "Nueva reserva" desde un ticket abierto por un hogar (ORDEN-ALAN-WEB-5 Y6, BACKEND-3 G6, D-2). El cliente es el del
 * ticket; se escoge la dirección, la categoría, la empresa (búsqueda del servidor entre las certificadas), el cupo, los
 * adicionales y un método de pago que el hogar ya guardó. El resumen muestra el total estimado antes de confirmar; el real llega en la respuesta. Se envía con
 * `idTicket`, sin `idEmpresa` (sale del cupo) y con una `Idempotency-Key` fija mientras el formulario esté abierto.
 */
export const NuevaReserva: React.FC<{ ticket: SupportTicketDetail; idHogar: string }> = ({ ticket, idHogar }) => {
  const idMotivo = useId();
  const [abierta, setAbierta] = useState(false);
  const [clave, setClave] = useState('');
  const [cargaError, setCargaError] = useState<string | null>(null);
  const [direcciones, setDirecciones] = useState<HouseholdAddress[] | null>(null);
  const [metodos, setMetodos] = useState<HouseholdPaymentMethod[] | null>(null);
  const [categorias, setCategorias] = useState<{ id: string; name: string }[]>([]);
  const [porcentajeItbis, setPorcentajeItbis] = useState<number | null>(null);

  const [idDireccion, setIdDireccion] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [empresas, setEmpresas] = useState<AdminCompany[] | null>(null);
  const [empresa, setEmpresa] = useState<AdminCompany | null>(null);
  const [oferta, setOferta] = useState<OfertaEmpresa | null>(null);
  const [idCupo, setIdCupo] = useState('');
  const [idsAdicionales, setIdsAdicionales] = useState<string[]>([]);
  const [habitaciones, setHabitaciones] = useState('');
  const [notas, setNotas] = useState('');
  const [idMetodo, setIdMetodo] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [creada, setCreada] = useState<Creada | null>(null);

  useEffect(() => {
    if (!abierta) return;
    let vigente = true;
    setCargaError(null);
    Promise.all([
      adminHogarRepo.listAddresses(idHogar),
      adminHogarRepo.listPaymentMethods(idHogar),
      adminCatalogRepo.listActiveForFilter(),
      adminConfigRepo.get(),
    ])
      .then(([d, m, c, config]) => {
        if (!vigente) return;
        setDirecciones(d);
        setMetodos(m);
        setCategorias(c);
        setPorcentajeItbis(config.itbis);
        setIdDireccion(d.find((x) => x.main)?.id ?? '');
        setIdMetodo(m.find((x) => x.isDefault)?.id ?? '');
      })
      .catch((err) => vigente && setCargaError(mensajeError(err, 'No se pudieron cargar los datos del hogar.')));
    return () => {
      vigente = false;
    };
  }, [abierta, idHogar]);

  const abrir = () => {
    setClave(crypto.randomUUID());
    setCreada(null);
    setEmpresas(null);
    setEmpresa(null);
    setOferta(null);
    setIdCategoria('');
    setIdCupo('');
    setIdsAdicionales([]);
    setHabitaciones('');
    setNotas('');
    setMotivo('');
    setErrorDelMotivo(null);
    setError(null);
    setAbierta(true);
  };

  const buscar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminCompanyRepo.list({ q: busqueda.trim() || undefined, estado: 'certificada', limite: 10 });
      setEmpresas(res.items);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo buscar empresas.'));
    }
  };

  const escogerEmpresa = async (e: AdminCompany) => {
    setEmpresa(e);
    setOferta(null);
    setIdCupo('');
    setIdsAdicionales([]);
    setError(null);
    try {
      const catalogo = catalogoDeEmpresa(e.id);
      const [servicios, adicionales, cupos] = await Promise.all([catalogo.list(), catalogo.listAddons(), cuposDeEmpresa(e.id)]);
      setOferta({ servicios, adicionales, cupos });
    } catch (err) {
      setError(mensajeError(err, 'No se pudo cargar la oferta de la empresa.'));
    }
  };

  const servicio = oferta?.servicios.find((s) => s.id === idCategoria) ?? null;
  const servicioDisponible = servicio !== null && servicio.offered && !servicio.paused && servicio.price !== null;
  const adicionalesDisponibles = useMemo(() => (oferta?.adicionales ?? []).filter((a) => a.offered && !a.paused && a.price !== null), [oferta]);

  const resumen = useMemo(() => {
    if (!servicioDisponible || porcentajeItbis === null || !servicio?.price) return null;
    const lineas = adicionalesDisponibles.filter((a) => idsAdicionales.includes(a.id)).map((a) => ({ nombre: a.name, precio: a.price ?? 0 }));
    const subtotal = servicio.price + lineas.reduce((t, l) => t + l.precio, 0);
    const itbis = itbisRD(subtotal, porcentajeItbis);
    return { lineas, subtotal, itbis, total: Math.round((subtotal + itbis) * 100) / 100 };
  }, [servicioDisponible, servicio, porcentajeItbis, adicionalesDisponibles, idsAdicionales]);

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    const faltante = !idDireccion
      ? 'Escoge la dirección del servicio.'
      : !idCategoria
        ? 'Escoge la categoría.'
        : !empresa
          ? 'Escoge la empresa.'
          : !servicioDisponible
            ? 'La empresa escogida no ofrece esa categoría ahora.'
            : !idCupo
              ? 'Escoge el cupo.'
              : !idMetodo
                ? 'Escoge un método de pago guardado.'
                : null;
    const problemaMotivo = errorMotivo(motivo);
    setError(faltante);
    setErrorDelMotivo(problemaMotivo);
    if (faltante || problemaMotivo) return;
    setEnviando(true);
    try {
      const res = await adminBookingRepo.create(
        {
          householdId: idHogar,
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
        clave
      );
      setCreada({ reserva: res.booking, pago: res.payment });
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la reserva.'));
    } finally {
      setEnviando(false);
    }
  };

  if (!abierta) {
    return (
      <button type="button" className="tbtn pri" style={{ alignSelf: 'flex-start' }} onClick={abrir}>
        Nueva reserva
      </button>
    );
  }

  return (
    <section aria-label="Nueva reserva" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, border: '1px solid var(--line)', borderRadius: 12 }}>
      <b style={{ fontSize: 13 }}>Nueva reserva para el hogar del ticket {ticket.code}</b>

      {creada ? (
        <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
          <div>
            Reserva <b>{creada.reserva.code}</b> agendada. Queda así hasta que el hogar pague.
          </div>
          <div>
            Total de la reserva: <b data-testid="total-real">{formatCurrencyRD(creada.reserva.totalRD)}</b>
          </div>
          <div>
            Enlace de pago para el hogar:{' '}
            <a href={creada.pago.url} target="_blank" rel="noreferrer">
              {creada.pago.url}
            </a>{' '}
            (vence {formatDateTime(creada.pago.expiresAt)}).
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link className="tbtn" to={`/admin/reservas?id=${creada.reserva.id}`}>
              Ver la reserva →
            </Link>
            <button type="button" className="tbtn" onClick={() => setAbierta(false)}>
              Cerrar
            </button>
          </div>
        </div>
      ) : cargaError ? (
        <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
          {cargaError}
        </p>
      ) : direcciones === null || metodos === null ? (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          Cargando los datos del hogar…
        </p>
      ) : (
        <form aria-label="Datos de la nueva reserva" onSubmit={confirmar} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={etiqueta}>
            Dirección
            <select value={idDireccion} onChange={(e) => setIdDireccion(e.target.value)} style={estiloCampo}>
              <option value="">Escoge una dirección…</option>
              {direcciones.map((d) => (
                <option key={d.id} value={d.id}>
                  {nombreDireccion(d)}
                </option>
              ))}
            </select>
          </label>

          <label style={etiqueta}>
            Categoría
            <select value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} style={estiloCampo}>
              <option value="">Escoge una categoría…</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Empresa</legend>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                aria-label="Buscar empresa"
                placeholder="Nombre, RNC o correo…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                style={{ ...estiloCampo, flex: 1, width: 'auto' }}
              />
              <button type="button" className="tbtn" onClick={buscar}>
                Buscar
              </button>
            </div>
            {empresas?.length === 0 && <span className="proto-muted" style={{ fontSize: 12 }}>No hay empresas certificadas con esa búsqueda.</span>}
            {empresas?.map((e) => (
              <label key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                <input type="radio" name={`empresa-${ticket.id}`} checked={empresa?.id === e.id} onChange={() => void escogerEmpresa(e)} />
                {e.name}
              </label>
            ))}
          </fieldset>

          {empresa && oferta && idCategoria && !servicioDisponible && (
            <p role="alert" style={{ fontSize: 12, color: '#7a4b00', background: '#fff8ec', borderRadius: 10, padding: '8px 10px', margin: 0 }}>
              {empresa.name} no ofrece {categorias.find((c) => c.id === idCategoria)?.name ?? 'esa categoría'} ahora. Busca otra empresa.
            </p>
          )}

          {empresa && oferta && (
            <>
              <label style={etiqueta}>
                Cupo
                <select value={idCupo} onChange={(e) => setIdCupo(e.target.value)} style={estiloCampo}>
                  <option value="">{oferta.cupos.length === 0 ? 'La empresa no tiene cupos en los próximos días' : 'Escoge un cupo…'}</option>
                  {oferta.cupos.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.free === 0}>
                      {etiquetaCupo(c)}
                    </option>
                  ))}
                </select>
              </label>

              {adicionalesDisponibles.length > 0 && (
                <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Adicionales</legend>
                  {adicionalesDisponibles.map((a) => (
                    <label key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={idsAdicionales.includes(a.id)}
                        onChange={() => setIdsAdicionales((ids) => (ids.includes(a.id) ? ids.filter((x) => x !== a.id) : [...ids, a.id]))}
                      />
                      {a.name} ({formatCurrencyRD(a.price ?? 0)})
                    </label>
                  ))}
                </fieldset>
              )}
            </>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8 }}>
            <label style={etiqueta}>
              Habitaciones
              <input type="number" min={1} value={habitaciones} onChange={(e) => setHabitaciones(e.target.value)} style={estiloCampo} />
            </label>
            <label style={etiqueta}>
              Instrucciones (opcional)
              <input value={notas} onChange={(e) => setNotas(e.target.value)} style={estiloCampo} />
            </label>
          </div>

          <label style={etiqueta}>
            Método de pago guardado
            <select value={idMetodo} onChange={(e) => setIdMetodo(e.target.value)} style={estiloCampo}>
              <option value="">{metodos.length === 0 ? 'El hogar no tiene métodos guardados' : 'Escoge un método…'}</option>
              {metodos.map((m) => (
                <option key={m.id} value={m.id}>
                  {nombreMetodo(m)}
                </option>
              ))}
            </select>
          </label>

          <section aria-label="Resumen" style={{ padding: '10px 12px', borderRadius: 10, background: '#faf4f0', border: '1px solid var(--line)', fontSize: 12.5 }}>
            <b>Resumen</b>
            {resumen && servicio ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 4, marginTop: 6 }}>
                <span>{servicio.name}</span>
                <span>{formatCurrencyRD(servicio.price ?? 0)}</span>
                {resumen.lineas.map((l) => (
                  <React.Fragment key={l.nombre}>
                    <span>{l.nombre}</span>
                    <span>{formatCurrencyRD(l.precio)}</span>
                  </React.Fragment>
                ))}
                <span>Subtotal</span>
                <span>{formatCurrencyRD(resumen.subtotal)}</span>
                <span>ITBIS ({porcentajeItbis} %)</span>
                <span>{formatCurrencyRD(resumen.itbis)}</span>
                <b>Total estimado</b>
                <b data-testid="total-reserva">{formatCurrencyRD(resumen.total)}</b>
              </div>
            ) : (
              <div className="proto-muted" style={{ marginTop: 6 }}>
                Escoge la categoría y una empresa que la ofrezca para ver el total.
              </div>
            )}
            <div className="proto-muted" style={{ marginTop: 6, fontSize: 11.5 }}>
              El total exacto lo calcula el servidor al confirmar. Los precios se congelan al confirmar. La reserva queda agendada hasta que el hogar pague con el enlace de la pasarela.
            </div>
          </section>

          <CampoMotivo id={idMotivo} valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />

          {error && (
            <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="tbtn pri" disabled={enviando}>
              {enviando ? 'Agendando…' : 'Confirmar reserva'}
            </button>
            <button type="button" className="tbtn" onClick={() => setAbierta(false)} disabled={enviando}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
