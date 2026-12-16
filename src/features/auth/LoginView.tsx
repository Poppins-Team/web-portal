import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { Mail, Lock } from 'lucide-react';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';
import { BotonOjo, CampoAcceso } from '@/features/auth/componentes/CampoAcceso';
import { useContrasenaVisible } from '@/features/auth/componentes/useContrasenaVisible';

export const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const { addToast } = useUIStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { visible, alternar } = useContrasenaVisible();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(cleanEmail) || !password) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }

    setLoading(true);
    const result = await login(cleanEmail, password);
    setLoading(false);

    if (result.ok) {
      addToast({
        title: 'Sesión iniciada',
        description: 'Bienvenido al portal empresarial de Poppins.',
        type: 'success',
      });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/empresa/') ? from : '/empresa/dashboard', { replace: true });
    } else {
      setError(result.error || 'No se pudo iniciar sesión.');
    }
  };

  return (
    <PaginaAcceso
      etiqueta="PANEL EMPRESA"
      titulo="Gestiona tu operación de limpieza en un solo lugar"
      texto="Reservas confirmadas, agenda, personal y pagos, todo conectado a Poppins."
    >
      <form className="lcard" noValidate onSubmit={handleSubmit}>
        <h3>Iniciar sesión</h3>
        <div className="lsub">Accede con tu cuenta de empresa certificada.</div>

        <CampoAcceso id="login-email" etiqueta="Correo" icono={Mail}>
          <input
            id="login-email"
            type="email"
            name="correo"
            placeholder="empresa@correo.do"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </CampoAcceso>

        <CampoAcceso id="login-password" etiqueta="Contraseña" icono={Lock}>
          <input
            id="login-password"
            type={visible ? 'text' : 'password'}
            name="clave"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <BotonOjo visible={visible} onAlternar={alternar} />
        </CampoAcceso>

        <div style={{ textAlign: 'right', margin: '-6px 0 14px' }}>
          <Link
            className="llink"
            to="/cuenta/recuperar"
            state={{ from: '/empresa/login' }}
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {error && <div className="lerr" role="alert">{error}</div>}

        <button className="lbtn" type="submit" disabled={loading}>
          Entrar
        </button>

        <div className="lhint">
          ¿Sin cuenta?{' '}
          <Link className="llink" to="/empresa/registro">
            Solicita tu alianza con Poppins.
          </Link>
          <br />
          <Link className="llink muted2" to="/admin/login">
            Acceso administrativo
          </Link>
        </div>
      </form>
    </PaginaAcceso>
  );
};

export default LoginView;