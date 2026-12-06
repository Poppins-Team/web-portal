import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PoppinsLogo } from '@/assets/PoppinsLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { companyRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  ArrowRight,
  CheckCircle2,
  User,
  Lock,
  Upload,
  Plus,
  X,
} from 'lucide-react';

/**
 * Registro de empresa (/empresa/registro).
 * Envía solicitud hacia POST /api/v1/registro/empresa (multipart/form-data).
 * La empresa queda en estado `pendiente` hasta certificación administrativa.
 */
export const CompanyRegisterView: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  // Datos de la empresa
  const [legalName, setLegalName] = useState('');
  const [commercialName, setCommercialName] = useState('');
  const [rnc, setRnc] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [zonas, setZonas] = useState<{ zona: string; provincia: string }[]>([{ zona: '', provincia: 'Distrito Nacional' }]);

  // Datos del responsable principal
  const [respNombres, setRespNombres] = useState('');
  const [respApellidos, setRespApellidos] = useState('');
  const [respCorreo, setRespCorreo] = useState('');
  const [respTelefono, setRespTelefono] = useState('');
  const [respPassword, setRespPassword] = useState('');

  // Documentos requeridos por OpenAPI
  const [docRnc, setDocRnc] = useState<File | null>(null);
  const [docPoliza, setDocPoliza] = useState<File | null>(null);
  const [docRepLegal, setDocRepLegal] = useState<File | null>(null);
  const [acceptPolicy, setAcceptPolicy] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !legalName.trim() ||
      !commercialName.trim() ||
      !rnc.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !respNombres.trim() ||
      !respApellidos.trim() ||
      !respCorreo.trim() ||
      !respPassword
    ) {
      setError('Completa todos los campos obligatorios de la empresa y del responsable.');
      return;
    }

    if (respPassword.length < 8) {
      setError('La contraseña del responsable debe tener al menos 8 caracteres.');
      return;
    }

    const zonasValidas = zonas.map((z) => ({ zona: z.zona.trim(), provincia: z.provincia.trim() })).filter((z) => z.zona && z.provincia);
    if (zonasValidas.length === 0) {
      setError('Agrega al menos una zona de cobertura.');
      return;
    }

    if (!acceptPolicy) {
      setError('Debes aceptar las políticas de Poppins para enviar la solicitud.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await companyRepository.registerCompany({
        empresa: {
          razonSocial: legalName.trim(),
          nombreComercial: commercialName.trim(),
          rnc: rnc.replace(/\D/g, ''),
          correoEmpresarial: email.trim(),
          telefono: phone.trim(),
          direccionFiscal: address.trim(),
          descripcion: description.trim() || undefined,
        },
        zonas: zonasValidas,
        responsable: {
          nombres: respNombres.trim(),
          apellidos: respApellidos.trim(),
          correo: respCorreo.trim(),
          telefono: respTelefono.trim() || undefined,
          contrasena: respPassword,
        },
        versionPolitica: VERSION_POLITICA,
        documentos: {
          rnc: docRnc,
          poliza: docPoliza,
          representanteLegal: docRepLegal,
        },
      });
      setCreatedId(created.id);
      addToast({
        title: 'Solicitud de registro enviada',
        description: `Tu empresa "${commercialName}" quedó registrada en estado pendiente de certificación.`,
        type: 'success',
      });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar el registro.'));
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
          <strong>pendiente</strong>. Un administrador validará tu documentación antes de certificar
          tu empresa en el marketplace.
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
    <div className="bg-white rounded-3xl p-6 sm:p-9 shadow-elevated border border-[#EBDCDC] text-center">
      <div className="flex flex-col items-center mb-5">
        <PoppinsLogo variant="color" size="lg" className="mb-2" />
        <h2 className="text-xl font-bold text-[#4F000B] tracking-tight">
          Registro de empresa aliada
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Registra los datos de tu empresa y del responsable principal. Quedará en estado{' '}
          <strong>pendiente</strong> hasta su certificación.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <FormError message={error || undefined} />

        <div className="text-xs font-bold uppercase tracking-wider text-[#720026] pt-1">
          1. Datos de la empresa
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Razón social"
            type="text"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="Nombre legal registrado, S.R.L."
            leftIcon={<Building2 className="w-4 h-4" />}
            required
          />
          <Input
            label="Nombre comercial"
            type="text"
            value={commercialName}
            onChange={(e) => setCommercialName(e.target.value)}
            placeholder="Nombre con el que te conocen tus clientes"
            leftIcon={<Building2 className="w-4 h-4" />}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="RNC (9 u 11 dígitos sin guiones)"
            type="text"
            value={rnc}
            onChange={(e) => setRnc(e.target.value.replace(/\D/g, '').slice(0, 11))}
            placeholder="9 u 11 dígitos"
            leftIcon={<FileText className="w-4 h-4" />}
            required
          />
          <Input
            label="Teléfono empresarial"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="809-555-0199"
            leftIcon={<Phone className="w-4 h-4" />}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Correo empresarial"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contacto@tuempresa.do"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />
          <Input
            label="Dirección fiscal"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Av. Winston Churchill 12, Piantini"
            leftIcon={<MapPin className="w-4 h-4" />}
            required
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#4F000B]">Zonas de cobertura</label>
          {zonas.map((z, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <input
                type="text"
                value={z.zona}
                onChange={(e) => setZonas((prev) => prev.map((p, j) => (j === i ? { ...p, zona: e.target.value } : p)))}
                placeholder="Sector o zona (ej. Naco)"
                aria-label={`Zona ${i + 1}`}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EBDCDC] text-xs bg-white text-[#2B1D1A]"
              />
              <select
                value={z.provincia}
                onChange={(e) => setZonas((prev) => prev.map((p, j) => (j === i ? { ...p, provincia: e.target.value } : p)))}
                aria-label={`Provincia de la zona ${i + 1}`}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EBDCDC] text-xs bg-white text-[#2B1D1A]"
              >
                <option value="Distrito Nacional">Distrito Nacional</option>
                <option value="Santo Domingo">Santo Domingo</option>
              </select>
              <button
                type="button"
                onClick={() => setZonas((prev) => prev.filter((_, j) => j !== i))}
                disabled={zonas.length === 1}
                aria-label={`Quitar zona ${i + 1}`}
                className="p-2 rounded-lg text-[#720026] disabled:opacity-30"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setZonas((prev) => [...prev, { zona: '', provincia: 'Distrito Nacional' }])}
            className="text-xs font-semibold text-[#720026] flex items-center gap-1 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar otra zona
          </button>
        </div>

        <Input
          label="Descripción breve (opcional)"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Especialistas en limpieza residencial en Santo Domingo"
        />

        <div className="text-xs font-bold uppercase tracking-wider text-[#720026] pt-2 border-t border-[#F0E2E2]">
          2. Responsable principal
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Nombres"
            type="text"
            value={respNombres}
            onChange={(e) => setRespNombres(e.target.value)}
            placeholder="Laura"
            leftIcon={<User className="w-4 h-4" />}
            required
          />
          <Input
            label="Apellidos"
            type="text"
            value={respApellidos}
            onChange={(e) => setRespApellidos(e.target.value)}
            placeholder="Martínez"
            leftIcon={<User className="w-4 h-4" />}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Correo del responsable"
            type="email"
            value={respCorreo}
            onChange={(e) => setRespCorreo(e.target.value)}
            placeholder="responsable@tuempresa.do"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />
          <Input
            label="Teléfono del responsable (opcional)"
            type="text"
            value={respTelefono}
            onChange={(e) => setRespTelefono(e.target.value)}
            placeholder="809-555-0134"
            leftIcon={<Phone className="w-4 h-4" />}
          />
        </div>

        <Input
          label="Contraseña de acceso"
          type="password"
          value={respPassword}
          onChange={(e) => setRespPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
          leftIcon={<Lock className="w-4 h-4" />}
          autoComplete="new-password"
          required
        />

        <div className="text-xs font-bold uppercase tracking-wider text-[#720026] pt-2 border-t border-[#F0E2E2]">
          3. Documentación de certificación (PDF o imagen)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="p-2.5 rounded-xl border border-[#EBDCDC] bg-[#faf4f0] cursor-pointer block">
            <span className="font-semibold text-[#4F000B] flex items-center gap-1 mb-1">
              <Upload className="w-3.5 h-3.5" /> Certificado RNC
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setDocRnc(e.target.files?.[0] ?? null)}
              className="w-full text-[11px]"
            />
          </label>

          <label className="p-2.5 rounded-xl border border-[#EBDCDC] bg-[#faf4f0] cursor-pointer block">
            <span className="font-semibold text-[#4F000B] flex items-center gap-1 mb-1">
              <Upload className="w-3.5 h-3.5" /> Póliza
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setDocPoliza(e.target.files?.[0] ?? null)}
              className="w-full text-[11px]"
            />
          </label>

          <label className="p-2.5 rounded-xl border border-[#EBDCDC] bg-[#faf4f0] cursor-pointer block">
            <span className="font-semibold text-[#4F000B] flex items-center gap-1 mb-1">
              <Upload className="w-3.5 h-3.5" /> Rep. legal
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setDocRepLegal(e.target.files?.[0] ?? null)}
              className="w-full text-[11px]"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={acceptPolicy}
            onChange={(e) => setAcceptPolicy(e.target.checked)}
          />
          Acepto los términos y política de privacidad de Poppins (versión {VERSION_POLITICA}).
        </label>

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
