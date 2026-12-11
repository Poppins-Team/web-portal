import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminUserRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { NIVEL_ETIQUETA as ROLE_LABELS } from '../niveles';
import type { AccountRole, AccountStatus, AdminRole, UserAccount, UserAccountDetail } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { CampoBusqueda, FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { ReservasEnConflicto } from '../components/ReservasEnConflicto';
import { reservasDelConflicto, type ReservaAsignada } from '@/features/staff/conflictos';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { showToast } from '@/utils/toast';
import { formatDateShort } from '@/utils/format';
import { fechaSD } from '@/utils/dates';
import { BotonNuevo } from '../gestion/BotonNuevo';
import { NuevoHogar } from '../hogares/NuevoHogar';
import { GestionHogar } from '../hogares/GestionHogar';
import { AVISO_CORREO_NO_ENVIADO } from '../hogares/comun';

type NivelAsignable = Exclude<AdminRole, 'superadmin'>;

const ROLES: { valor: '' | AccountRole; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'hogar', etiqueta: 'Hogar' },
  { valor: 'responsable', etiqueta: 'Responsables' },
  { valor: 'personal', etiqueta: 'Personal' },
  { valor: 'administrador', etiqueta: 'Administradores' },
];

const ESTADOS: { valor: '' | AccountStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Cualquier estado' },
  { valor: 'activa', etiqueta: 'Activas' },
  { valor: 'suspendida', etiqueta: 'Suspendidas' },
  { valor: 'invitada', etiqueta: 'Invitadas' },
];

const ORDEN = [
  { valor: 'fechaCreacion', etiqueta: 'Fecha de alta' },
  { valor: 'nombre', etiqueta: 'Nombre' },
];

const NIVELES = (Object.keys(ROLE_LABELS) as AdminRole[]).map((n) => ({ valor: n, etiqueta: ROLE_LABELS[n] }));

/** Entidad con la que la bitácora anota cada rol (`entityOf` del backend). */
const ENTIDAD_BITACORA: Record<AccountRole, string> = {
  hogar: 'usuario',
  responsable: 'responsable_empresa',
  personal: 'personal',
  administrador: 'administrador',
};

/**
 * A03 · Gestión de usuarios (/admin/usuarios). Lista de los cuatro roles con filtros del servidor en
 * la URL (rol, estado, nivel, empresa, rango de alta, búsqueda `q` y orden). El detalle se abre en un
 * panel lateral (`?id=rol.id`) con el historial de la bitácora. Las acciones dependen de
 * `manage_accounts` y `manage_admins` (capacidades de `GET /yo`).
 *
 * Hogares (ORDEN-ALAN-WEB-5 Y3): alta con "Nuevo hogar" y, en el detalle, sus datos, direcciones, teléfonos y
 * métodos de pago (`manage_households` para escribir, `view_accounts` para ver).
 */
