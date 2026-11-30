import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { POPPINS_ICON_BASE64 } from '@/assets/prototypeAssets';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { useAdminAuthStore } from '../store';
import { AdminRole } from '../types';
import { ADMIN_DEMO_PROFILES } from '../mocks';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '../permissions';
import { Eye, EyeOff } from 'lucide-react';

/**
 * A01 · Acceso administrativo (/admin/login)
 * Layout dividido consistente con el prototipo de alta fidelidad.
 */
export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginAsRole } = useAdminAuthStore();
  const { addToast } = useUIStore();

  const [role, setRole] = useState<AdminRole>('SUPERVISOR');
  const [email, setEmail] = useState('supervisor@demo.test');
  const [password, setPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRoleChange = (nextRole: AdminRole) => {
    setRole(nextRole);
    const profile = ADMIN_DEMO_PROFILES.find((p) => p.role === nextRole);
    if (profile) setEmail(profile.email);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Ingresa un correo electrónico.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const logged = loginAsRole(role, email);
      setLoading(false);
      addToast({
        title: `Sesión iniciada como ${ROLE_LABELS[logged.role]}`,
        description: 'Acceso al panel administrativo de Poppins.',
        type: 'success',
      });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/admin/') ? from : '/admin/dashboard');
    }, 250);
  };

  return (
    <div className="auth-split">
      <aside className="auth-brandpane">
        <div className="auth-bp-top">
          <img src={POPPINS_ICON_BASE64} alt="Poppins" />
          <span className="wm">poppins.</span>
        </div>

        <div className="auth-bp-mid">
          <div className="role">PANEL ADMINISTRADOR</div>
          <h2>Supervisa y protege la plataforma Poppins</h2>
          <p>
            Certificaciones, verificaciones, pagos y disputas en un panel central.
          </p>
        </div>

        <div className="auth-bp-foot">
          Poppins · Higiene Asistida · ITSOLUCLICK, Santo Domingo
        </div>
      </aside>

      <main className="auth-formpane">
        <div className="auth-lcard">
          <h3>Acceso administrativo</h3>
          <div className="lsub">Acceso restringido al equipo de operaciones.</div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ marginBottom: '14px' }}>
                <FormError message={error} />
              </div>
            )}

            <div className="auth-lf">
              <label>Perfil de demostración</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {(['SOPORTE', 'SUPERVISOR', 'SUPERADMIN'] as AdminRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '10px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: role === r ? '1.5px solid var(--wine)' : '1.5px solid var(--line)',
                      background: role === r ? 'var(--wine)' : '#fff',
                      color: role === r ? '#fff' : 'var(--wine)',
                    }}
                  >
                    {ROLE_LABELS[r]}
                  </button>
                ))}
              </div>
              <div className="proto-muted" style={{ fontSize: '11px', marginTop: '6px' }}>
                {ROLE_DESCRIPTIONS[role]}
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="admin-email">Correo</label>
              <div className="auth-inpw">
                <span aria-hidden="true">✉️</span>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@poppins.do"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="admin-pass">Contraseña</label>
              <div className="auth-inpw">
                <span aria-hidden="true">🔒</span>
                <input
                  id="admin-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  style={{
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                    color: 'var(--sub)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-lbtn" disabled={loading}>
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <div className="auth-lhint">
            Acceso restringido — contacta a tu supervisor si no tienes cuenta.
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLoginPage;
