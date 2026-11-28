import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { addToast } = useUIStore();

  const [email, setEmail] = useState('empresa@demo.test');
  const [password, setPassword] = useState('••••••••');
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
          description: 'Bienvenido al panel empresarial de Hogar Claro.',
          type: 'success',
        });
        navigate('/empresa/dashboard');
      } else {
        setError('Credenciales no válidas para el acceso demo.');
      }
    }, 400);
  };

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-elevated border border-[#EBDCDC] text-center">
      {/* Brand Logo & Header */}
      <div className="flex flex-col items-center mb-8">
        <PoppinsLogo variant="color" size="lg" className="mb-3" />
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          Portal para empresas
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Gestión de reservas, agenda y personal verificado
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <FormError message={error || undefined} />

        <Input
          label="Correo electrónico"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="empresa@demo.test"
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

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            icon={<ArrowRight className="w-4 h-4" />}
            className="w-full text-sm font-semibold py-3"
          >
            Iniciar sesión demo
          </Button>
        </div>
      </form>

      {/* Demo Credentials Box */}
      <div className="mt-8 p-3.5 bg-[#F7F2F2] rounded-2xl border border-[#EBDCDC] text-left text-xs">
        <div className="font-semibold text-[#4F000B] flex items-center gap-1.5 mb-1">
          <span>Acceso rápido de demostración:</span>
        </div>
        <p className="text-[11px] text-gray-600 font-mono">
          Correo: <strong>empresa@demo.test</strong>
        </p>
        <p className="text-[11px] text-gray-600 font-mono">
          Contraseña: <strong>demo123</strong>
        </p>
        <button
          type="button"
          onClick={() => navigate('/empresa/registro')}
          className="mt-2 block text-[11px] font-semibold text-[#720026] hover:underline"
        >
          ¿Nueva empresa? Solicitar registro →
        </button>
        <button
          type="button"
          onClick={() => navigate('/admin/login')}
          className="mt-1 block text-[11px] font-semibold text-[#720026] hover:underline"
        >
          Entrar al backoffice administrativo (demo A01) →
        </button>
      </div>
    </div>
  );
};
