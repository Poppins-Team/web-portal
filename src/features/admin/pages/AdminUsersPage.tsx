import React, { useEffect, useMemo, useState } from 'react';
import { adminUserRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission, ROLE_LABELS } from '../permissions';
import { AccountRole, AdminRole, UserAccount } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const ROLE_FILTER_LABELS: Record<'todos' | AccountRole, string> = {
  todos: 'Todos',
  hogar: 'Hogar',
  responsable: 'Responsables',
  personal: 'Personal',
  administrador: 'Administradores',
};

/**
 * A03 · Gestión de usuarios (/admin/usuarios)
 * Lista los 4 roles oficiales (hogar, responsable, personal, administrador).
 * Superadmin puede crear administradores, cambiar su nivel, actualizar credenciales y eliminar cuentas.
 */
export const AdminUsersPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [roleFilter, setRoleFilter] = useState<'todos' | AccountRole>('todos');
  const [search, setSearch] = useState('');

  // Crear administrador (solo superadmin)
  const [createOpen, setCreateOpen] = useState(false);
  const [newNombres, setNewNombres] = useState('');
  const [newApellidos, setNewApellidos] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newLevel, setNewLevel] = useState<AdminRole>('soporte');

  // Credenciales
  const [credTarget, setCredTarget] = useState<UserAccount | null>(null);
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');

  // Eliminar cuenta
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [saving, setSaving] = useState(false);

  const canManage = actor ? hasPermission(actor.role, 'users:manage') : false;
  const canManageAdmins = actor ? hasPermission(actor.role, 'users:manage_admins') : false;

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await adminUserRepo.list());
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las cuentas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      if (roleFilter !== 'todos' && u.role !== roleFilter) return false;
      if (q && !`${u.name} ${u.email} ${u.id} ${u.companyName ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [users, roleFilter, search]);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    setSaving(true);
    try {
      await adminUserRepo.createAdmin(actor, {
        nombres: newNombres.trim(),
        apellidos: newApellidos.trim(),
        correo: newEmail.trim(),
        contrasena: newPassword,
        nivel: newLevel,
      });
      setCreateOpen(false);
      setNewNombres('');
      setNewApellidos('');
      setNewEmail('');
      setNewPassword('');
      showToast('Administrador creado correctamente.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo crear el administrador.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeLevel = async (target: UserAccount, nivel: AdminRole) => {
    if (!actor) return;
    try {
      await adminUserRepo.changeAdminLevel(actor, target.id, nivel);
      showToast(`Nivel de ${target.name} actualizado a ${ROLE_LABELS[nivel]}.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el nivel.'), 'error');
    }
  };

  const handleToggleStatus = async (target: UserAccount) => {
    if (!actor) return;
    const nextStatus = target.status === 'suspendida' ? 'activa' : 'suspendida';
    const reason =
      nextStatus === 'suspendida'
        ? window.prompt('Motivo de suspensión de la cuenta:') || ''
        : 'Reactivación administrativa';
    if (nextStatus === 'suspendida' && !reason.trim()) return;
    try {
      await adminUserRepo.changeStatus(actor, target, nextStatus, reason);
      showToast(`Cuenta ${target.name} actualizada a ${nextStatus}.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el estado.'), 'error');
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !credTarget) return;
    setSaving(true);
    try {
      await adminUserRepo.updateCredentials(actor, credTarget.role, credTarget.id, {
        ...(credEmail.trim() && credEmail.trim() !== credTarget.email ? { correo: credEmail.trim() } : {}),
        ...(credPassword ? { contrasena: credPassword } : {}),
      });
      setCredTarget(null);
      setCredPassword('');
      showToast('Credenciales actualizadas.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron actualizar las credenciales.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!actor || !deleteTarget) return;
    setSaving(true);
    try {
      await adminUserRepo.deleteAccount(actor, deleteTarget);
      setDeleteTarget(null);
      showToast('Cuenta eliminada correctamente.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo eliminar la cuenta.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['todos', 'hogar', 'responsable', 'personal', 'administrador'] as const).map((r) => (
          <div
            key={r}
            className={`fchip ${roleFilter === r ? 'on' : ''}`}
            onClick={() => setRoleFilter(r)}
            role="button"
            tabIndex={0}
          >
            {ROLE_FILTER_LABELS[r]} ·{' '}
            {r === 'todos' ? users.length : users.filter((u) => u.role === r).length}
          </div>
        ))}
        <div className="search" style={{ marginLeft: 'auto', width: 220 }}>
          <span>🔎</span>
          <input
            placeholder="Nombre, correo o ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {canManageAdmins && (
          <button className="tbtn pri" onClick={() => setCreateOpen(true)}>
            + Nuevo administrador
          </button>
        )}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Rol</th>
              <th>Nivel / Empresa</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={`${u.role}-${u.id}`}>
                <td>
                  <div style={{ fontWeight: 600 }}>{u.name}</div>
                  <div className="proto-muted" style={{ fontSize: 11 }}>{u.email}</div>
                </td>
                <td>
                  <span className="proto-badge b-tang">{u.role}</span>
                </td>
                <td>
                  {u.role === 'administrador' && canManageAdmins ? (
                    <select
                      className="fselect"
                      value={u.adminLevel ?? 'soporte'}
                      onChange={(e) => handleChangeLevel(u, e.target.value as AdminRole)}
                      aria-label={`Nivel de ${u.name}`}
                    >
                      <option value="soporte">Soporte</option>
                      <option value="operaciones">Operaciones</option>
                      <option value="finanzas">Finanzas</option>
                      <option value="superadmin">Superadmin</option>
                    </select>
                  ) : (
                    <span>{u.adminLevel ? ROLE_LABELS[u.adminLevel] : u.companyName || '—'}</span>
                  )}
                </td>
                <td>
                  {u.status ? (
                    <span className={`proto-badge ${u.status === 'activa' ? 'b-ok' : 'b-wine'}`}>
                      {u.status}
                    </span>
                  ) : (
                    <span className="proto-badge b-gray">admin</span>
                  )}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
      </div>

      {/* Drawer crear administrador */}
      <Drawer
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear nuevo administrador"
        description="Solo superadmin puede crear cuentas administrativas y asignar su nivel."
        footer={
          <>
            <button className="tbtn" onClick={() => setCreateOpen(false)}>Cancelar</button>
            <button className="tbtn pri" onClick={handleCreateAdmin} disabled={saving}>
              {saving ? 'Creando…' : 'Crear administrador'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            placeholder="Nombres"
            value={newNombres}
            onChange={(e) => setNewNombres(e.target.value)}
            required
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <input
            type="text"
            placeholder="Apellidos"
            value={newApellidos}
            onChange={(e) => setNewApellidos(e.target.value)}
            required
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <input
            type="email"
            placeholder="Correo electrónico"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <input
            type="password"
            placeholder="Contraseña inicial (mínimo 8 caracteres)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <select
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value as AdminRole)}
            className="fselect"
          >
            <option value="soporte">Soporte</option>
            <option value="operaciones">Operaciones</option>
            <option value="finanzas">Finanzas</option>
            <option value="superadmin">Superadmin</option>
          </select>
        </form>
      </Drawer>

      {/* Drawer actualizar credenciales */}
      <Drawer
        isOpen={Boolean(credTarget)}
        onClose={() => setCredTarget(null)}
        title={`Credenciales · ${credTarget?.name ?? ''}`}
        footer={
          <>
            <button className="tbtn" onClick={() => setCredTarget(null)}>Cancelar</button>
            <button className="tbtn pri" onClick={handleSaveCredentials} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveCredentials} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="email"
            value={credEmail}
            onChange={(e) => setCredEmail(e.target.value)}
            placeholder="Nuevo correo"
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <input
            type="password"
            value={credPassword}
            onChange={(e) => setCredPassword(e.target.value)}
            placeholder="Nueva contraseña (dejar vacío para no cambiar)"
            style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
        </form>
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`¿Eliminar cuenta de ${deleteTarget?.name ?? ''}?`}
        description="Esta acción es irreversible y eliminará el acceso de la cuenta seleccionada."
        confirmLabel="Sí, eliminar cuenta"
        variant="danger"
        isLoading={saving}
      />
    </div>
  );
};

export default AdminUsersPage;
