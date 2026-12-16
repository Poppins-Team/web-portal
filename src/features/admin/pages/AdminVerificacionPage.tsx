import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';
import { useAdminAuthStore } from '../store';
import { useUIStore } from '@/store/uiStore';

/**
 * A05 · Verificación en dos pasos (/admin/login/verificacion)
 * Pantalla para ingresar el código TOTP (6 dígitos) o configurar el primer factor.
 * Si no hay un inicio de sesión pendiente (`mfaStep === 'idle'`), vuelve a /admin/login.
 */
export const AdminVerificacionPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { mfaStep, enrollment, verifyTotpCode, cancelMfa } = useAdminAuthStore();
  const { addToast } = useUIStore();

  const [digitos, setDigitos] = useState<string[]>(['', '', '', '', '', '']);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([null, null, null, null, null, null]);
  // Al verificar bien, el store vuelve a `idle` antes de que esta página navegue al panel.
  const verificando = useRef(false);

  // Foco inicial en la primera casilla
  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const nuevos = [...digitos];
    nuevos[index] = value;
    setDigitos(nuevos);
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digitos[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
      const nuevos = [...digitos];
      nuevos[index - 1] = '';
      setDigitos(nuevos);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const texto = e.clipboardData.getData('text');
    const soloDigitos = texto.replace(/\D/g, '').slice(0, 6);
    if (!soloDigitos) return;

    const nuevos = [...digitos];
    let ultimaLlenada = 0;
    for (let i = 0; i < soloDigitos.length; i++) {
      const idx = Math.min(i, 5);
      nuevos[idx] = soloDigitos[i];
      ultimaLlenada = idx;
    }
    setDigitos(nuevos);
    inputsRef.current[ultimaLlenada]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const codigo = digitos.join('');
    if (!/^\d{6}$/.test(codigo)) {
      setError('Escribe los 6 dígitos del código.');
      return;
    }

    setLoading(true);
    verificando.current = true;
    const result = await verifyTotpCode(codigo);
    setLoading(false);

    if (!result.ok) {
      verificando.current = false;
      setError(result.error || 'Código TOTP inválido.');
      setDigitos(['', '', '', '', '', '']);
      inputsRef.current[0]?.focus();
      return;
    }

    addToast({
      title: 'Verificación 2FA completada',
      description: 'Sesión administrativa elevada a AAL2.',
      type: 'success',
    });

    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith('/admin/') ? from : '/admin/dashboard', { replace: true });
  };

  const handleCancelar = () => {
    void cancelMfa();
    setDigitos(['', '', '', '', '', '']);
  };

  if (mfaStep === 'idle' && !verificando.current) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <PaginaAcceso
      etiqueta="PANEL ADMINISTRADOR"
      titulo="Verificación en dos pasos"
      texto="El backoffice exige un código de tu app de autenticación en cada inicio de sesión."
    >
      <form className="lcard" noValidate onSubmit={handleSubmit}>
        <h3>Código de verificación</h3>
        <div className="lsub">Escribe el código de 6 dígitos que muestra tu app de autenticación.</div>

        {mfaStep === 'enroll' && enrollment && (
          <div className="sumbox" style={{ textAlign: 'center', marginBottom: 16 }}>
            {enrollment.qrCode && (
              <img
                src={enrollment.qrCode}
                alt="Código QR para configurar TOTP"
                width={160}
                height={160}
              />
            )}
            <div className="lsub" style={{ marginBottom: 0 }}>
              Clave manual: <b>{enrollment.secret}</b>
            </div>
          </div>
        )}

        <div className="otp" role="group" aria-label="Código de 6 dígitos">
          {digitos.map((_, i) => (
            <input
              key={i}
              ref={(el) => (inputsRef.current[i] = el)}
              inputMode="numeric"
              maxLength={1}
              aria-label={`Dígito ${i + 1}`}
              data-otp={i}
              value={digitos[i]}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
            />
          ))}
        </div>

        {error && <div className="lerr" role="alert">{error}</div>}

        <button className="lbtn" type="submit" disabled={loading}>
          Verificar código
        </button>

        <div className="lhint">
          Si es tu primera vez, antes verás un código QR para configurar la app.<br />
          <Link className="llink muted2" to="/admin/login" onClick={handleCancelar}>
            Cancelar
          </Link>
        </div>
      </form>
    </PaginaAcceso>
  );
};

export default AdminVerificacionPage;
