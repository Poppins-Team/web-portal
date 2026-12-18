import React, { useCallback, useEffect, useState } from 'react';
import { esCancelado } from '@/repositories';
import type { CatalogService, CompanyZone, Staff, StaffSchedule, StaffVerificationStatus } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaPersonal } from '@/features/company-profile/repositoriosEmpresa';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';
import { errorMotivo } from '@/features/admin/gestion/motivo';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { formatDateDO } from '@/utils/format';
import { FichaPersonal } from './FichaPersonal';
import { DialogoCuentaPersonal, type AccionCuenta } from './DialogoCuentaPersonal';
import { mensajePersonal } from './conflictos';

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
const labelStyle: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: 600,
  display: 'block',
  marginBottom: '4px',
};

/**
 * Personal de la empresa dentro del backoffice (ORDEN-ALAN-WEB-5 Y5, `GestionEmpresa`): lista, alta y ficha en paneles
 * laterales, porque ahí no hay rutas propias. El alta va sin contraseña ni documentos (le llega un correo y los
 * documentos se suben desde la ficha), con motivo, y las acciones de la cuenta (suspender, eliminar, acceso) quedan en
 * Cuentas. El portal de la empresa usa las páginas de M06 (`StaffListView`, `PersonalPerfilPage`, `PersonalFormPage`);
 * esta pantalla se rehace con el resto del backoffice en M08.
 */
