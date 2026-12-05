import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AdminRole } from '../types';
import { ROLE_LABELS } from '../permissions';

interface AccessDeniedProps {
  role: AdminRole;
  sectionLabel: string;
  requiredRoles?: string;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  role,
  sectionLabel,
  requiredRoles = 'Supervisor o Superadmin',
}) => {
  const navigate = useNavigate();

  return (
    <div className="proto-pane">
      <div
        className="proto-card"
        style={{
          maxWidth: '580px',
          margin: '32px auto',
          textAlign: 'center',
          padding: '36px 28px',
        }}
      >
        <div
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            background: '#fbe7e7',
            color: 'var(--red)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 14px',
          }}
        >
          <ShieldAlert className="w-7 h-7" />
        </div>

        <span className="proto-badge b-wine" style={{ marginBottom: '10px' }}>
          Sin permiso · Control RBAC demo
        </span>

        <h2
          style={{
            fontSize: '18px',
            fontWeight: 700,
            color: 'var(--wine)',
            marginBottom: '8px',
          }}
        >
          Acceso restringido a {sectionLabel}
        </h2>

        <p className="proto-muted" style={{ lineHeight: 1.6, marginBottom: '20px' }}>
          Tu sesión actual tiene el rol <strong style={{ color: 'var(--ink)' }}>{ROLE_LABELS[role]}</strong>.
          Esta vista requiere perfil <strong style={{ color: 'var(--ink)' }}>{requiredRoles}</strong>.
          Las acciones también están bloqueadas en los servicios simulados.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button className="tbtn pri" onClick={() => navigate('/admin/dashboard')}>
            Volver al Dashboard global
          </button>
          <button className="tbtn" onClick={() => navigate('/admin/login')}>
            Cambiar rol de demostración
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccessDenied;
