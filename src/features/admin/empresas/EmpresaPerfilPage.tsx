import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck, CalendarDays, CircleX, Clock, FileText, FolderOpen, History, Pause, Percent, Play, ShieldCheck, Settings2, Sparkles, Star, UserCog, Users, Wallet,
} from 'lucide-react';
import { useMigas } from '@/hooks/useMigas';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { useConsulta } from '@/hooks/useConsulta';
import { usePestana } from '@/hooks/usePestana';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { Hero, PastillaHero } from '@/components/ui/Hero';
import { Pestanas } from '@/components/ui/Pestanas';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { iniciales, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { adminBookingRepo, adminCompanyRepo, adminConfigRepo, adminFinanceRepo, adminVerificationRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdminCompanyDetail } from '../types';
import { useAccionesEmpresa } from './AccionesEmpresa';
import { MenuGestion } from './MenuGestion';
import { PanelComision, PanelSubirDocumentos } from './PanelesEmpresa';
import { useVisorDocumento } from './useVisorDocumento';
import {
  PestanaGeneral, PestanaHistorial, PestanaPagos, PestanaPersonal, PestanaReservas, PestanaResenas, PestanaResponsables, PestanaServicios, PestanaVerificacion,
} from './PerfilEmpresaPaneles';
import { colorEmpresa } from './comun';

/**
 * M08-V02 a V11 · Perfil de una empresa (`/admin/empresas/:id`, pestañas con `?tab=`). Cada botón de escritura sale solo si la capacidad de `GET /yo`
 * lo permite (`manage_companies`, `certify_companies`, `finance_operations`); las pestañas que piden otra capacidad (reservas, pagos, personal,
 * reseñas, historial) solo se muestran a quien la tiene. El backend valida igual.
 */
export const EmpresaPerfilPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  return <Perfil key={id} id={id} />;
};

const Perfil: React.FC<{ id: string }> = ({ id }) => {
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState<AdminCompanyDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setCargando(true);
        setEmpresa(await adminCompanyRepo.getById(id));
        setErrorCarga(null);
      } catch (err) {
        if (!silencioso) setErrorCarga(err);
      } finally {
        setCargando(false);
      }
    },
    [id]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);

  const migas = useMemo(
    () => (empresa ? [{ etiqueta: 'Inicio', ruta: '/admin/dashboard' }, { etiqueta: 'Empresas', ruta: '/admin/empresas' }, { etiqueta: empresa.name }] : null),
    [empresa]
  );
  useMigas(migas);
  useEncabezadoPropio();

  if (cargando && !empresa) return <EsqueletoPagina tipo="perfil" />;
  if (errorCarga || !empresa) {
    return <ErrorDetalle error={errorCarga} entidad="Empresa" onRetry={() => void cargar()} onBack={() => navigate('/admin/empresas')} backLabel="Volver a Empresas" />;
  }
  return <PerfilCargado empresa={empresa} recargar={() => void cargar(true)} />;
};

const PASTILLA = {
  certificada: { tono: 'ok', etiqueta: 'Certificada', Icono: BadgeCheck },
  pendiente: { tono: 'warn', etiqueta: 'Pendiente', Icono: Clock },
  suspendida: { tono: 'bad', etiqueta: 'Suspendida', Icono: Pause },
} as const;

