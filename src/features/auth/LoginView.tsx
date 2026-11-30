import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import isotipoColor from '@/assets/brand/poppins-isotipo-color.png';
import { FormError } from '@/components/ui/ErrorState';
import { Eye, EyeOff } from 'lucide-react';

export const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { addToast } = useUIStore();

  const [email, setEmail] = useState('empresa@correo.do');
  const [password, setPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Por favor ingresa un correo electrónico.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const success = login(email, password);
      setLoading(false);
      if (success) {
        addToast({
          title: 'Sesión iniciada con éxito',
          description: 'Bienvenido al panel empresarial de Poppins.',
          type: 'success',
        });
        navigate('/empresa/dashboard');
      } else {
        setError('Credenciales no válidas para acceder al panel.');
      }
    }, 300);
  };

  return (
    <div className="auth-split">
      {/* Panel izquierdo de marca */}
      <aside className="auth-brandpane">
        <div className="auth-bp-top">
          <img src={isotipoColor} alt="Poppins" style={{ background: '#fff', padding: '2px' }} />
          <span className="wm">poppins.</span>
        </div>

        <div className="auth-bp-mid">
          <div className="role">PANEL EMPRESA</div>
          <h2>Gestiona tu operación de limpieza en un solo lugar</h2>
          <p>
            Reservas confirmadas, agenda, personal y pagos — todo conectado a Poppins.
          </p>
        </div>

        <div className="auth-bp-foot">
          Poppins · Higiene Asistida · ITSOLUCLICK, Santo Domingo
        </div>
      </aside>

      {/* Panel derecho del formulario */}
      <main className="auth-formpane">
        <div className="auth-lcard">
          <h3>Iniciar sesión</h3>
          <div className="lsub">Accede con tu cuenta de empresa certificada.</div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ marginBottom: '14px' }}>
                <FormError message={error} />
              </div>
            )}

            <div className="auth-lf">
              <label htmlFor="login-email">Correo</label>
              <div className="auth-inpw">
                <span aria-hidden="true">✉️</span>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="empresa@correo.do"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="login-password">Contraseña</label>
              <div className="auth-inpw">
                <span aria-hidden="true">🔒</span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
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
            ¿Sin cuenta?{' '}
            <button
              type="button"
              className="auth-link"
              onClick={() => navigate('/empresa/registro')}
            >
              Solicita tu alianza con Poppins.
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginView;
