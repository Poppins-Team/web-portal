import React, { useEffect, useState } from 'react';
import { staffRepository } from '@/repositories';
import { Staff, StaffVerificationStatus } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,var(--coral),var(--tang))',
  'linear-gradient(135deg,var(--wine),var(--red))',
  'linear-gradient(135deg,var(--red),var(--coral))',
  'linear-gradient(135deg,var(--tang),var(--tang2))',
  'linear-gradient(135deg,#7c1220,var(--wine))',
];

export const StaffListView: React.FC = () => {
  const { addToast } = useUIStore();
  const [loading, setLoading] = useState(true);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [filterMode, setFilterMode] = useState<'todos' | StaffVerificationStatus>('todos');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Formulario de alta de personal
  const [name, setName] = useState('');
  const [zone, setZone] = useState('Naco');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cedulaFile, setCedulaFile] = useState<File | null>(null);
  const [antecedentesFile, setAntecedentesFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const data = await staffRepository.list();
      setStaffList(data);
    } catch (err) {
      addToast({
        title: 'Error al cargar personal',
        description: getErrorMessage(err),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenAdd = () => {
    setName('');
    setZone('Piantini');
    setPhone('');
    setEmail('');
    setPassword('');
    setCedulaFile(null);
    setAntecedentesFile(null);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setSaving(true);
    try {
      await staffRepository.create({
        name: name.trim(),
        zone,
        status: 'pendiente',
        phone: phone.trim(),
        email: email.trim(),
        rating: 0,
        contrasena: password || undefined,
        cedula: cedulaFile,
        antecedentesPenales: antecedentesFile,
      });
      addToast({
        title: 'Personal registrado',
        description: `${name} fue registrado en estado Pendiente de verificación por Poppins.`,
        type: 'success',
      });
      setDrawerOpen(false);
      await fetchStaff();
    } catch (err) {
      addToast({
        title: 'No se pudo registrar',
        description: getErrorMessage(err),
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccount = async (staff: Staff) => {
    try {
      if (staff.accountStatus === 'suspendida') {
        await staffRepository.reactivate(staff.id);
        addToast({
          title: 'Cuenta reactivada',
          description: `${staff.name} vuelve a estar activa.`,
          type: 'success',
        });
      } else {
        await staffRepository.suspend(staff.id);
        addToast({
          title: 'Cuenta suspendida',
          description: `${staff.name} fue suspendida temporalmente.`,
          type: 'info',
        });
      }
      await fetchStaff();
    } catch (err) {
      addToast({
        title: 'Error al actualizar cuenta',
        description: getErrorMessage(err),
        type: 'error',
      });
    }
  };

  const filteredStaff = staffList.filter((s) =>
    filterMode === 'todos' ? true : s.status === filterMode
  );

  const approvedCount = staffList.filter((s) => s.status === 'aprobada').length;
  const pendingCount = staffList.filter((s) => s.status === 'pendiente').length;
  const rejectedCount = staffList.filter((s) => s.status === 'rechazada').length;

  if (loading && staffList.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${filterMode === 'todos' ? 'on' : ''}`}
          onClick={() => setFilterMode('todos')}
          role="button"
          tabIndex={0}
        >
          Todo el equipo · {staffList.length}
        </div>
        <div
          className={`fchip ${filterMode === 'aprobada' ? 'on' : ''}`}
          onClick={() => setFilterMode('aprobada')}
          role="button"
          tabIndex={0}
        >
          Aprobadas · {approvedCount}
        </div>
        <div
          className={`fchip ${filterMode === 'pendiente' ? 'on' : ''}`}
          onClick={() => setFilterMode('pendiente')}
          role="button"
          tabIndex={0}
        >
          Pendientes · {pendingCount}
        </div>
        <div
          className={`fchip ${filterMode === 'rechazada' ? 'on' : ''}`}
          onClick={() => setFilterMode('rechazada')}
          role="button"
          tabIndex={0}
        >
          Rechazadas · {rejectedCount}
        </div>

        <div style={{ marginLeft: 'auto' }}>
          <button className="tbtn pri" onClick={handleOpenAdd}>
            + Agregar personal
          </button>
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Trabajadora / Especialista</th>
              <th>Zona</th>
              <th>Servicios</th>
              <th>Calificación</th>
              <th>Verificación</th>
              <th>Contacto</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }} className="proto-muted">
                  No se encontró personal con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              filteredStaff.map((member, index) => {
                const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
                const initials = member.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <tr key={member.id}>
                    <td>
                      <div className="proto-co">
                        <div className="lg" style={{ background: gradient }}>
                          {initials}
                        </div>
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
                      <b>{member.completedJobs}</b> servicios
                    </td>
                    <td>
                      {member.rating > 0 ? (
                        <span className="proto-rating">⭐ {member.rating.toFixed(1)}</span>
                      ) : (
                        <span className="proto-muted">—</span>
                      )}
                    </td>
                    <td>
                      <span className={`proto-badge ${STAFF_STATUS_BADGE[member.status]}`}>
                        {STAFF_STATUS_LABELS[member.status]}
                      </span>
                    </td>
                    <td>
                      <span className="proto-muted" style={{ fontSize: '11.5px' }}>
                        {member.phone}
                      </span>
                    </td>
                    <td>
                      <button
                        className="tbtn"
                        onClick={() => handleToggleAccount(member)}
                      >
                        {member.accountStatus === 'suspendida' ? 'Reactivar' : 'Suspender'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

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
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Nombre y apellido
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Carmen Rodríguez"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Correo electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="carmen@cleanpro.do"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Contraseña inicial (app móvil)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Teléfono de contacto
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="809-555-0150"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Zona habitual
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            >
              <option value="Naco">Naco</option>
              <option value="Piantini">Piantini</option>
              <option value="Bella Vista">Bella Vista</option>
              <option value="Gazcue">Gazcue</option>
              <option value="Santo Domingo Este">Santo Domingo Este</option>
              <option value="Los Cacicazgos">Los Cacicazgos</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Cédula de identidad (PDF o imagen)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setCedulaFile(e.target.files?.[0] ?? null)}
              style={{ fontSize: '12px' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Antecedentes penales (PDF o imagen)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setAntecedentesFile(e.target.files?.[0] ?? null)}
              style={{ fontSize: '12px' }}
            />
          </div>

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
            🛡️ Solo el personal con verificación <strong>Aprobada</strong> podrá ser asignado a
            reservas confirmadas.
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default StaffListView;
