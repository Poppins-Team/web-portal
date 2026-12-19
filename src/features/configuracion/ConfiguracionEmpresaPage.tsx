import React, { useState } from 'react';
import { Building2, Landmark, MapPin, ShieldCheck } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Pestanas } from '@/components/ui/Pestanas';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useConsulta } from '@/hooks/useConsulta';
import { usePestana } from '@/hooks/usePestana';
import { companyRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { estadoEmpresa, useAuthStore, useSoloLectura } from '@/store/authStore';
import type { CompanyProfile } from '@/types';
import { PestanaCuenta } from './PestanaCuenta';
import { PestanaPerfil } from './PestanaPerfil';
import { PestanaVerificacion } from './PestanaVerificacion';
import { PestanaZonas } from './PestanaZonas';

/**
 * M15 · Configuración de la empresa (`/empresa/configuracion`; `/empresa/perfil` lleva aquí). Cuatro pestañas en la URL
 * (`?tab=perfil|zonas|liquidaciones|verificacion`): Perfil de la empresa (V04), Zonas de cobertura con su cantidad real (V07), Cuenta para
 * liquidaciones (V05) y Verificación (V06). Con la empresa pendiente el backend solo deja leer el perfil y gestionar la verificación (D-30):
 * no se piden las zonas y su pestaña no aparece; con la empresa suspendida todo queda en solo lectura (WEB-012).
 */
export const ConfiguracionEmpresaPage: React.FC = () => {
  const pendiente = useAuthStore((s) => estadoEmpresa(s.user) === 'pendiente');
  const suspendida = useSoloLectura();
  const soloLectura = pendiente || suspendida;
  const tabs = pendiente ? ['perfil', 'liquidaciones', 'verificacion'] : ['perfil', 'zonas', 'liquidaciones', 'verificacion'];
  const activa = usePestana(tabs, 'perfil');

  const consultaPerfil = useConsulta(() => companyRepository.getProfile());
  const [guardado, setGuardado] = useState<CompanyProfile | null>(null);
  const zonas = useConsulta(() => companyRepository.listZones(), !pendiente);

  const perfil = guardado ?? consultaPerfil.dato;

  const cuerpo = () => {
    if (activa === 'zonas') {
      return <PestanaZonas zonas={zonas.dato} error={zonas.error} soloLectura={soloLectura} alReintentar={zonas.recargar} alCambiar={zonas.recargar} />;
    }
    if (activa === 'verificacion') return <PestanaVerificacion pendiente={pendiente} soloLectura={suspendida} />;
    if (consultaPerfil.cargando && !perfil) return <LoadingSkeleton rows={5} />;
    if (consultaPerfil.error || !perfil) {
      return <ErrorState message={getErrorMessage(consultaPerfil.error, 'No fue posible cargar el perfil de la empresa.')} onRetry={consultaPerfil.recargar} />;
    }
    if (activa === 'liquidaciones') return <PestanaCuenta perfil={perfil} soloLectura={soloLectura} alCambiar={setGuardado} />;
    return <PestanaPerfil perfil={perfil} soloLectura={soloLectura} alCambiar={setGuardado} />;
  };

  return (
    <>
      <PageHead titulo="Configuración" subtitulo="Perfil de la empresa, cobertura, cuenta para liquidaciones y verificación" />
      <Pestanas
        activa={activa}
        items={[
          { clave: 'perfil', etiqueta: 'Perfil de la empresa', icono: <Building2 /> },
          ...(pendiente ? [] : [{ clave: 'zonas', etiqueta: 'Zonas de cobertura', icono: <MapPin />, contador: zonas.dato?.length ?? null }]),
          { clave: 'liquidaciones', etiqueta: 'Cuenta para liquidaciones', icono: <Landmark /> },
          { clave: 'verificacion', etiqueta: 'Verificación', icono: <ShieldCheck /> },
        ]}
      />
      {cuerpo()}
    </>
  );
};

export default ConfiguracionEmpresaPage;