export const AdminUsersPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const rol = url.get('rol') as '' | AccountRole;
  const estado = url.get('estado') as '' | AccountStatus;
  const q = url.get('q');
  const nivel = url.get('nivel') as '' | AdminRole;
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const navigate = useNavigate();

  const lista = useListaServidor(
    () =>
      adminUserRepo.list({
        rol: rol || undefined,
        estado: estado || undefined,
        q,
        nivel: nivel || undefined,
        idEmpresa,
        desde,
        hasta,
        orden: (orden || undefined) as 'nombre' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [rol, estado, q, nivel, idEmpresa, desde, hasta, orden, direccion, url.pagina].join('|')
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [creandoHogar, setCreandoHogar] = useState(false);
  /** Hogar recién creado cuyo correo para fijar la contraseña no salió (`correoEnviado: false`). */
  const [sinCorreo, setSinCorreo] = useState<string | null>(null);
  const [newNombres, setNewNombres] = useState('');
  const [newApellidos, setNewApellidos] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newLevel, setNewLevel] = useState<NivelAsignable>('soporte');

  const [credTarget, setCredTarget] = useState<UserAccount | null>(null);
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  /** DEC-05: el 409 `staff_has_assignments` abre este diálogo, que ofrece forzar la acción. */
  const [forzar, setForzar] = useState<{ target: UserAccount; accion: 'suspender' | 'eliminar'; reservas: ReservaAsignada[] } | null>(null);
  const [detail, setDetail] = useState<UserAccountDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  const canManage = puede('manage_accounts');
  const canManageAdmins = puede('manage_admins');

  // D-1: la URL guarda la cuenta abierta como "rol.id" (la ruta del detalle necesita los dos).
  const [rolAbierto, idAbierto] = url.abierto.split('.') as [AccountRole | '', string | undefined];
  const loadDetail = useCallback(async (r: AccountRole | '', id: string | undefined) => {
    setDetail(null);
    setDetailError(null);
    if (!r || !id) return;
    try {
      setDetail(await adminUserRepo.getById(r, id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    void loadDetail(rolAbierto, idAbierto);
  }, [rolAbierto, idAbierto, loadDetail]);

  /** Después de editar el hogar: el detalle se actualiza sin vaciarse, para no perder las secciones abiertas. */
  const refrescarDetalle = async () => {
    if (rolAbierto && idAbierto) {
      try {
        setDetail(await adminUserRepo.getById(rolAbierto, idAbierto));
      } catch (err) {
        setDetailError(err);
      }
    }
    await lista.recargar();
  };

  const openDetail = (u: UserAccount) => url.abrir(`${u.role}.${u.id}`);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUserRepo.createAdmin({
        nombres: newNombres,
        apellidos: newApellidos,
        correo: newEmail,
        contrasena: newPassword,
        nivel: newLevel,
        versionPolitica: VERSION_POLITICA,
      });
      setCreateOpen(false);
      setNewNombres('');
      setNewApellidos('');
      setNewEmail('');
      setNewPassword('');
      showToast('Administrador creado correctamente.', 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo crear el administrador.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeLevel = async (target: UserAccount, nivel: NivelAsignable) => {
    try {
      await adminUserRepo.changeAdminLevel(target.id, nivel);
      showToast(`Nivel de ${target.name} actualizado a ${ROLE_LABELS[nivel]}.`, 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el nivel.'), 'error');
    }
  };

  const handleToggleStatus = async (target: UserAccount) => {
    const suspender = target.status !== 'suspendida';
    try {
      if (suspender) await adminUserRepo.suspend(target.role, target.id);
      else await adminUserRepo.reactivate(target.role, target.id);
      showToast(`Cuenta de ${target.name} ${suspender ? 'suspendida' : 'reactivada'}.`, 'success');
      await Promise.all([lista.recargar(), idAbierto ? loadDetail(rolAbierto, idAbierto) : undefined]);
    } catch (err) {
      const reservas = suspender ? reservasDelConflicto(err) : null;
      if (reservas) setForzar({ target, accion: 'suspender', reservas });
      else showToast(getErrorMessage(err, 'No se pudo cambiar el estado.'), 'error');
    }
  };

  /** Repite la acción con `forzar`: el servidor marca las reservas confirmadas del personal para revisión. */
  const handleForzar = async () => {
    if (!forzar) return;
    const { target, accion } = forzar;
    setSaving(true);
    try {
      if (accion === 'suspender') {
        await adminUserRepo.suspend(target.role, target.id, { forzar: true });
        showToast(`Cuenta de ${target.name} suspendida. Sus reservas confirmadas quedaron marcadas para revisión.`, 'warning');
      } else {
        const resultado = await adminUserRepo.remove(target.role, target.id, { forzar: true });
        showToast(
          `${resultado === 'anonimizado' ? 'Se anonimizaron los datos de la cuenta' : 'Cuenta eliminada'}. Sus reservas confirmadas quedaron marcadas para revisión.`,
          'warning'
        );
      }
      setForzar(null);
      await Promise.all([lista.recargar(), idAbierto ? loadDetail(rolAbierto, idAbierto) : undefined]);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
      setForzar(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credTarget) return;
    setSaving(true);
    try {
      await adminUserRepo.updateCredentials(credTarget.role, credTarget.id, {
        correo: credEmail.trim() !== credTarget.email ? credEmail : undefined,
        contrasena: credPassword || undefined,
      });
      setCredTarget(null);
      setCredPassword('');
      showToast('Credenciales actualizadas.', 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron actualizar las credenciales.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const resultado = await adminUserRepo.remove(deleteTarget.role, deleteTarget.id);
      setDeleteTarget(null);
      showToast(
        resultado === 'anonimizado'
          ? 'La cuenta tenía historial: se anonimizaron sus datos personales.'
          : 'Cuenta eliminada correctamente.',
        'success'
      );
      await lista.recargar();
    } catch (err) {
      const reservas = reservasDelConflicto(err);
      if (reservas) {
        setForzar({ target: deleteTarget, accion: 'eliminar', reservas });
        setDeleteTarget(null);
      } else {
        showToast(getErrorMessage(err, 'No se pudo eliminar la cuenta.'), 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ROLES} valor={rol} onCambiar={(v) => url.set({ rol: v || undefined })} />
        <select
          className="fselect"
          value={estado}
          onChange={(e) => url.set({ estado: e.target.value || undefined })}
          aria-label="Filtrar por estado"
        >
          {ESTADOS.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.etiqueta}
            </option>
          ))}
        </select>
        <CampoBusqueda valor={q} onCambiar={(v) => url.set({ q: v })} placeholder="Buscar por nombre o correo…" etiqueta="Buscar cuentas" />
        <BotonNuevo capacidad="manage_households" etiqueta="Nuevo hogar" onClick={() => setCreandoHogar(true)} />
        <BotonNuevo capacidad="manage_admins" etiqueta="Nuevo administrador" onClick={() => setCreateOpen(true)} />
      </div>

      <div className="filterbar" style={{ alignItems: 'center' }}>
        <FiltroSelect etiqueta="Nivel" valor={nivel} opciones={NIVELES} onCambiar={(v) => url.set({ nivel: v })} />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudieron cargar las cuentas."
          vacio="No hay cuentas con estos filtros."
          onPagina={url.setPagina}
        >
          {(items) => (
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Cuenta</th>
                  <th>Rol</th>
                  <th>Nivel / Empresa</th>
                  <th>Estado</th>
                  <th>Alta</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={`${u.role}-${u.id}`}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div className="proto-muted" style={{ fontSize: 11 }}>
                        {u.email}
                      </div>
                    </td>
                    <td>
                      <span className="proto-badge b-tang">{u.role}</span>
                    </td>
                    <td>
                      {u.role === 'administrador' && canManageAdmins && u.adminLevel !== 'superadmin' ? (
                        <select
                          className="fselect"
                          value={u.adminLevel ?? 'soporte'}
                          onChange={(e) => handleChangeLevel(u, e.target.value as NivelAsignable)}
                          aria-label={`Nivel de ${u.name}`}
                        >
                          <option value="soporte">Soporte</option>
                          <option value="operaciones">Operaciones</option>
                          <option value="finanzas">Finanzas</option>
                        </select>
                      ) : (
                        <span>{u.adminLevel ? ROLE_LABELS[u.adminLevel] : (u.companyName ?? '—')}</span>
                      )}
                    </td>
                    <td>
                      {u.status ? (
                        <span className={`proto-badge ${u.status === 'activa' ? 'b-ok' : 'b-wine'}`}>{u.status}</span>
                      ) : (
                        <span className="proto-muted">—</span>
                      )}
                    </td>
                    <td>{formatDateShort(fechaSD(u.createdAt))}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="tbtn" onClick={() => openDetail(u)}>
                          Ver
                        </button>
                        {canManage && (u.role !== 'administrador' || canManageAdmins) && (
                          <button
                            className="tbtn"
                            onClick={() => {
                              setCredTarget(u);
                              setCredEmail(u.email);
                              setCredPassword('');
                            }}
                          >
                            Credenciales
                          </button>
                        )}
                        {canManage && u.role !== 'administrador' && (
                          <button className="tbtn" onClick={() => handleToggleStatus(u)}>
                            {u.status === 'suspendida' ? 'Reactivar' : 'Suspender'}
                          </button>
                        )}
                        {canManageAdmins && (
                          <button className="tbtn dg" onClick={() => setDeleteTarget(u)}>
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </EstadoLista>
      </div>

      <PanelDetalle
        abierto={creandoHogar}
        onCerrar={() => setCreandoHogar(false)}
        titulo="Nuevo hogar"
        descripcion="La cuenta se crea sin contraseña: le llega un correo para fijarla."
      >
        {creandoHogar && (
          <NuevoHogar
            onCreado={(cuenta, correoEnviado) => {
              setCreandoHogar(false);
              setSinCorreo(correoEnviado ? null : cuenta.id);
              showToast(`Creamos la cuenta de ${cuenta.name}.`, 'success');
              void lista.recargar();
              url.abrir(`hogar.${cuenta.id}`);
            }}
            onCancelar={() => setCreandoHogar(false)}
          />
        )}
      </PanelDetalle>

      <Drawer
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear nuevo administrador"
        description="Solo superadmin puede crear cuentas administrativas y asignar su nivel."
        footer={
          <>
            <button className="tbtn" onClick={() => setCreateOpen(false)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleCreateAdmin} disabled={saving}>
              {saving ? 'Creando…' : 'Crear administrador'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" placeholder="Nombres" value={newNombres} onChange={(e) => setNewNombres(e.target.value)} required style={estiloCampo} />
          <input type="text" placeholder="Apellidos" value={newApellidos} onChange={(e) => setNewApellidos(e.target.value)} required style={estiloCampo} />
          <input type="email" placeholder="Correo electrónico" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required style={estiloCampo} />
          <input
            type="password"
            placeholder="Contraseña inicial (mínimo 8 caracteres)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            style={estiloCampo}
          />
          <select value={newLevel} onChange={(e) => setNewLevel(e.target.value as NivelAsignable)} className="fselect" aria-label="Nivel">
            <option value="soporte">Soporte</option>
            <option value="operaciones">Operaciones</option>
            <option value="finanzas">Finanzas</option>
          </select>
        </form>
      </Drawer>

      <Drawer
        isOpen={Boolean(credTarget)}
        onClose={() => setCredTarget(null)}
        title={`Credenciales · ${credTarget?.name ?? ''}`}
        footer={
          <>
            <button className="tbtn" onClick={() => setCredTarget(null)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleSaveCredentials} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveCredentials} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="email" value={credEmail} onChange={(e) => setCredEmail(e.target.value)} placeholder="Nuevo correo" style={estiloCampo} />
          <input
            type="password"
            value={credPassword}
            onChange={(e) => setCredPassword(e.target.value)}
            placeholder="Nueva contraseña (vacío para no cambiar)"
            autoComplete="new-password"
            style={estiloCampo}
          />
        </form>
      </Drawer>

      <PanelDetalle
        abierto={Boolean(idAbierto)}
        onCerrar={url.cerrar}
        titulo={detail?.name ?? 'Cuenta'}
        descripcion={detail ? `${detail.role} · ${detail.email}` : undefined}
      >
        {detailError ? (
          <p className="proto-muted">{mensajeError(detailError, 'No se pudo cargar la cuenta.')}</p>
        ) : !detail ? (
          <p className="proto-muted">Cargando…</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
            {sinCorreo === detail.id && (
              <p role="alert" style={{ margin: 0, padding: '8px 10px', borderRadius: 8, background: '#fff4e5', color: '#8a4b00', fontSize: 12.5 }}>
                {AVISO_CORREO_NO_ENVIADO}
              </p>
            )}
            <div>
              Estado: {detail.status ?? '—'} · Alta: {formatDateShort(fechaSD(detail.createdAt))}
              {detail.adminLevel ? ` · Nivel: ${ROLE_LABELS[detail.adminLevel]}` : ''}
              {detail.companyName ? ` · Empresa: ${detail.companyName}` : ''}
            </div>
            <div>Teléfono: {detail.phone ?? '—'}</div>
            <div>Reservas: {detail.totalBookings}</div>
            <div>
              <b>Tickets ({detail.tickets.length})</b>
              {detail.tickets.map((t) => (
                <div key={t.id} className="proto-muted">
                  {t.code} · {t.type} · {t.status}
                </div>
              ))}
            </div>
            <div>
              <b>Incidencias ({detail.incidents.length})</b>
              {detail.incidents.map((i) => (
                <div key={i.id} className="proto-muted">
                  {i.type} · {i.status}
                </div>
              ))}
            </div>
            {(detail.role === 'hogar' || detail.role === 'personal') && puede('view_bookings') && (
              <button
                className="tbtn"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => navigate(`/admin/reservas?${detail.role === 'hogar' ? 'idUsuario' : 'idPersonal'}=${detail.id}`)}
              >
                Ver sus reservas →
              </button>
            )}
            <EspacioAcciones>
              {canManage && detail.role !== 'administrador' && (
                <button className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => handleToggleStatus(detail)}>
                  {detail.status === 'suspendida' ? 'Reactivar cuenta' : 'Suspender cuenta'}
                </button>
              )}
            </EspacioAcciones>
            {detail.role === 'hogar' && <GestionHogar cuenta={detail} onCambio={() => void refrescarDetalle()} />}
            <HistorialBitacora entidad={ENTIDAD_BITACORA[detail.role]} idEntidad={detail.id} />
          </div>
        )}
      </PanelDetalle>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`¿Eliminar la cuenta de ${deleteTarget?.name ?? ''}?`}
        description="Esta acción es irreversible. Si la cuenta tiene historial, se anonimizan sus datos personales."
        confirmLabel="Sí, eliminar cuenta"
        variant="danger"
        isLoading={saving}
      />

      <ConfirmDialog
        isOpen={forzar !== null}
        onCancel={() => setForzar(null)}
        onConfirm={() => void handleForzar()}
        title={`${forzar?.target.name ?? ''} tiene reservas asignadas`}
        description={`No se ${forzar?.accion === 'eliminar' ? 'eliminó' : 'suspendió'} la cuenta. Puedes pedir a la empresa que reasigne estas reservas o forzar la acción: sus reservas confirmadas quedan marcadas para revisión y la empresa debe reasignarlas.`}
        confirmLabel={forzar?.accion === 'eliminar' ? 'Forzar y eliminar' : 'Forzar y suspender'}
        cancelLabel="Volver"
        variant="danger"
        isLoading={saving}
      >
        {forzar && (
          <>
            <ReservasEnConflicto
              reservas={forzar.reservas}
              titulo={forzar.reservas.length === 1 ? '1 reserva asignada:' : `${forzar.reservas.length} reservas asignadas:`}
            />
            {puede('view_bookings') && (
              <button type="button" className="tbtn" onClick={() => navigate(`/admin/reservas?idPersonal=${forzar.target.id}`)}>
                Ver sus reservas →
              </button>
            )}
          </>
        )}
      </ConfirmDialog>
    </div>
  );
};

export default AdminUsersPage;