export const PersonalEmbebido: React.FC = () => {
  const { addToast } = useUIStore();
  const { personal: staffRepository, empresa: companyRepository, catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const soloLectura = useSoloLecturaPersonal();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [filterMode, setFilterMode] = useState<'todos' | StaffVerificationStatus>('todos');
  const [drawerOpen, setDrawerOpen] = useState(false);
  // X5: ficha completa en el panel lateral y diálogo de suspender, reactivar o eliminar (DEC-05).
  const [fichaId, setFichaId] = useState<string | null>(null);
  const [versionFicha, setVersionFicha] = useState(0);
  const [accion, setAccion] = useState<{
    tipo: AccionCuenta;
    persona: { id: string; name: string };
  } | null>(null);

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
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);
  const [sinCorreo, setSinCorreo] = useState(false);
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
  }, [staffRepository]);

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
    setMotivo('');
    setErrorDelMotivo(null);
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

  const toggleCategory = (id: string) => setCategoryIds((current) => (current.includes(id) ? current.filter((c) => c !== id) : [...current, id]));

  const updateSchedule = (index: number, patch: Partial<StaffSchedule>) =>
    setSchedule((current) => current.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enBackoffice && password.length < 8) return setFormError('La contraseña debe tener al menos 8 caracteres.');
    if (!zoneId) return setFormError('Elige la zona de la trabajadora.');
    if (categoryIds.length === 0) return setFormError('Elige al menos un servicio que atiende.');
    if (schedule.some((s) => s.end <= s.start)) return setFormError('En cada horario, la hora de fin debe ser posterior a la de inicio.');
    if (!acceptedPolicy) return setFormError('Confirma que la trabajadora aceptó la política de privacidad.');
    if (!enBackoffice && (!cedulaFile || !antecedentesFile)) return setFormError('Adjunta la cédula y los antecedentes penales.');
    const problemaMotivo = enBackoffice ? errorMotivo(motivo) : null;
    setErrorDelMotivo(problemaMotivo);
    if (problemaMotivo) return;

    setSaving(true);
    setFormError(null);
    try {
      const { correoEnviado } = await staffRepository.create(
        {
          firstName,
          lastName,
          email,
          password: enBackoffice ? undefined : password,
          zoneId,
          categoryIds,
          schedule,
          policyVersion: VERSION_POLITICA,
          idCard: enBackoffice ? null : cedulaFile,
          criminalRecord: enBackoffice ? null : antecedentesFile,
        },
        enBackoffice ? motivo.trim() : undefined
      );
      addToast({
        title: 'Personal registrado',
        description: enBackoffice
          ? `${firstName} ${lastName} queda pendiente de verificación. Sube su cédula y sus antecedentes desde la ficha.`
          : `${firstName} ${lastName} fue registrada y queda pendiente de verificación por Poppins.`,
        type: 'success',
      });
      setSinCorreo(correoEnviado === false);
      setDrawerOpen(false);
      await fetchStaff();
    } catch (err) {
      if (!esCancelado(err)) setFormError(mensajePersonal(err, 'No se pudo registrar el personal.'));
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (member: Staff) => setFichaId(member.id);

  const terminarAccion = (mensaje: string) => {
    const eliminada = accion?.tipo === 'eliminar';
    setAccion(null);
    addToast({
      title: eliminada ? 'Cuenta eliminada' : 'Cuenta actualizada',
      description: mensaje,
      type: 'success',
    });
    if (eliminada) setFichaId(null);
    else setVersionFicha((v) => v + 1);
    void fetchStaff();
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
              {enBackoffice ? '+ Nueva trabajadora' : '+ Agregar personal'}
            </button>
          </div>
        )}
      </div>

      {sinCorreo && (
        <div
          role="alert"
          style={{
            padding: '10px 12px',
            background: '#fdf3e0',
            borderRadius: 10,
            border: '1px solid #f9e2b8',
            fontSize: 12,
            marginBottom: 10,
          }}
        >
          {AVISO_CORREO_NO_ENVIADO}
        </div>
      )}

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
                          <div
                            className="lg"
                            style={{
                              background: AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length],
                            }}
                          >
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
                      <span className={`proto-badge ${STAFF_STATUS_BADGE[member.status]}`}>{STAFF_STATUS_LABELS[member.status]}</span>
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
                      {!soloLectura && !enBackoffice && (
                        <button
                          className="tbtn"
                          onClick={() =>
                            setAccion({
                              tipo: member.accountStatus === 'suspendida' ? 'reactivar' : 'suspender',
                              persona: member,
                            })
                          }
                        >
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
        isOpen={fichaId !== null}
        onClose={() => setFichaId(null)}
        title={staffList.find((s) => s.id === fichaId)?.name ?? 'Ficha del personal'}
        description="Ficha del personal"
        footer={
          <button className="tbtn" onClick={() => setFichaId(null)}>
            Cerrar
          </button>
        }
      >
        {fichaId && (
          <FichaPersonal
            key={`${fichaId}-${versionFicha}`}
            id={fichaId}
            soloLectura={soloLectura}
            alCambiar={() => void fetchStaff()}
            alPedirAccion={(tipo, persona) => setAccion({ tipo, persona })}
          />
        )}
      </Drawer>

      <DialogoCuentaPersonal
        accion={accion?.tipo ?? null}
        persona={accion?.persona ?? null}
        alTerminar={terminarAccion}
        alCancelar={() => setAccion(null)}
      />

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={enBackoffice ? 'Nueva trabajadora' : 'Registrar personal de limpieza'}
        description={
          enBackoffice
            ? 'Le llega un correo para fijar su contraseña. Queda Pendiente hasta que Poppins apruebe la cédula y los antecedentes, que se suben desde la ficha.'
            : 'El personal nuevo inicia en estado Pendiente hasta que Poppins apruebe su cédula y antecedentes penales.'
        }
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
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                background: '#fbe7e7',
                color: 'var(--red)',
                borderRadius: 10,
                border: '1px solid #f2c9c9',
                fontSize: 12,
              }}
            >
              {formError}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label htmlFor="st-nombres" style={labelStyle}>
                Nombres
              </label>
              <input id="st-nombres" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label htmlFor="st-apellidos" style={labelStyle}>
                Apellidos
              </label>
              <input id="st-apellidos" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required style={inputStyle} />
            </div>
          </div>

          <div>
            <label htmlFor="st-correo" style={labelStyle}>
              Correo electrónico
            </label>
            <input id="st-correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
          </div>

          {!enBackoffice && (
            <div>
              <label htmlFor="st-clave" style={labelStyle}>
                Contraseña inicial (app móvil)
              </label>
              <input
                id="st-clave"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
                style={inputStyle}
              />
            </div>
          )}

          <div>
            <label htmlFor="st-zona" style={labelStyle}>
              Zona habitual
            </label>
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
            {categories
              .filter((c) => !c.retired)
              .map((c) => (
                <label
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    marginBottom: 4,
                  }}
                >
                  <input type="checkbox" checked={categoryIds.includes(c.id)} onChange={() => toggleCategory(c.id)} />
                  {c.name}
                </label>
              ))}
          </div>

          <div>
            <span style={labelStyle}>Horario semanal</span>
            {schedule.map((h, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: 6,
                  marginBottom: 6,
                  alignItems: 'center',
                }}
              >
                <select
                  value={h.day}
                  onChange={(e) => updateSchedule(i, { day: Number(e.target.value) })}
                  style={{ ...inputStyle, width: 'auto' }}
                  aria-label="Día"
                >
                  {DAY_NAMES.map((d, idx) => (
                    <option key={d} value={idx + 1}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={h.start}
                  onChange={(e) => updateSchedule(i, { start: e.target.value })}
                  style={{ ...inputStyle, width: 'auto' }}
                  aria-label="Inicio"
                />
                <input
                  type="time"
                  value={h.end}
                  onChange={(e) => updateSchedule(i, { end: e.target.value })}
                  style={{ ...inputStyle, width: 'auto' }}
                  aria-label="Fin"
                />
                <button
                  type="button"
                  className="tbtn"
                  onClick={() => setSchedule((c) => c.filter((_, idx) => idx !== i))}
                  aria-label="Quitar horario"
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" className="tbtn" onClick={() => setSchedule((c) => [...c, { day: 1, start: '08:00', end: '17:00' }])}>
              + Agregar horario
            </button>
          </div>

          {!enBackoffice && (
            <>
              <div>
                <label htmlFor="st-cedula" style={labelStyle}>
                  Cédula de identidad (PDF o imagen)
                </label>
                <input
                  id="st-cedula"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setCedulaFile(e.target.files?.[0] ?? null)}
                  style={{ fontSize: '12px' }}
                />
              </div>

              <div>
                <label htmlFor="st-antecedentes" style={labelStyle}>
                  Antecedentes penales (PDF o imagen)
                </label>
                <input
                  id="st-antecedentes"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setAntecedentesFile(e.target.files?.[0] ?? null)}
                  style={{ fontSize: '12px' }}
                />
              </div>
            </>
          )}

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              fontSize: 12,
            }}
          >
            <input type="checkbox" checked={acceptedPolicy} onChange={(e) => setAcceptedPolicy(e.target.checked)} />
            La trabajadora aceptó la política de privacidad de Poppins.
          </label>

          {enBackoffice && <CampoMotivo id="st-motivo" valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />}

          <div
            style={{
              padding: '10px 12px',
              background: '#fdf3e0',
              borderRadius: '10px',
              border: '1px solid #f9e2b8',
              fontSize: '11.5px',
              color: 'var(--warn)',
            }}
          >
            Solo el personal con verificación <strong>Aprobada</strong> aparece como sugerido para las reservas.
          </div>
        </form>
      </Drawer>
    </div>
  );
};
