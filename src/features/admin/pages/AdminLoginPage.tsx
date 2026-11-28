import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { useAdminAuthStore } from '../store';
import { AdminRole } from '../types';
import { ADMIN_DEMO_PROFILES } from '../mocks';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '../permissions';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';

/**
 * A01 · Acceso administrativo (/admin/login)
 * Permite elegir un perfil de demostración (Soporte, Supervisor, Superadmin) sin proveedores reales.
 */
export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginAsRole } = useAdminAuthStore();
  const { addToast } = useUIStore();

  const [role, setRole] = useState<AdminRole>('SUPERVISOR');
  const [email, setEmail] = useState('supervisor@demo.test');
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
      setError('Ingresa un correo de demostración.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const logged = loginAsRole(role, email);
      setLoading(false);
      addToast({
        title: `Sesión iniciada como ${ROLE_LABELS[logged.role]}`,
        description: 'Entorno de demostración administrativo sin backend.',
        type: 'success',
      });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/admin/') ? from : '/admin/dashboard');
    }, 250);
  };

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-elevated border border-[#EBDCDC] text-center">
      <div className="flex flex-col items-center mb-6">
        <PoppinsLogo variant="color" size="lg" className="mb-3" />
        <span className="proto-badge b-tang mb-2">Backoffice · Entorno Demo</span>
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          Acceso de administración
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Selecciona un perfil de demostración para activar sus permisos
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <FormError message={error || undefined} />

        <div>
          <label
            htmlFor="admin-role-select"
            className="block text-xs font-semibold text-[#4F000B] mb-1.5"
          >
            Rol de demostración
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['SOPORTE', 'SUPERVISOR', 'SUPERADMIN'] as AdminRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRoleChange(r)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                  role === r
                    ? 'bg-[#720026] text-white border-[#720026] shadow-sm'
                    : 'bg-white text-[#4F000B] border-[#EBDCDC] hover:bg-[#fdf6f2]'
                }`}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 mt-2">{ROLE_DESCRIPTIONS[role]}</p>
        </div>

        <Input
          label="Correo de demostración"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="supervisor@demo.test"
          leftIcon={<Mail className="w-4 h-4" />}
          required
        />

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            icon={<ArrowRight className="w-4 h-4" />}
            className="w-full text-sm font-semibold py-3"
          >
            Entrar al panel
          </Button>
        </div>
      </form>

      <div className="mt-6 p-3.5 bg-[#F7F2F2] rounded-2xl border border-[#EBDCDC] text-left text-xs space-y-1">
        <div className="font-semibold text-[#4F000B] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#CE4257]" />
          <span>Simulación sin credenciales reales</span>
        </div>
        <p className="text-[11px] text-gray-600">
          No se almacenan contraseñas ni tokens. Las rutas no autorizadas muestran estado
          <strong> Sin permiso</strong> y se bloquean en los servicios locales.
        </p>
        <button
          type="button"
          onClick={() => navigate('/empresa/login')}
          className="pt-1 text-[11px] font-semibold text-[#720026] hover:underline"
        >
          ← Ir al acceso del portal empresarial
        </button>
      </div>
    </div>
  );
};

export default AdminLoginPage;
