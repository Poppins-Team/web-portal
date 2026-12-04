import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { useAdminAuthStore } from '../store';
import { isMockMode } from '@/lib/env';
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';

/**
 * A01 · Acceso administrativo (/admin/login)
 * Autenticación real con Supabase Auth + segundo factor TOTP obligatorio (aal2).
 */
export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { mfaStep, enrollment, loginWithPassword, verifyTotpCode, cancelMfa } = useAdminAuthStore();
  const { addToast } = useUIStore();

  const [email, setEmail] = useState(isMockMode() ? 'admin@poppins.do' : '');
  const [password, setPassword] = useState(isMockMode() ? 'demo123' : '');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const redirectAfterLogin = () => {
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith('/admin/') ? from : '/admin/dashboard', { replace: true });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setLoading(true);
    const result = await loginWithPassword(email, password);
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'No se pudo iniciar sesión.');
      return;
    }

    if (!result.requiresMfa) {
      addToast({
        title: 'Sesión administrativa iniciada',
        description: 'Acceso concedido al backoffice de Poppins.',
        type: 'success',
      });
      redirectAfterLogin();
    }
  };

  const handleTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await verifyTotpCode(totpCode);
    setLoading(false);

    if (!result.ok) {
      setError(result.error || 'Código TOTP inválido.');
      return;
    }

    addToast({
      title: 'Verificación 2FA completada',
      description: 'Sesión administrativa elevada a AAL2.',
      type: 'success',
    });
    redirectAfterLogin();
  };

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-elevated border border-[#EBDCDC] text-center">
      <div className="flex flex-col items-center mb-6">
        <PoppinsLogo variant="color" size="lg" className="mb-3" />
        <span className="proto-badge b-wine mb-2">Backoffice Administrativo</span>
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          {mfaStep === 'idle'
            ? 'Acceso administrativo'
            : mfaStep === 'enroll'
              ? 'Configura tu segundo factor (TOTP)'
              : 'Verificación en dos pasos'}
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          {mfaStep === 'idle'
            ? 'Acceso restringido con autenticación en dos pasos (AAL2)'
            : mfaStep === 'enroll'
              ? 'Escanea el código QR con tu app autenticadora e ingresa el código de 6 dígitos'
              : 'Ingresa el código de 6 dígitos generado por tu app autenticadora'}
        </p>
      </div>

      {mfaStep === 'idle' ? (
        <form onSubmit={handlePasswordSubmit} className="space-y-4 text-left">
          <FormError message={error || undefined} />

          <Input
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@poppins.do"
            leftIcon={<Mail className="w-4 h-4" />}
            autoComplete="email"
            required
          />

          <Input
            label="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            autoComplete="current-password"
            required
          />

          <div className="flex justify-end">
            <Link
              to="/cuenta/recuperar"
              state={{ from: '/admin/login' }}
              className="text-xs font-semibold text-poppins-brandred hover:underline py-1"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={loading}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full text-sm font-semibold py-3"
            >
              Continuar
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleTotpSubmit} className="space-y-4 text-left">
          <FormError message={error || undefined} />

          {mfaStep === 'enroll' && enrollment && (
            <div className="p-4 rounded-2xl bg-[#F7F2F2] border border-[#EBDCDC] text-center space-y-2">
              {enrollment.qrCode && (
                <img
                  src={enrollment.qrCode}
                  alt="Código QR para configurar TOTP"
                  className="w-40 h-40 mx-auto rounded-lg bg-white p-2 border border-[#EBDCDC]"
                />
              )}
              <div className="text-[11px] text-gray-600">
                Clave manual:{' '}
                <code className="font-mono font-semibold text-[#4F000B] break-all">
                  {enrollment.secret}
                </code>
              </div>
            </div>
          )}

          <Input
            label="Código TOTP (6 dígitos)"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            leftIcon={<KeyRound className="w-4 h-4" />}
            autoComplete="one-time-code"
            required
          />

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={async () => {
                setTotpCode('');
                setError(null);
                await cancelMfa();
              }}
              className="text-sm font-semibold py-3"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={loading}
              icon={<ShieldCheck className="w-4 h-4" />}
              className="flex-1 text-sm font-semibold py-3"
            >
              Verificar código
            </Button>
          </div>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#F0E2E2] text-xs text-gray-500">
        <button
          type="button"
          onClick={() => navigate('/empresa/login')}
          className="font-semibold text-[#720026] hover:underline"
        >
          ← Ir al acceso del portal empresarial
        </button>
      </div>
    </div>
  );
};

export default AdminLoginPage;
