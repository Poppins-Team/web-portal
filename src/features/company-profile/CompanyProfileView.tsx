import React, { useEffect, useState } from 'react';
import { companyRepository } from '@/repositories';
import { CompanyProfile } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export const CompanyProfileView: React.FC = () => {
  const { addToast } = useUIStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);

  // Form fields matching wireframe W10
  const [commercialName, setCommercialName] = useState('');
  const [rnc, setRnc] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverageZone, setCoverageZone] = useState('Santo Domingo');
  const [address, setAddress] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const data = await companyRepository.getProfile();
        setProfile(data);
        setCommercialName(data.commercialName);
        setRnc(data.rnc);
        setEmail(data.email);
        setPhone(data.phone);
        setCoverageZone(data.coverageZone);
        setAddress(data.address);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await companyRepository.updateProfile({
        commercialName,
        rnc,
        email,
        phone,
        coverageZone,
        address,
      });
      setProfile(updated);
      addToast({
        title: 'Perfil actualizado',
        description: 'Los datos comerciales se han guardado exitosamente en el almacenamiento local.',
        type: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return <LoadingSkeleton rows={5} />;
  }

  return (
    <div className="proto-pane" style={{ maxWidth: '860px', margin: '0 auto' }}>
      <div className="proto-card" style={{ padding: '24px 28px' }}>
        {/* Cabecera con datos de la empresa y sello de certificación */}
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
              HC
            </div>
            <div>
              <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--wine)' }}>
                {profile.commercialName}
              </div>
              <div className="proto-badge b-ok" style={{ marginTop: '4px' }}>
                ✔ Empresa certificada en Poppins Marketplace
              </div>
            </div>
          </div>

          <div className="proto-muted" style={{ fontSize: '11.5px', background: '#faf4f0', padding: '6px 12px', borderRadius: '8px' }}>
            ID Empresa: <b style={{ color: 'var(--ink)' }}>{profile.id}</b>
          </div>
        </div>

        {/* Formulario comercial Wireframe W10 */}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                Nombre comercial
              </label>
              <input
                type="text"
                value={commercialName}
                onChange={(e) => setCommercialName(e.target.value)}
                placeholder="Hogar Claro (demo)"
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                RNC (ficticio)
              </label>
              <input
                type="text"
                value={rnc}
                onChange={(e) => setRnc(e.target.value)}
                placeholder="000-00000-0"
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contacto@demo.test"
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                Zona de cobertura
              </label>
              <select
                value={coverageZone}
                onChange={(e) => setCoverageZone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                  background: '#fff',
                }}
              >
                <option value="Santo Domingo">Santo Domingo (Gran Santo Domingo)</option>
                <option value="Distrito Nacional">Distrito Nacional (Naco, Piantini, Bella Vista)</option>
                <option value="Santo Domingo Este">Santo Domingo Este (SDE)</option>
                <option value="Santo Domingo Oeste">Santo Domingo Oeste (SDO)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                Teléfono de contacto
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="809-555-0199"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                Dirección física
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Av. Winston Churchill, Piantini"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--ink)',
                }}
              />
            </div>
          </div>

          <div
            style={{
              paddingTop: '16px',
              borderTop: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <button
              type="submit"
              className="tbtn pri"
              disabled={saving}
              style={{ padding: '10px 24px', fontSize: '13px' }}
            >
              {saving ? 'Guardando…' : 'Guardar cambios locales'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompanyProfileView;