const PerfilCargado: React.FC<{ empresa: AdminCompanyDetail; recargar: () => void }> = ({ empresa, recargar }) => {
  const puede = usePuede();
  const base = `/admin/empresas/${empresa.id}`;
  const gestiona = puede('manage_companies');
  const certifica = puede('certify_companies');
  const verReservas = puede('view_bookings');
  const verPagos = puede('view_payments');
  const verPersonal = puede('view_accounts');
  const verResenas = puede('support_operations');
  const verHistorial = puede('view_audit_log');

  const [panel, setPanel] = useState<'comision' | 'documentos' | null>(null);
  const acciones = useAccionesEmpresa(() => recargar());
  const visorDocumento = useVisorDocumento(empresa.name);

  const config = useConsulta(() => adminConfigRepo.get(), puede('view_settings'));
  const tasaGeneral = config.dato?.comisionPorDefecto ?? null;
  const tasa = empresa.commissionRate ?? tasaGeneral;

  const reservas = useConsulta(() => adminBookingRepo.list({ idEmpresa: empresa.id, pagina: 1, limite: 1 }), verReservas);
  const pagos = useConsulta(() => adminFinanceRepo.listPayments({ idEmpresa: empresa.id, pagina: 1, limite: 1 }), verPagos);
  const personalPendiente = useConsulta(
    () => adminVerificationRepo.list({ tipo: 'personal', idEmpresa: empresa.id, estado: 'pendiente', pagina: 1, limite: 1 }),
    certifica
  );
  const porRevisar = empresa.verifications.filter((v) => v.status === 'pendiente').length + (personalPendiente.dato?.total ?? 0);

  const tabs = [
    { clave: 'general', etiqueta: 'Información general', icono: <FileText />, contador: undefined as number | null | undefined },
    ...(verReservas ? [{ clave: 'reservas', etiqueta: 'Reservas', icono: <CalendarDays />, contador: reservas.dato?.total ?? null }] : []),
    ...(verPagos ? [{ clave: 'pagos', etiqueta: 'Pagos', icono: <Wallet />, contador: pagos.dato?.total ?? null }] : []),
    { clave: 'verificacion', etiqueta: 'Verificación', icono: <ShieldCheck />, contador: porRevisar || null },
    ...(verPersonal ? [{ clave: 'personal', etiqueta: 'Personal', icono: <Users />, contador: empresa.staffCount }] : []),
    { clave: 'responsables', etiqueta: 'Responsables', icono: <UserCog />, contador: empresa.responsibles.length },
    { clave: 'servicios', etiqueta: 'Servicios', icono: <Sparkles />, contador: undefined },
    ...(verResenas ? [{ clave: 'resenas', etiqueta: 'Reseñas', icono: <Star />, contador: empresa.totalReviews }] : []),
    ...(verHistorial ? [{ clave: 'historial', etiqueta: 'Historial', icono: <History />, contador: undefined }] : []),
  ];
  const activa = usePestana(
    tabs.map((t) => t.clave),
    'general'
  );

  const pastilla = PASTILLA[empresa.status];
  const guion = '—';
  const estadisticas: Array<[string, React.ReactNode]> = [
    [
      'Comisión',
      tasa === null ? (
        <small>General</small>
      ) : (
        <>
          {tasa}%{empresa.commissionRate === null && <> <small>general</small></>}
        </>
      ),
    ],
    ['Reservas', verReservas ? (reservas.dato?.total ?? guion) : guion],
    [
      'Calificación',
      empresa.totalReviews > 0 ? (
        <>
          {empresa.rating.toFixed(1)} <small>· {empresa.totalReviews} {empresa.totalReviews === 1 ? 'reseña' : 'reseñas'}</small>
        </>
      ) : (
        <small>Sin reseñas</small>
      ),
    ],
    ['Personal', empresa.staffCount],
    ['Zonas de cobertura', empresa.zones.length],
  ];

  return (
    <>
      <BotonVolver ruta="/admin/empresas" texto="Volver a Empresas" />
      <Hero
        avatar={iniciales(empresa.name)}
        colorAvatar={colorEmpresa(empresa.id)}
        titulo={empresa.name}
        meta={[...(empresa.legalName !== empresa.name ? [empresa.legalName] : []), `RNC ${empresa.rnc}`, `Alta ${fechaLarga(fechaSD(empresa.createdAt))}`]}
        acciones={gestiona ? <MenuGestion idEmpresa={empresa.id} /> : undefined}
        pastilla={
          <PastillaHero tono={pastilla.tono} icono={<pastilla.Icono className="i14" />}>
            {pastilla.etiqueta}
          </PastillaHero>
        }
        estadisticas={estadisticas}
      />

      <div className="arow">
        {gestiona && (
          <Link className="abtn solid" to={`${base}/gestion/datos`}>
            <Settings2 className="i14" />
            Gestionar empresa
          </Link>
        )}
        {certifica && empresa.status === 'pendiente' && (
          <>
            <button type="button" className="abtn ok" onClick={() => acciones.certificar(empresa)}>
              <BadgeCheck className="i14" />
              Certificar empresa
            </button>
            <button type="button" className="abtn dg" onClick={() => acciones.rechazar(empresa)}>
              <CircleX className="i14" />
              Rechazar
            </button>
          </>
        )}
        {certifica && empresa.status === 'certificada' && (
          <button type="button" className="abtn dg" onClick={() => acciones.suspender(empresa)}>
            <Pause className="i14" />
            Suspender empresa
          </button>
        )}
        {certifica && empresa.status === 'suspendida' && (
          <button type="button" className="abtn ok" onClick={() => acciones.reactivar(empresa)}>
            <Play className="i14" />
            Reactivar empresa
          </button>
        )}
        {puede('finance_operations') && (
          <button type="button" className="abtn tang" onClick={() => setPanel('comision')}>
            <Percent className="i14" />
            Ajustar comisión
          </button>
        )}
        <Link className="abtn info" to="?tab=verificacion">
          <FolderOpen className="i14" />
          Ver documentos
        </Link>
        {verReservas && (
          <Link className="abtn neu" to="?tab=reservas">
            <CalendarDays className="i14" />
            Ver reservas
          </Link>
        )}
      </div>

      <Pestanas items={tabs} activa={activa} />

      {activa === 'general' && <PestanaGeneral empresa={empresa} tasaGeneral={tasaGeneral} alAjustarComision={() => setPanel('comision')} />}
      {activa === 'reservas' && verReservas && <PestanaReservas idEmpresa={empresa.id} />}
      {activa === 'pagos' && verPagos && <PestanaPagos idEmpresa={empresa.id} alCambiar={() => pagos.recargar()} />}
      {activa === 'verificacion' && (
        <PestanaVerificacion empresa={empresa} alVerDocumento={(idDocumento, tipo) => void visorDocumento.ver(idDocumento, tipo)} alSubirDocumentos={() => setPanel('documentos')} />
      )}
      {activa === 'personal' && verPersonal && <PestanaPersonal empresa={empresa} />}
      {activa === 'responsables' && <PestanaResponsables empresa={empresa} />}
      {activa === 'servicios' && <PestanaServicios empresa={empresa} />}
      {activa === 'resenas' && verResenas && <PestanaResenas empresa={empresa} />}
      {activa === 'historial' && verHistorial && <PestanaHistorial idEmpresa={empresa.id} />}

      {panel === 'comision' && (
        <PanelComision
          empresa={empresa}
          tasa={empresa.commissionRate}
          general={tasaGeneral}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            recargar();
          }}
        />
      )}
      {panel === 'documentos' && (
        <PanelSubirDocumentos
          empresa={empresa}
          alCerrar={() => setPanel(null)}
          alSubir={() => {
            setPanel(null);
            recargar();
            personalPendiente.recargar();
          }}
        />
      )}
      {acciones.dialogos}
      {visorDocumento.visor}
    </>
  );
};

export default EmpresaPerfilPage;
