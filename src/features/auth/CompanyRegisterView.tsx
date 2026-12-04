import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { adminCompanyRepo } from '@/features/admin/services';
import { Building2, Mail, Phone, MapPin, FileText, ArrowRight, CheckCircle2 } from 'lucide-react';

/**
 * Registro de empresa (/empresa/registro).
 * Envía solicitud de alta y certificación en estado PENDIENTE.
 */
export const CompanyRegisterView: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [commercialName, setCommercialName] = useState('');
  const [rnc, setRnc] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverageZone, setCoverageZone] = useState('Distrito Nacional');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!commercialName.trim() || !rnc.trim() || !email.trim() || !phone.trim()) {
      setError('Completa todos los campos obligatorios para registrar tu empresa.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await adminCompanyRepo.registerApplication({
        name: commercialName,
        rnc,
        zone: coverageZone,
        email,
      });
      setCreatedId(created.id);
      addToast({
        title: 'Solicitud de registro enviada',
        description: `Tu empresa "${created.name}" fue registrada en estado PENDIENTE de certificación.`,
        type: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdId) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-elevated border border-[#EBDCDC] text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#eafaf0] text-[#1f7a44] flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#4F000B] mb-2">Solicitud recibida</h2>
        <p className="text-xs text-gray-600 mb-6 leading-relaxed">
          La empresa <strong>{commercialName}</strong> quedó registrada con el expediente{' '}
          <span className="font-mono font-bold text-[#720026]">{createdId}</span> en estado{' '}
          <strong>PENDIENTE</strong>. Una vez certificada por el equipo de Poppins, podrá operar en el marketplace.
        </p>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => navigate('/empresa/login')}
        >
          Ir al inicio de sesión
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-9 shadow-elevated border border-[#EBDCDC] text-center">
      <div className="flex flex-col items-center mb-6">
        <PoppinsLogo variant="color" size="lg" className="mb-2" />
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          Registro de empresa
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Completa los datos comerciales para solicitar tu certificación en Poppins
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        <FormError message={error || undefined} />

        <Input
          label="Nombre comercial"
          type="text"
          value={commercialName}
          onChange={(e) => setCommercialName(e.target.value)}
          placeholder="Ej. Limpieza Total RD"
          leftIcon={<Building2 className="w-4 h-4" />}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="RNC"
            type="text"
            value={rnc}
            onChange={(e) => setRnc(e.target.value)}
            placeholder="000-00000-0"
            leftIcon={<FileText className="w-4 h-4" />}
            required
          />
          <Input
            label="Teléfono"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="809-555-0199"
            leftIcon={<Phone className="w-4 h-4" />}
            required
          />
        </div>

        <Input
          label="Correo electrónico"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="contacto@miempresa.do"
          leftIcon={<Mail className="w-4 h-4" />}
          required
        />

        <div>
          <label className="block text-xs font-semibold text-[#4F000B] mb-1">
            Zona de cobertura principal
          </label>
          <select
            value={coverageZone}
            onChange={(e) => setCoverageZone(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#EBDCDC] text-xs bg-white text-[#2B1D1A]"
          >
            <option value="Distrito Nacional">Distrito Nacional</option>
            <option value="Santo Domingo">Gran Santo Domingo</option>
            <option value="Santo Domingo Este">Santo Domingo Este (SDE)</option>
            <option value="Santo Domingo Oeste">Santo Domingo Oeste (SDO)</option>
          </select>
        </div>

        <Input
          label="Dirección comercial"
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Av. Winston Churchill, Piantini"
          leftIcon={<MapPin className="w-4 h-4" />}
        />

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitting}
            icon={<ArrowRight className="w-4 h-4" />}
            className="w-full text-sm font-semibold py-3"
          >
            Enviar solicitud de registro
          </Button>
        </div>
      </form>

      <div className="mt-5 text-xs text-gray-500">
        ¿Ya tienes una cuenta registrada?{' '}
        <button
          type="button"
          onClick={() => navigate('/empresa/login')}
          className="font-semibold text-[#720026] hover:underline"
        >
          Iniciar sesión
        </button>
      </div>
    </div>
  );
};

export default CompanyRegisterView;
