import React, { useCallback, useEffect, useRef, useState } from 'react';
import { esCancelado } from '@/repositories';
import { TIPOS_LOGO } from '@/repositories/companyRepository';
import type { CompanyProfile } from '@/types';
import { useUIStore } from '@/store/uiStore';
import { estadoEmpresa, useAuthStore } from '@/store/authStore';
import { ZonasEmpresa } from './ZonasEmpresa';
import { VerificacionEmpresa } from './VerificacionEmpresa';
import { FormularioPerfilEmpresa } from './FormularioPerfilEmpresa';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from './repositoriosEmpresa';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { formatDateShort } from '@/utils/format';

const ESTADO: Record<string, { texto: string; clase: string }> = {
  certificada: { texto: '✔ Empresa certificada en Poppins', clase: 'b-ok' },
  pendiente: { texto: 'Verificación pendiente', clase: 'b-warn' },
  suspendida: { texto: 'Cuenta suspendida', clase: 'b-bad' },
};

/**
 * W10 · Perfil de la empresa. Los datos legales (razón social, RNC, correo empresarial, dirección
 * fiscal, estado y comisión) son de solo lectura: el contrato solo permite editar nombre comercial,
 * descripción, teléfono, datos bancarios y el logo (X4). Con la empresa pendiente el backend solo deja leer el
 * perfil y gestionar la verificación (D-30): se muestra la sección "Verificación" y no se piden las zonas.
 *
 * Y4: la misma pantalla sirve al backoffice dentro de `ProveedorEmpresaAdmin` (datos legales editables, motivo, zonas
 * y documentos a nombre de la empresa). El formulario es `FormularioPerfilEmpresa` y solo envía lo que cambió.
 */
export const CompanyProfileView: React.FC = () => {
  const { addToast } = useUIStore();
  const { empresa: companyRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const sinPermiso = useSoloLecturaEmpresa();
  const pendienteEnPortal = useAuthStore((s) => estadoEmpresa(s.user) === 'pendiente');
  const archivoLogo = useRef<HTMLInputElement>(null);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  /** Cambia con cada perfil nuevo para que el formulario arranque de los datos guardados. */
  const [version, setVersion] = useState(0);

  const pendiente = enBackoffice ? profile?.status === 'pendiente' : pendienteEnPortal;
  // En el portal, la empresa pendiente solo lee; en el backoffice decide la capacidad.
  const soloLectura = sinPermiso || (!enBackoffice && pendiente);

  const mostrar = (perfil: CompanyProfile) => {
    setProfile(perfil);
    setVersion((v) => v + 1);
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await companyRepository.getProfile();
      setProfile(data);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el perfil de la empresa.'));
    } finally {
      setLoading(false);
    }
  }, [companyRepository]);

  useEffect(() => {
    void load();
  }, [load]);

  const alGuardar = (actualizado: CompanyProfile) => {
    mostrar(actualizado);
    addToast({
      title: 'Perfil actualizado',
      description: 'Los datos de la empresa se guardaron correctamente.',
      type: 'success',
    });
  };

  const subirLogo = async (archivo: File | undefined) => {
    if (!archivo) return;
    setSubiendoLogo(true);
    try {
      mostrar(await companyRepository.uploadLogo(archivo));
      addToast({ title: 'Logo actualizado', description: 'Los hogares ya ven el logo nuevo.', type: 'success' });
    } catch (err) {
      if (!esCancelado(err)) {
        addToast({ title: 'No se pudo subir el logo', description: getErrorMessage(err, 'Intenta con otra imagen.'), type: 'error' });
      }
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

        <FormularioPerfilEmpresa key={version} perfil={profile} soloLectura={soloLectura} onGuardado={alGuardar} />
        {pendiente && !enBackoffice ? (
          <div className="proto-muted" style={{ marginTop: 16 }}>
            Podrás editar estos datos, subir tu logo y gestionar tus zonas cuando Poppins certifique tu empresa.
          </div>
        ) : (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <ZonasEmpresa soloLectura={sinPermiso} />
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyProfileView;
