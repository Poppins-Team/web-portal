import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { isMockMode } from '@/lib/env';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();
  const { addToast } = useUIStore();

  const [email, setEmail] = useState(isMockMode() ? 'empresa@demo.test' : '');
  const [password, setPassword] = useState(isMockMode() ? 'demo123' : '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Por favor ingresa tu correo electrónico y contraseña.');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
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
    <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-elevated border border-[#EBDCDC] text-center">
      <div className="flex flex-col items-center mb-8">
        <PoppinsLogo variant="color" size="lg" className="mb-3" />
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          Portal para empresas
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Accede con tu cuenta de responsable de empresa
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <FormError message={error || undefined} />

        <Input
          label="Correo electrónico"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="empresa@correo.do"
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
            state={{ from: '/empresa/login' }}
            className="text-xs font-semibold text-poppins-brandred hover:underline py-1"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            icon={<ArrowRight className="w-4 h-4" />}
            className="w-full text-sm font-semibold py-3"
          >
            Entrar
          </Button>
        </div>
      </form>

      <div className="mt-6 pt-5 border-t border-[#F0E2E2] text-xs text-gray-600 space-y-2">
        <div>
          ¿Sin cuenta?{' '}
          <button
            type="button"
            onClick={() => navigate('/empresa/registro')}
            className="font-semibold text-[#720026] hover:underline"
          >
            Solicita tu alianza con Poppins
          </button>
        </div>
        <div>
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="text-[11px] font-semibold text-gray-500 hover:text-[#720026] hover:underline"
          >
            Acceso administrativo →
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginView;
