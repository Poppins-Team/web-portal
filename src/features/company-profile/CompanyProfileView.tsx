import React, { useCallback, useEffect, useRef, useState } from 'react';
import { companyRepository } from '@/repositories';
import { TIPOS_LOGO } from '@/repositories/companyRepository';
import type { CompanyProfile } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { estadoEmpresa, useAuthStore, useSoloLectura } from '@/store/authStore';
import { ZonasEmpresa } from './ZonasEmpresa';
import { VerificacionEmpresa } from './VerificacionEmpresa';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { formatDateShort } from '@/utils/format';

const ESTADO: Record<string, { texto: string; clase: string }> = {
  certificada: { texto: '✔ Empresa certificada en Poppins', clase: 'b-ok' },
  pendiente: { texto: 'Verificación pendiente', clase: 'b-warn' },
  suspendida: { texto: 'Cuenta suspendida', clase: 'b-bad' },
};

const etiqueta: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: 600,
  color: 'var(--sub)',
  display: 'block',
  marginBottom: '6px',
};
const campo: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: '13px',
  color: 'var(--ink)',
};
const campoFijo: React.CSSProperties = { ...campo, background: '#faf4f0' };

/**
 * W10 · Perfil de la empresa. Los datos legales (razón social, RNC, correo empresarial, dirección
 * fiscal, estado y comisión) son de solo lectura: el contrato solo permite editar nombre comercial,
 * descripción, teléfono, datos bancarios y el logo (X4). Con la empresa pendiente el backend solo deja leer el
 * perfil y gestionar la verificación (D-30): se muestra la sección "Verificación" y no se piden las zonas.
 */
/** Misma regla del contrato para la cuenta nueva: de 4 a 34 caracteres, dígitos y guiones. */
const CUENTA_VALIDA = /^[0-9-]{4,34}$/;

