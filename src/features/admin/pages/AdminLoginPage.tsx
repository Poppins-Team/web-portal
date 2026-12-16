import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';
import { BotonOjo, CampoAcceso } from '@/features/auth/componentes/CampoAcceso';
import { useContrasenaVisible } from '@/features/auth/componentes/useContrasenaVisible';
import { useAdminAuthStore } from '../store';
import { useUIStore } from '@/store/uiStore';

/**
 * A01 · Acceso administrativo (/admin/login)
 * Autenticación real con Supabase Auth + segundo factor TOTP obligatorio (aal2).
 */
export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithPassword } = useAdminAuthStore();
  const { addToast } = useUIStore();

  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { visible, alternar } = useContrasenaVisible();

  const redirectAfterLogin = () => {
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith('/admin/') ? from : '/admin/dashboard', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const email = correo.trim();
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email) || !clave) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }

    setLoading(true);
    const result = await loginWithPassword(email, clave);
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'No se pudo iniciar sesión.');
      return;
    }

    if (result.requiresMfa) {
      navigate('/admin/login/verificacion', { state: location.state });
      return;
    }

    addToast({
      title: 'Sesión administrativa iniciada',
      description: 'Acceso concedido al backoffice de Poppins.',
      type: 'success',
    });
    redirectAfterLogin();
  };

  return (
    <PaginaAcceso
      etiqueta="PANEL ADMINISTRADOR"
      titulo="Supervisa y protege la plataforma Poppins"
      texto="Certificaciones, verificaciones, pagos y soporte en un panel central."
    >
      <form className="lcard" noValidate onSubmit={handleSubmit}>
        <h3>Acceso administrativo</h3>
        <div className="lsub">Acceso restringido al equipo de operaciones.</div>

        <CampoAcceso id="correo" etiqueta="Correo" icono={Mail}>
          <input
            id="correo"
            type="email"
            name="correo"
            placeholder="admin@poppins.do"
            autoComplete="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </CampoAcceso>

        <CampoAcceso id="clave" etiqueta="Contraseña" icono={Lock}>
          <input
            id="clave"
            type={visible ? 'text' : 'password'}
            name="clave"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          <BotonOjo visible={visible} onAlternar={alternar} />
        </CampoAcceso>

        <div style={{ textAlign: 'right', margin: '-6px 0 14px' }}>
          <Link className="llink" to="/cuenta/recuperar" state={{ from: '/admin/login' }}>
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {error && <div className="lerr" role="alert">{error}</div>}

        <button className="lbtn" type="submit" disabled={loading}>
          Entrar
        </button>

        <div className="lhint">
          Acceso restringido. Contacta a tu supervisor si no tienes cuenta.<br />
          <Link className="llink muted2" to="/empresa/login">
            Ir al acceso de empresas
          </Link>
        </div>
      </form>
    </PaginaAcceso>
  );
};

export default AdminLoginPage;