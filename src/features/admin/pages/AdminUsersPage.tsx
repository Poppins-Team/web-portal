import React, { useState } from 'react';
import { adminUserRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission, ROLE_LABELS } from '../permissions';
import type { AccountRole, AccountStatus, AdminRole, UserAccount, UserAccountDetail } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { showToast } from '@/utils/toast';
import { formatDateShort } from '@/utils/format';
import { fechaSD } from '@/utils/dates';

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

/**
 * A03 · Gestión de usuarios (/admin/usuarios). Lista de los cuatro roles con filtros (rol, estado y
 * búsqueda `q`) y paginación del servidor. Superadmin puede crear administradores, cambiar su nivel,
 * actualizar credenciales y eliminar cuentas.
 */
export const AdminUsersPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const rol = url.get('rol') as '' | AccountRole;
  const estado = url.get('estado') as '' | AccountStatus;
  const q = url.get('q');
  const [busqueda, setBusqueda] = useState(q);

  const lista = useListaServidor(
    () =>
      adminUserRepo.list({
        rol: rol || undefined,
        estado: estado || undefined,
        q: q || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${rol}|${estado}|${q}|${url.pagina}`
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newNombres, setNewNombres] = useState('');
  const [newApellidos, setNewApellidos] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newLevel, setNewLevel] = useState<NivelAsignable>('soporte');

  const [credTarget, setCredTarget] = useState<UserAccount | null>(null);
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [detailTarget, setDetailTarget] = useState<UserAccount | null>(null);
  const [detail, setDetail] = useState<UserAccountDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  const canManage = actor ? hasPermission(actor.role, 'users:manage') : false;
  const canManageAdmins = actor ? hasPermission(actor.role, 'users:manage_admins') : false;

  const openDetail = async (u: UserAccount) => {
    setDetailTarget(u);
    setDetail(null);
    setDetailError(null);
    try {
      setDetail(await adminUserRepo.getById(u.role, u.id));
    } catch (err) {
      setDetailError(err);
    }
  };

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
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el estado.'), 'error');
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
      showToast(getErrorMessage(err, 'No se pudo eliminar la cuenta.'), 'error');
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
        <form
          className="search"
          style={{ marginLeft: 'auto', width: 240 }}
          onSubmit={(e) => {
            e.preventDefault();
            url.set({ q: busqueda.trim() || undefined });
          }}
        >
          <span>🔎</span>
          <input
            placeholder="Buscar por nombre o correo…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar cuentas"
          />
        </form>
        {canManageAdmins && (
          <button className="tbtn pri" onClick={() => setCreateOpen(true)}>
            + Nuevo administrador
          </button>
        )}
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

      <Drawer
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.name ?? 'Cuenta'}
        description={detailTarget ? `${detailTarget.role} · ${detailTarget.email}` : undefined}
      >
        {detailError ? (
          <p className="proto-muted">{mensajeError(detailError, 'No se pudo cargar la cuenta.')}</p>
        ) : !detail ? (
          <p className="proto-muted">Cargando…</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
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
          </div>
        )}
      </Drawer>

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
    </div>
  );
};

export default AdminUsersPage;
