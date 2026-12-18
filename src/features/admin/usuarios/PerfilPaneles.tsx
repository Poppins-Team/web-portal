import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck, Briefcase, Building2, CalendarDays, Check, CircleX, ExternalLink, Eye, History, Info, KeyRound, LifeBuoy, Mail, Pencil, Percent,
  CirclePlus, MessageSquare, Save, Shield, TriangleAlert, User,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { ListaDatos, Tarjeta } from '@/components/ui/Tarjeta';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { ESTADO_EMPRESA, ESTADO_RESERVA, ESTADO_TICKET, PRIORIDAD_TICKET } from '@/components/ui/estadosInsignia';
import { getErrorMessage } from '@/lib/api';
import type { StaffDetail } from '@/types';
import { dineroRD, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { fechaDeReserva, fechaHoraDeReserva, horaDeReserva } from '@/features/reservas/formato';
import { adminAuditRepo, adminBookingRepo, adminUserRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { NIVEL_ETIQUETA } from '../niveles';
import { etiquetaAccion } from '../components/acciones';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdminBookingRow, AdminCompanyDetail, AuditEvent, UserAccountDetail } from '../types';
import { TIPO_INCIDENCIA } from '../soporte/comun';
import {
  DISPONIBILIDAD_ETIQUETA, ENTIDAD_BITACORA, ESTADO_CUENTA, ESTADO_INCIDENCIA, NIVELES_ASIGNABLES, PATRON_CLAVE, PATRON_CORREO, PERMISOS_NIVEL, ROL_ETIQUETA,
} from './comun';

const enlace: React.CSSProperties = { color: '#B9481B', fontWeight: 600 };

/** «Datos de la cuenta» y la segunda tarjeta según el rol (M07-V02, V05, V06, V13 y V14). */
export const PestanaGeneral: React.FC<{
  cuenta: UserAccountDetail;
  ficha: StaffDetail | null;
  nombresServicios: Record<string, string>;
  empresa: AdminCompanyDetail | null;
  recientes: AdminBookingRow[] | null;
}> = ({ cuenta, ficha, nombresServicios, empresa, recientes }) => {
  const puede = usePuede();
  const verEmpresa = puede('view_companies');
  const enlaceEmpresa = cuenta.companyId && cuenta.companyName ? (
    verEmpresa ? (
      <Link to={`/admin/empresas?id=${cuenta.companyId}`} style={enlace}>
        {cuenta.companyName}
      </Link>
    ) : (
      cuenta.companyName
    )
  ) : null;
  const estado = cuenta.status ? <Badge tono={ESTADO_CUENTA[cuenta.status][1]}>{ESTADO_CUENTA[cuenta.status][0]}</Badge> : null;

  return (
    <div className="grid2">
      <Tarjeta titulo="Datos de la cuenta" icono={<User />}>
        <ListaDatos
          filas={[
            ['Nombres', cuenta.firstNames],
            ['Apellidos', cuenta.lastNames],
            ['Correo', cuenta.email],
            ['Teléfono', cuenta.phone],
            ['Rol', ROL_ETIQUETA[cuenta.role]],
            [cuenta.role === 'administrador' ? 'Nivel' : 'Empresa', cuenta.adminLevel ? NIVEL_ETIQUETA[cuenta.adminLevel] : enlaceEmpresa],
            ['Estado', estado],
            ['Alta', fechaLarga(fechaSD(cuenta.createdAt))],
          ]}
        />
      </Tarjeta>
      {cuenta.role === 'hogar' ? (
        <Tarjeta titulo="Reservas recientes" icono={<CalendarDays />}>
          {recientes === null ? (
            <span className="faint">—</span>
          ) : recientes.length === 0 ? (
            <span className="faint">Sin reservas todavía.</span>
          ) : (
            <ul className="tl">
              {recientes.map((r) => (
                <li key={r.id}>
                  <span className="dotc">
                    <CalendarDays />
                  </span>
                  <div>
                    <div className="t">
                      <span className="mono">{r.code}</span> · {r.category}
                    </div>
                    <div className="s">
                      {fechaDeReserva(r.dateTime)} · {r.companyName} · {dineroRD(r.totalRD)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      ) : cuenta.role === 'personal' ? (
        <Tarjeta titulo="Trabajo" icono={<Briefcase />}>
          <ListaDatos
            filas={[
              ['Zona', ficha?.zone ?? null],
              ['Disponibilidad', ficha ? (DISPONIBILIDAD_ETIQUETA[ficha.availability] ?? ficha.availability) : null],
              ['Servicios', ficha ? ficha.categoryIds.map((id) => nombresServicios[id]).filter(Boolean).join(', ') || null : null],
              [
                'Ficha en la empresa',
                cuenta.companyId && verEmpresa ? (
                  <Link to={`/admin/empresas?id=${cuenta.companyId}`} style={enlace}>
                    Abrir
                  </Link>
                ) : null,
              ],
            ]}
          />
        </Tarjeta>
      ) : cuenta.role === 'responsable' ? (
        <Tarjeta titulo="Empresa" icono={<Building2 />}>
          <ListaDatos
            filas={[
              ['Empresa', cuenta.companyName],
              ['Estado de la empresa', empresa ? <Badge tono={ESTADO_EMPRESA[empresa.status][1]}>{ESTADO_EMPRESA[empresa.status][0]}</Badge> : null],
              ['RNC', empresa ? <span className="mono">{empresa.rnc}</span> : null],
            ]}
          />
        </Tarjeta>
      ) : (
        <Tarjeta titulo="Permisos del nivel" icono={<Shield />}>
          <div className="chips">
            {(cuenta.adminLevel ? PERMISOS_NIVEL[cuenta.adminLevel] : []).map((p) => (
              <span className="chip" key={p}>
                <Check className="i14" />
                {p}
              </span>
            ))}
          </div>
        </Tarjeta>
      )}
    </div>
  );
};

/** M07-V10 · Reservas del hogar o del personal, pedidas a la API con `idUsuario` o `idPersonal` (A «Abrir en Reservas»). */
export const PestanaReservas: React.FC<{ cuenta: UserAccountDetail }> = ({ cuenta }) => {
  const url = useParamsUrl();
  const navigate = useNavigate();
  const filtro = cuenta.role === 'hogar' ? { idUsuario: cuenta.id } : { idPersonal: cuenta.id };
  const lista = useListaServidor(() => adminBookingRepo.list({ ...filtro, pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }), `${cuenta.id}|${url.pagina}`);
  const items = lista.data?.items ?? [];

  const columnas: ColumnaTabla<AdminBookingRow>[] = [
    { clave: 'reserva', titulo: 'Reserva', celda: (b) => <b className="mono">{b.code}</b> },
    { clave: 'empresa', titulo: 'Empresa', celda: (b) => b.companyName },
    { clave: 'servicio', titulo: 'Servicio', celda: (b) => b.category },
    { clave: 'sector', titulo: 'Sector', celda: (b) => b.sector },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      celda: (b) => (
        <>
          {fechaDeReserva(b.dateTime)} <span className="muted">· {horaDeReserva(b.dateTime)}</span>
        </>
      ),
    },
    { clave: 'estado', titulo: 'Estado', celda: (b) => <Badge tono={ESTADO_RESERVA[b.status][1]}>{ESTADO_RESERVA[b.status][0]}</Badge> },
    { clave: 'total', titulo: 'Total', num: true, celda: (b) => <b>{dineroRD(b.totalRD)}</b> },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (b) => (
        <Link className="btn sm" to={`/admin/reservas/${b.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Revisar
        </Link>
      ),
    },
  ];

  return (
    <section className="card">
      <div className="ch">
        <span className="ico">
          <CalendarDays />
        </span>
        <div>
          <h3>Reservas</h3>
        </div>
        <div className="r">
          <Link className="btn sm" to={`/admin/reservas?${cuenta.role === 'hogar' ? 'idUsuario' : 'idPersonal'}=${cuenta.id}`}>
            <ExternalLink className="i14" />
            Abrir en Reservas
          </Link>
        </div>
      </div>
      <div className="cb flush">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={4} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las reservas.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState title="No se encontraron reservas" description="Esta cuenta no tiene reservas." />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(b) => b.id} alAbrir={(b) => navigate(`/admin/reservas/${b.id}`)} />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="reservas" onCambiar={url.setPagina} />
          </>
        )}
      </div>
    </section>
  );
};

/** M07-V12 · Tickets que abrió la cuenta (vienen en el detalle de la cuenta). */
export const PestanaTickets: React.FC<{ cuenta: UserAccountDetail }> = ({ cuenta }) => {
  const navigate = useNavigate();
  const puede = usePuede();
  const columnas: ColumnaTabla<UserAccountDetail['tickets'][number]>[] = [
    { clave: 'ticket', titulo: 'Ticket', celda: (t) => <b className="mono">{t.code}</b> },
    { clave: 'tipo', titulo: 'Tipo', celda: (t) => TICKET_TYPE_LABELS[t.type as keyof typeof TICKET_TYPE_LABELS] ?? t.type },
    {
      clave: 'prioridad',
      titulo: 'Prioridad',
      celda: (t) => {
        const p = PRIORIDAD_TICKET[t.priority as keyof typeof PRIORIDAD_TICKET];
        return p ? <Badge tono={p[1]}>{p[0]}</Badge> : t.priority;
      },
    },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (t) => {
        const e = ESTADO_TICKET[t.status as keyof typeof ESTADO_TICKET];
        return e ? <Badge tono={e[1]}>{e[0]}</Badge> : t.status;
      },
    },
    { clave: 'fecha', titulo: 'Fecha', celda: (t) => fechaLarga(fechaSD(t.createdAt)) },
  ];
  const abrir = puede('support_operations') ? (t: UserAccountDetail['tickets'][number]) => navigate(`/admin/soporte?id=${t.id}`) : undefined;
  return (
    <Tarjeta titulo="Tickets" icono={<LifeBuoy />} plana>
      {cuenta.tickets.length === 0 ? (
        <EmptyState title="Sin tickets" description="Esta cuenta no ha abierto tickets." />
      ) : (
        <Tabla columnas={columnas} filas={cuenta.tickets} idFila={(t) => t.id} alAbrir={abrir} />
      )}
    </Tarjeta>
  );
};

/** M07-V08 · Incidencias ligadas a la cuenta. La API entrega el id de la reserva, no su código: la columna enlaza a la reserva. */
export const PestanaIncidencias: React.FC<{ cuenta: UserAccountDetail }> = ({ cuenta }) => {
  const puede = usePuede();
  const columnas: ColumnaTabla<UserAccountDetail['incidents'][number]>[] = [
    {
      clave: 'reserva',
      titulo: 'Reserva',
      celda: (i) =>
        puede('view_bookings') ? (
          <Link className="btn sm" to={`/admin/reservas/${i.bookingId}`}>
            <Eye className="i14" />
            Ver reserva
          </Link>
        ) : (
          <span className="faint">—</span>
        ),
    },
    { clave: 'tipo', titulo: 'Tipo', celda: (i) => TIPO_INCIDENCIA[i.type as keyof typeof TIPO_INCIDENCIA] ?? i.type },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (i) => {
        const e = ESTADO_INCIDENCIA[i.status];
        return e ? <Badge tono={e[1]}>{e[0]}</Badge> : i.status;
      },
    },
    { clave: 'fecha', titulo: 'Fecha', celda: (i) => fechaLarga(fechaSD(i.createdAt)) },
  ];
  return (
    <Tarjeta titulo="Incidencias" icono={<TriangleAlert />} plana>
      {cuenta.incidents.length === 0 ? (
        <EmptyState title="Sin incidencias" description="No hay incidencias ligadas a esta cuenta." />
      ) : (
        <Tabla columnas={columnas} filas={cuenta.incidents} idFila={(i) => i.id} />
      )}
    </Tarjeta>
  );
};

/**
 * M07-V03 · Credenciales (A07 `guardar-cred`) y nivel de administrador (A08 `guardar-nivel`, solo superadmin).
 * El contrato no acepta `motivo` al cambiar credenciales: en su lugar se pide una confirmación sin campo de texto (decisión de Randy).
 */
export const PestanaCredenciales: React.FC<{ cuenta: UserAccountDetail; alCambiar: () => void }> = ({ cuenta, alCambiar }) => {
  const puede = usePuede();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [errorCorreo, setErrorCorreo] = useState(false);
  const [errorClave, setErrorClave] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [nivel, setNivel] = useState(cuenta.adminLevel ?? 'soporte');

  useEffect(() => {
    if (cuenta.adminLevel) setNivel(cuenta.adminLevel);
  }, [cuenta.adminLevel]);

  const revisar = () => {
    const correoOk = !correo.trim() || new RegExp(PATRON_CORREO).test(correo.trim());
    const claveOk = !clave || new RegExp(PATRON_CLAVE).test(clave);
    setErrorCorreo(!correoOk);
    setErrorClave(!claveOk);
    if (!correo.trim() && !clave) return showToast('Escribe un correo nuevo, una contraseña nueva o los dos.', 'error');
    if (!correoOk || !claveOk) return showToast('Revisa el correo y la contraseña.', 'error');
    setConfirmando(true);
  };

  const guardar = async () => {
    setTrabajando(true);
    try {
      await adminUserRepo.updateCredentials(cuenta.role, cuenta.id, { correo: correo.trim() || undefined, contrasena: clave || undefined });
      showToast(clave ? 'Credenciales actualizadas. Se cerraron todas sus sesiones.' : 'Correo actualizado.', 'success');
      setCorreo('');
      setClave('');
      setConfirmando(false);
      alCambiar();
    } catch (err) {
      setConfirmando(false);
      showToast(getErrorMessage(err, 'No se pudieron actualizar las credenciales.'), 'error');
    } finally {
      setTrabajando(false);
    }
  };

  const guardarNivel = async () => {
    if (nivel === cuenta.adminLevel) return showToast('Ese ya es su nivel.', 'warning');
    try {
      await adminUserRepo.changeAdminLevel(cuenta.id, nivel as (typeof NIVELES_ASIGNABLES)[number]);
      showToast(`${cuenta.name} ahora es ${NIVEL_ETIQUETA[nivel]}.`, 'success');
      alCambiar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el nivel.'), 'error');
    }
  };

  const conNivel = cuenta.role === 'administrador' && cuenta.adminLevel !== 'superadmin' && puede('manage_admins');

  return (
    <div className="grid2">
      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <KeyRound />
          </span>
          <h3>Credenciales</h3>
        </div>
        <div className="eb">
          <p className="note" style={{ margin: 0 }}>
            <Mail />
            <span>
              Hoy entra con <b style={{ color: 'var(--ink)' }}>{cuenta.email}</b>.
            </span>
          </p>
          <div className="field">
            <label htmlFor="cr-mail">Correo nuevo</label>
            <input className={`inp${errorCorreo ? ' err' : ''}`} id="cr-mail" type="email" placeholder={cuenta.email} value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="cr-pw">Contraseña nueva</label>
            <input
              className={`inp${errorClave ? ' err' : ''}`}
              id="cr-pw"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              placeholder="Vacío para no cambiarla"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
            />
            <span className="help">Al menos 8 caracteres, con letras y números. Cierra todas sus sesiones.</span>
          </div>
          <div>
            <button type="button" className="btn pri" onClick={revisar}>
              <Save className="i14" />
              Guardar credenciales
            </button>
          </div>
        </div>
      </section>
      {conNivel ? (
        <section className="ecard">
          <div className="eh">
            <span className="ico">
              <Shield />
            </span>
            <h3>Nivel de administrador</h3>
          </div>
          <div className="eb">
            <div className="field">
              <label htmlFor="nivel-sel">Nivel</label>
              <select className="inp" id="nivel-sel" value={nivel} onChange={(e) => setNivel(e.target.value as typeof nivel)}>
                {NIVELES_ASIGNABLES.map((n) => (
                  <option key={n} value={n}>
                    {NIVEL_ETIQUETA[n]}
                  </option>
                ))}
              </select>
              <span className="help">Solo el superadministrador cambia niveles.</span>
            </div>
            <div>
              <button type="button" className="btn pri" onClick={() => void guardarNivel()}>
                <Save className="i14" />
                Guardar nivel
              </button>
            </div>
          </div>
        </section>
      ) : (
        <Tarjeta titulo="Seguridad" icono={<Shield />}>
          <p className="note" style={{ margin: 0 }}>
            <Info />
            Cambiar la contraseña desde aquí cierra todas las sesiones de la cuenta. Avísale a la persona por un canal confiable.
          </p>
        </Tarjeta>
      )}
      <ConfirmDialog
        isOpen={confirmando}
        icon={<KeyRound />}
        title={`¿Cambiar las credenciales de ${cuenta.name}?`}
        description="Este cambio queda registrado en la bitácora."
        confirmLabel="Confirmar"
        isLoading={trabajando}
        onConfirm={() => void guardar()}
        onCancel={() => setConfirmando(false)}
      />
    </div>
  );
};

export const iconoAccion = (accion: string) =>
  /certificar|aprobar/.test(accion) ? BadgeCheck : /suspender|rechazar/.test(accion) ? CircleX : /comision/.test(accion) ? Percent : /crear/.test(accion) ? CirclePlus : /responder/.test(accion) ? MessageSquare : Pencil;

/** M07-V04 · Historial (bitácora): `GET /admin/bitacora?entidad&idEntidad`, solo para quien tiene `view_audit_log`. */
export const PestanaHistorial: React.FC<{ cuenta: UserAccountDetail }> = ({ cuenta }) => {
  const [eventos, setEventos] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEventos(null);
    setError(null);
    adminAuditRepo
      .list({ entidad: ENTIDAD_BITACORA[cuenta.role], idEntidad: cuenta.id, limite: 20 })
      .then((res) => vigente && setEventos(res.items))
      .catch((err) => vigente && setError(err));
    return () => {
      vigente = false;
    };
  }, [cuenta.role, cuenta.id, intento]);

  return (
    <Tarjeta titulo="Historial (bitácora)" descripcion="Cambios que hicieron los administradores sobre esta cuenta" icono={<History />}>
      {error ? (
        <ErrorState message={mensajeError(error, 'No se pudo cargar el historial.')} onRetry={() => setIntento((n) => n + 1)} />
      ) : !eventos ? (
        <TarjetaTablaEsqueleto filas={3} />
      ) : eventos.length === 0 ? (
        <EmptyState title="Sin cambios registrados" description="Las acciones de los administradores sobre este registro aparecen aquí." />
      ) : (
        <ul className="tl">
          {eventos.map((e) => {
            const Icono = iconoAccion(e.action);
            return (
              <li key={e.id}>
                <span className="dotc">
                  <Icono />
                </span>
                <div>
                  <div className="t">{etiquetaAccion(e.action)}</div>
                  <div className="s">
                    {e.adminName} · {fechaHoraDeReserva(e.date)}
                    {e.reason && (
                      <>
                        {' '}
                        · <i>“{e.reason}”</i>
                      </>
                    )}
                  </div>
                  {(e.before || e.after) && (
                    <div className="s">
                      {e.before ? `Antes: ${e.before}` : ''}
                      {e.before && e.after ? ' · ' : ''}
                      {e.after ? `Después: ${e.after}` : ''}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
};
