import React, { useEffect, useState } from 'react';
import { staffRepository } from '@/repositories';
import { Staff } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';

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
  const [filterMode, setFilterMode] = useState<'todos' | 'verificados' | 'pendientes'>('todos');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Form states for new staff
  const [name, setName] = useState('');
  const [zone, setZone] = useState('Naco');
  const [phone, setPhone] = useState('809-555-0150');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Staff['status']>('VERIFICADO');
  const [saving, setSaving] = useState(false);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const data = await staffRepository.list();
      setStaffList(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleOpenAdd = () => {
    setName('');
    setZone('Piantini');
    setPhone('809-555-0150');
    setEmail('');
    setStatus('VERIFICADO');
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      await staffRepository.create({
        name,
        zone,
        status,
        phone,
        email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@poppins.do`,
        rating: status === 'VERIFICADO' ? 4.9 : 0,
      });
      addToast({
        title: 'Personal registrado',
        description: `Se ha añadido a ${name} al equipo operativo de la empresa.`,
        type: 'success',
      });
      setDrawerOpen(false);
      await fetchStaff();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerification = async (staff: Staff) => {
    const nextStatus = staff.status === 'VERIFICADO' ? 'PENDIENTE' : 'VERIFICADO';
    await staffRepository.updateStatus(staff.id, nextStatus);
    addToast({
      title: 'Estado actualizado',
      description: `El estado de ${staff.name} cambió a ${nextStatus}.`,
      type: 'info',
    });
    await fetchStaff();
  };

  const filteredStaff = staffList.filter((s) => {
    if (filterMode === 'verificados') return s.status === 'VERIFICADO';
    if (filterMode === 'pendientes') return s.status === 'PENDIENTE' || s.status === 'SUSPENDIDO';
    return true;
  });

  const verifiedCount = staffList.filter((s) => s.status === 'VERIFICADO').length;
  const pendingCount = staffList.filter((s) => s.status !== 'VERIFICADO').length;

  if (loading && staffList.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="proto-pane">
      {/* Barra de filtros por chips estilo Prototipo */}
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
          className={`fchip ${filterMode === 'verificados' ? 'on' : ''}`}
          onClick={() => setFilterMode('verificados')}
          role="button"
          tabIndex={0}
        >
          Verificadas · {verifiedCount}
        </div>
        <div
          className={`fchip ${filterMode === 'pendientes' ? 'on' : ''}`}
          onClick={() => setFilterMode('pendientes')}
          role="button"
          tabIndex={0}
        >
          Pendientes / Susp. · {pendingCount}
        </div>

        <div style={{ marginLeft: 'auto' }}>
          <button className="tbtn pri" onClick={handleOpenAdd}>
            + Agregar personal
          </button>
        </div>
      </div>

      {/* Tabla estilo prototipo */}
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
                  No se encontraron trabajadoras con el filtro seleccionado.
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
                          <div className="nm">{member.name}</div>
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
                      {member.status === 'VERIFICADO' && (
                        <span className="proto-badge b-ok">✔ Verificada</span>
                      )}
                      {member.status === 'PENDIENTE' && (
                        <span className="proto-badge b-warn">⏳ En verificación</span>
                      )}
                      {member.status === 'SUSPENDIDO' && (
                        <span className="proto-badge b-wine">Suspendida</span>
                      )}
                    </td>
                    <td>
                      <span className="proto-muted" style={{ fontSize: '11.5px' }}>
                        {member.phone}
                      </span>
                    </td>
                    <td>
                      <button
                        className="tbtn"
                        onClick={() => handleToggleVerification(member)}
                        title={
                          member.status === 'VERIFICADO'
                            ? 'Pausar o suspender habilitación'
                            : 'Habilitar y verificar especialista'
                        }
                      >
                        {member.status === 'VERIFICADO' ? 'Pausar' : 'Verificar'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Drawer para Registrar Personal */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Registrar personal de limpieza"
        description="El personal con estado VERIFICADO podrá ser asignado inmediatamente a reservas confirmadas."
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
              Zona de cobertura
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
              <option value="SDE">Santo Domingo Este (SDE)</option>
              <option value="Los Cacicazgos">Los Cacicazgos</option>
            </select>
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
              Correo electrónico (opcional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@poppins.do"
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
              Estado inicial de verificación
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Staff['status'])}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            >
              <option value="VERIFICADO">VERIFICADO (Habilitado para asignar)</option>
              <option value="PENDIENTE">PENDIENTE (En revisión)</option>
              <option value="SUSPENDIDO">SUSPENDIDO</option>
            </select>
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
            🛡️ <strong>Regla RN-04:</strong> Solo el personal verificado podrá atender reservas confirmadas en la plataforma.
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default StaffListView;