export const CompanyProfileView: React.FC = () => {
  const { addToast } = useUIStore();
  const suspendida = useSoloLectura();
  const pendiente = useAuthStore((s) => estadoEmpresa(s.user) === 'pendiente');
  const soloLectura = suspendida || pendiente;
  const archivoLogo = useRef<HTMLInputElement>(null);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);

  const [commercialName, setCommercialName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [bank, setBank] = useState('');
  // La API solo devuelve la cuenta enmascarada. Solo se envía una cuenta cuando la persona escribe una nueva.
  const [changingAccount, setChangingAccount] = useState(false);
  const [newAccountNumber, setNewAccountNumber] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await companyRepository.getProfile();
      setProfile(data);
      setCommercialName(data.commercialName);
      setDescription(data.description ?? '');
      setPhone(data.phone);
      setBank(data.bank ?? '');
      setChangingAccount(false);
      setNewAccountNumber('');
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el perfil de la empresa.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nuevaCuenta = changingAccount ? newAccountNumber.trim() : '';
    if (nuevaCuenta && !CUENTA_VALIDA.test(nuevaCuenta)) {
      addToast({
        title: 'Cuenta no válida',
        description: 'Usa de 4 a 34 caracteres: solo dígitos y guiones.',
        type: 'error',
      });
      return;
    }
    setSaving(true);
    try {
      const updated = await companyRepository.updateProfile({
        commercialName: commercialName.trim(),
        description: description.trim() || null,
        phone: phone.trim(),
        bank: bank.trim() || null,
        // Sin cuenta nueva no se envía el campo: la API conserva la que ya tiene.
        ...(nuevaCuenta ? { accountNumber: nuevaCuenta } : {}),
      });
      setProfile(updated);
      setChangingAccount(false);
      setNewAccountNumber('');
      addToast({
        title: 'Perfil actualizado',
        description: 'Los datos de la empresa se guardaron correctamente.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'No se pudo guardar el perfil',
        description: getErrorMessage(err, 'Revisa los datos e inténtalo de nuevo.'),
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const subirLogo = async (archivo: File | undefined) => {
    if (!archivo) return;
    setSubiendoLogo(true);
    try {
      setProfile(await companyRepository.uploadLogo(archivo));
      addToast({ title: 'Logo actualizado', description: 'Los hogares ya ven el logo nuevo.', type: 'success' });
    } catch (err) {
      addToast({ title: 'No se pudo subir el logo', description: getErrorMessage(err, 'Intenta con otra imagen.'), type: 'error' });
    } finally {
      setSubiendoLogo(false);
      if (archivoLogo.current) archivoLogo.current.value = '';
    }
  };

  if (loading && !profile) return <LoadingSkeleton rows={5} />;
  if (error || !profile) return <ErrorState message={error ?? 'No fue posible cargar el perfil.'} onRetry={load} />;

  const estado = ESTADO[profile.status] ?? { texto: profile.status, clase: 'b-warn' };
  const iniciales = profile.commercialName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="proto-pane" style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {pendiente && <VerificacionEmpresa />}
      <div className="proto-card" style={{ padding: '24px 28px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            paddingBottom: '18px',
            borderBottom: '1px solid var(--line)',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {profile.logoUrl ? (
              <img
                src={profile.logoUrl}
                alt={`Logo de ${profile.commercialName}`}
                style={{ width: 52, height: 52, borderRadius: 14, objectFit: 'cover', border: '1px solid var(--line)' }}
              />
            ) : (
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, var(--wine), var(--red))',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: '18px',
              }}
            >
              {iniciales}
            </div>
            )}
            <div>
              <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--wine)' }}>{profile.commercialName}</div>
              <div className={`proto-badge ${estado.clase}`} style={{ marginTop: '4px' }}>
                {estado.texto}
              </div>
              {profile.certifiedAt && (
                <div className="proto-muted" style={{ marginTop: 4 }}>
                  Certificada el {formatDateShort(profile.certifiedAt.slice(0, 10))}
                </div>
              )}
              {!soloLectura && (
                <>
                  <input
                    ref={archivoLogo}
                    type="file"
                    accept={TIPOS_LOGO.join(',')}
                    aria-label="Archivo del logo"
                    style={{ display: 'none' }}
                    onChange={(e) => void subirLogo(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    className="tbtn"
                    style={{ marginTop: 6 }}
                    disabled={subiendoLogo}
                    onClick={() => archivoLogo.current?.click()}
                  >
                    {subiendoLogo ? 'Subiendo…' : profile.logoUrl ? 'Cambiar logo' : 'Subir logo'}
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="proto-muted" style={{ fontSize: '11.5px', background: '#faf4f0', padding: '6px 12px', borderRadius: '8px' }}>
            {profile.totalReviews > 0 ? `${profile.rating.toFixed(1)} ★ · ${profile.totalReviews} reseñas` : 'Sin reseñas todavía'}
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="proto-muted" style={{ fontWeight: 600 }}>Datos legales (no editables)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={etiqueta}>Razón social</label>
              <input type="text" value={profile.legalName} readOnly style={campoFijo} />
            </div>
            <div>
              <label style={etiqueta}>RNC</label>
              <input type="text" value={profile.rnc} readOnly style={campoFijo} />
            </div>
            <div>
              <label style={etiqueta}>Correo empresarial</label>
              <input type="text" value={profile.email} readOnly style={campoFijo} />
            </div>
            <div>
              <label style={etiqueta}>Dirección fiscal</label>
              <input type="text" value={profile.address} readOnly style={campoFijo} />
            </div>
            <div>
              <label style={etiqueta}>Comisión de Poppins</label>
              <input
                type="text"
                value={profile.commissionRate === null ? 'Tasa general de la plataforma' : `${profile.commissionRate}%`}
                readOnly
                style={campoFijo}
              />
            </div>
          </div>

          <div className="proto-muted" style={{ fontWeight: 600, marginTop: 8 }}>Datos comerciales</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={etiqueta}>Nombre comercial</label>
              <input
                type="text"
                value={commercialName}
                onChange={(e) => setCommercialName(e.target.value)}
                required
                disabled={soloLectura}
                style={campo}
              />
            </div>
            <div>
              <label style={etiqueta}>Teléfono de contacto</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} required disabled={soloLectura} style={campo} />
            </div>
          </div>
          <div>
            <label style={etiqueta}>Descripción</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={soloLectura}
              style={campo}
            />
          </div>

          <div className="proto-muted" style={{ fontWeight: 600, marginTop: 8 }}>Cuenta para liquidaciones</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={etiqueta}>Banco</label>
              <input type="text" value={bank} onChange={(e) => setBank(e.target.value)} disabled={soloLectura} style={campo} />
            </div>
            <div>
              <label htmlFor="cuenta-bancaria" style={etiqueta}>
                Número de cuenta
              </label>
              {changingAccount ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="cuenta-bancaria"
                    type="text"
                    inputMode="numeric"
                    placeholder="Escribe la cuenta nueva"
                    value={newAccountNumber}
                    onChange={(e) => setNewAccountNumber(e.target.value)}
                    disabled={soloLectura}
                    style={campo}
                  />
                  <button
                    type="button"
                    className="tbtn"
                    onClick={() => {
                      setChangingAccount(false);
                      setNewAccountNumber('');
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span id="cuenta-bancaria" style={{ fontFamily: 'monospace', fontSize: 14 }}>
                    {profile.maskedAccountNumber ?? 'Sin cuenta registrada'}
                  </span>
                  {!soloLectura && (
                    <button type="button" className="tbtn" onClick={() => setChangingAccount(true)}>
                      Cambiar cuenta
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {!soloLectura && (
            <div style={{ paddingTop: '16px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="tbtn pri" disabled={saving} style={{ padding: '10px 24px', fontSize: '13px' }}>
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          )}
        </form>
        {pendiente ? (
          <div className="proto-muted" style={{ marginTop: 16 }}>
            Podrás editar estos datos, subir tu logo y gestionar tus zonas cuando Poppins certifique tu empresa.
          </div>
        ) : (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <ZonasEmpresa soloLectura={suspendida} />
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyProfileView;
