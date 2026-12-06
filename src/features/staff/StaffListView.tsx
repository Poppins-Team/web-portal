import React, { useCallback, useEffect, useState } from 'react';
import { catalogRepository, companyRepository, staffRepository } from '@/repositories';
import type { CatalogService, CompanyZone, Staff, StaffDetail, StaffSchedule, StaffVerificationStatus } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { useSoloLectura } from '@/store/authStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { formatDateDO } from '@/utils/format';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,var(--coral),var(--tang))',
  'linear-gradient(135deg,var(--wine),var(--red))',
  'linear-gradient(135deg,var(--red),var(--coral))',
  'linear-gradient(135deg,var(--tang),var(--tang2))',
  'linear-gradient(135deg,#7c1220,var(--wine))',
];

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const AVAILABILITY_LABELS = {
  disponible: 'Disponible',
  no_disponible: 'No disponible',
  vacaciones: 'De vacaciones',
} as const;

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: '12.5px',
};
const labelStyle: React.CSSProperties = { fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' };

export const StaffListView: React.FC = () => {
  const { addToast } = useUIStore();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [filterMode, setFilterMode] = useState<'todos' | StaffVerificationStatus>('todos');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail, setDetail] = useState<StaffDetail | null>(null);

  // Datos de apoyo del formulario (zonas de la empresa y categorías del catálogo)
  const [zones, setZones] = useState<CompanyZone[]>([]);
  const [categories, setCategories] = useState<CatalogService[]>([]);

  // Formulario de alta de personal
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<StaffSchedule[]>([]);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [cedulaFile, setCedulaFile] = useState<File | null>(null);
  const [antecedentesFile, setAntecedentesFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setStaffList(await staffRepository.list());
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el personal.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStaff();
  }, [fetchStaff]);

  const handleOpenAdd = async () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('');
    setZoneId('');
    setCategoryIds([]);
    setSchedule([]);
    setAcceptedPolicy(false);
    setCedulaFile(null);
    setAntecedentesFile(null);
    setFormError(null);
    setDrawerOpen(true);
    try {
      const [z, c] = await Promise.all([companyRepository.listZones(), catalogRepository.list()]);
      setZones(z);
      setCategories(c);
    } catch (err) {
      setFormError(getErrorMessage(err, 'No se pudieron cargar las zonas y categorías.'));
    }
  };

  const toggleCategory = (id: string) =>
    setCategoryIds((current) => (current.includes(id) ? current.filter((c) => c !== id) : [...current, id]));

  const updateSchedule = (index: number, patch: Partial<StaffSchedule>) =>
    setSchedule((current) => current.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setFormError('La contraseña debe tener al menos 8 caracteres.');
    if (!zoneId) return setFormError('Elige la zona de la trabajadora.');
    if (categoryIds.length === 0) return setFormError('Elige al menos un servicio que atiende.');
    if (schedule.some((s) => s.end <= s.start)) return setFormError('En cada horario, la hora de fin debe ser posterior a la de inicio.');
    if (!acceptedPolicy) return setFormError('Confirma que la trabajadora aceptó la política de privacidad.');
    if (!cedulaFile || !antecedentesFile) return setFormError('Adjunta la cédula y los antecedentes penales.');

    setSaving(true);
    setFormError(null);
    try {
      await staffRepository.create({
        firstName,
        lastName,
        email,
        password,
        zoneId,
        categoryIds,
        schedule,
        policyVersion: VERSION_POLITICA,
        idCard: cedulaFile,
        criminalRecord: antecedentesFile,
      });
      addToast({
        title: 'Personal registrado',
        description: `${firstName} ${lastName} fue registrada y queda pendiente de verificación por Poppins.`,
        type: 'success',
      });
      setDrawerOpen(false);
      await fetchStaff();
    } catch (err) {
      setFormError(getErrorMessage(err, 'No se pudo registrar el personal.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccount = async (staff: Staff) => {
    try {
      if (staff.accountStatus === 'suspendida') {
        await staffRepository.reactivate(staff.id);
        addToast({ title: 'Cuenta reactivada', description: `${staff.name} vuelve a estar activa.`, type: 'success' });
      } else {
        await staffRepository.suspend(staff.id);
        addToast({ title: 'Cuenta suspendida', description: `${staff.name} fue suspendida.`, type: 'info' });
      }
      await fetchStaff();
    } catch (err) {
      addToast({ title: 'Error al actualizar la cuenta', description: getErrorMessage(err), type: 'error' });
    }
  };

  const openDetail = async (member: Staff) => {
    try {
      setDetail(await staffRepository.getById(member.id));
    } catch (err) {
      addToast({ title: 'No se pudo cargar la ficha', description: getErrorMessage(err), type: 'error' });
    }
  };

  const filteredStaff = staffList.filter((s) => (filterMode === 'todos' ? true : s.status === filterMode));

  if (loading && staffList.length === 0) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={fetchStaff} />;

  const chip = (value: 'todos' | StaffVerificationStatus, label: string) => (
    <div className={`fchip ${filterMode === value ? 'on' : ''}`} onClick={() => setFilterMode(value)} role="button" tabIndex={0}>
      {label}
    </div>
  );

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {chip('todos', 'Todo el equipo')}
        {chip('aprobada', 'Aprobadas')}
        {chip('pendiente', 'Pendientes')}
        {chip('rechazada', 'Rechazadas')}
        {!soloLectura && (
          <div style={{ marginLeft: 'auto' }}>
            <button className="tbtn pri" onClick={handleOpenAdd}>
              + Agregar personal
            </button>
          </div>
        )}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Trabajadora / Especialista</th>
              <th>Zona</th>
              <th>Verificación</th>
              <th>Disponibilidad</th>
              <th>Alta</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px' }} className="proto-muted">
                  No se encontró personal con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              filteredStaff.map((member, index) => {
                const initials = member.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);
                return (
                  <tr key={member.id}>
                    <td>
                      <div className="proto-co" style={{ cursor: 'pointer' }} onClick={() => openDetail(member)}>
                        {member.photoUrl ? (
                          <img src={member.photoUrl} alt="" className="lg" style={{ objectFit: 'cover' }} />
                        ) : (
                          <div className="lg" style={{ background: AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length] }}>
                            {initials}
                          </div>
                        )}
                        <div>
                          <div className="nm">
                            {member.name}
                            {member.accountStatus === 'suspendida' && (
                              <span className="proto-badge b-gray" style={{ marginLeft: 6 }}>
                                Suspendida
                              </span>
                            )}
                          </div>
                          <div className="sub">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{member.zone}</td>
                    <td>
                      <span className={`proto-badge ${STAFF_STATUS_BADGE[member.status]}`}>
                        {STAFF_STATUS_LABELS[member.status]}
                      </span>
                    </td>
                    <td>
                      <span className={`proto-badge ${member.assignable ? 'b-ok' : 'b-gray'}`}>
                        {member.assignable ? 'Asignable' : AVAILABILITY_LABELS[member.availability]}
                      </span>
                    </td>
                    <td>{formatDateDO(member.createdAt)}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="tbtn" onClick={() => openDetail(member)}>
                        Ver ficha
                      </button>
                      {!soloLectura && (
                        <button className="tbtn" onClick={() => handleToggleAccount(member)}>
                          {member.accountStatus === 'suspendida' ? 'Reactivar' : 'Suspender'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Drawer
        isOpen={detail !== null}
        onClose={() => setDetail(null)}
        title={detail?.name ?? ''}
        description={detail ? `${detail.email} · ${detail.zone}` : undefined}
        footer={
          <button className="tbtn" onClick={() => setDetail(null)}>
            Cerrar
          </button>
        }
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12.5 }}>
            <div>
              <b>Servicios que atiende:</b>{' '}
              {detail.categoryIds.length === 0 ? '—' : `${detail.categoryIds.length} categoría(s)`}
            </div>
            <div>
              <b>Horario semanal:</b>
              {detail.schedule.length === 0 ? (
                <div className="proto-muted">Sin horario cargado.</div>
              ) : (
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                  {detail.schedule.map((h, i) => (
                    <li key={i}>
                      {DAY_NAMES[h.day - 1] ?? `Día ${h.day}`}: {h.start}–{h.end}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <b>Verificaciones:</b>
              {detail.verifications.map((v) => (
                <div key={v.id} style={{ marginTop: 6, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 10 }}>
                  <span className={`proto-badge ${STAFF_STATUS_BADGE[v.status]}`}>{STAFF_STATUS_LABELS[v.status]}</span>{' '}
                  <span className="proto-muted">Enviada el {formatDateDO(v.sentAt)}</span>
                  {v.notes && <div style={{ marginTop: 4 }}>Observaciones: {v.notes}</div>}
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Registrar personal de limpieza"
        description="El personal nuevo inicia en estado Pendiente hasta que Poppins apruebe su cédula y antecedentes penales."
        footer={
          <>
            <button className="tbtn" onClick={() => setDrawerOpen(false)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando…' : 'Registrar personal'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {formError && (
            <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, border: '1px solid #f2c9c9', fontSize: 12 }}>
              {formError}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label htmlFor="st-nombres" style={labelStyle}>Nombres</label>
              <input id="st-nombres" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label htmlFor="st-apellidos" style={labelStyle}>Apellidos</label>
              <input id="st-apellidos" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required style={inputStyle} />
            </div>
          </div>

          <div>
            <label htmlFor="st-correo" style={labelStyle}>Correo electrónico</label>
            <input id="st-correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
          </div>

          <div>
            <label htmlFor="st-clave" style={labelStyle}>Contraseña inicial (app móvil)</label>
            <input id="st-clave" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" required style={inputStyle} />
          </div>

          <div>
            <label htmlFor="st-zona" style={labelStyle}>Zona habitual</label>
            <select id="st-zona" value={zoneId} onChange={(e) => setZoneId(e.target.value)} required style={inputStyle}>
              <option value="">Elige una zona…</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.zone} · {z.province}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span style={labelStyle}>Servicios que atiende</span>
            {categories.map((c) => (
              <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 4 }}>
                <input type="checkbox" checked={categoryIds.includes(c.id)} onChange={() => toggleCategory(c.id)} />
                {c.name}
              </label>
            ))}
          </div>

          <div>
            <span style={labelStyle}>Horario semanal</span>
            {schedule.map((h, i) => (
              <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                <select value={h.day} onChange={(e) => updateSchedule(i, { day: Number(e.target.value) })} style={{ ...inputStyle, width: 'auto' }} aria-label="Día">
                  {DAY_NAMES.map((d, idx) => (
                    <option key={d} value={idx + 1}>{d}</option>
                  ))}
                </select>
                <input type="time" value={h.start} onChange={(e) => updateSchedule(i, { start: e.target.value })} style={{ ...inputStyle, width: 'auto' }} aria-label="Inicio" />
                <input type="time" value={h.end} onChange={(e) => updateSchedule(i, { end: e.target.value })} style={{ ...inputStyle, width: 'auto' }} aria-label="Fin" />
                <button type="button" className="tbtn" onClick={() => setSchedule((c) => c.filter((_, idx) => idx !== i))} aria-label="Quitar horario">✕</button>
              </div>
            ))}
            <button type="button" className="tbtn" onClick={() => setSchedule((c) => [...c, { day: 1, start: '08:00', end: '17:00' }])}>
              + Agregar horario
            </button>
          </div>

          <div>
            <label htmlFor="st-cedula" style={labelStyle}>Cédula de identidad (PDF o imagen)</label>
            <input id="st-cedula" type="file" accept=".pdf,image/*" onChange={(e) => setCedulaFile(e.target.files?.[0] ?? null)} style={{ fontSize: '12px' }} />
          </div>

          <div>
            <label htmlFor="st-antecedentes" style={labelStyle}>Antecedentes penales (PDF o imagen)</label>
            <input id="st-antecedentes" type="file" accept=".pdf,image/*" onChange={(e) => setAntecedentesFile(e.target.files?.[0] ?? null)} style={{ fontSize: '12px' }} />
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12 }}>
            <input type="checkbox" checked={acceptedPolicy} onChange={(e) => setAcceptedPolicy(e.target.checked)} />
            La trabajadora aceptó la política de privacidad de Poppins.
          </label>

          <div style={{ padding: '10px 12px', background: '#fdf3e0', borderRadius: '10px', border: '1px solid #f9e2b8', fontSize: '11.5px', color: 'var(--warn)' }}>
            Solo el personal con verificación <strong>Aprobada</strong> aparece como sugerido para las reservas.
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default StaffListView;
