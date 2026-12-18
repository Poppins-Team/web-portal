import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Building2, CalendarDays, CircleCheck, CreditCard, FileText, FolderUp, History, Image, KeyRound, LifeBuoy, Mail, MapPin, Pause, Pencil, Phone, Play, Trash2, TriangleAlert,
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
import { VERIFICACION } from '@/components/ui/estadosInsignia';
import { StaffRepository } from '@/repositories/staffRepository';
import { iniciales, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { adminAuditRepo, adminBookingRepo, adminCatalogRepo, adminCompanyRepo, adminHogarRepo, adminUserRepo } from '../services';
import { usePuede } from '../capacidades';
import { NIVEL_ETIQUETA } from '../niveles';
import type { UserAccountDetail } from '../types';
import { useAccionesCuenta } from './AccionesCuenta';
import { PanelEditarCuenta, PanelEditarPersonal } from './PanelesCuenta';
import { PanelDocumentosPersonal, PanelFotoPersonal } from './PanelesPersonal';
import { PestanaDirecciones, PestanaPagos, PestanaTelefonos } from './PerfilHogar';
import { PestanaCredenciales, PestanaGeneral, PestanaHistorial, PestanaIncidencias, PestanaReservas, PestanaTickets } from './PerfilPaneles';
import { esRol, ESTADO_CUENTA, ROL_COLOR, ROL_ETIQUETA } from './comun';

/**
 * M07-V02 a V14 · Perfil de una cuenta (`/admin/usuarios/:rol/:id`, ya no es un panel). Las pestañas dependen del rol: el hogar tiene
 * Direcciones, Teléfonos, Métodos de pago, Reservas, Tickets e Incidencias; el personal, Reservas, Tickets e Incidencias; el responsable,
 * Tickets e Incidencias; todos, Información general, Credenciales (con `manage_accounts`) e Historial (con `view_audit_log`).
 * Cada botón de escritura sale solo si la capacidad de `GET /yo` lo permite; el backend valida igual.
 */
export const UsuarioPerfilPage: React.FC = () => {
  const { rol = '', id = '' } = useParams<{ rol: string; id: string }>();
  return <Perfil key={`${rol}.${id}`} rol={rol} id={id} />;
};

const Perfil: React.FC<{ rol: string; id: string }> = ({ rol, id }) => {
  const navigate = useNavigate();
  const [cuenta, setCuenta] = useState<UserAccountDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(rol && esRol(rol) ? null : new Error('Cuenta no encontrada.'));
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!esRol(rol)) return;
      try {
        if (!silencioso) setCargando(true);
        setCuenta(await adminUserRepo.getById(rol, id));
        setErrorCarga(null);
      } catch (err) {
        if (!silencioso) setErrorCarga(err);
      } finally {
        setCargando(false);
      }
    },
    [rol, id]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);

  const migas = useMemo(() => (cuenta ? [{ etiqueta: 'Inicio', ruta: '/admin/dashboard' }, { etiqueta: 'Usuarios', ruta: '/admin/usuarios' }, { etiqueta: cuenta.name }] : null), [cuenta]);
  useMigas(migas);
  useEncabezadoPropio();

  if (cargando && !cuenta) return <EsqueletoPagina tipo="perfil" />;
  if (errorCarga || !cuenta) {
    return <ErrorDetalle error={errorCarga} entidad="Cuenta" onRetry={() => void cargar()} onBack={() => navigate('/admin/usuarios')} backLabel="Volver a Usuarios" />;
  }
  return <PerfilCargado cuenta={cuenta} recargar={() => void cargar(true)} />;
};

const PerfilCargado: React.FC<{ cuenta: UserAccountDetail; recargar: () => void }> = ({ cuenta, recargar }) => {
  const navigate = useNavigate();
  const puede = usePuede();
  const rol = cuenta.role;
  const esHogar = rol === 'hogar';
  const esPersonal = rol === 'personal';
  const esAdmin = rol === 'administrador';
  const [panel, setPanel] = useState<'cuenta' | 'personal' | 'foto' | 'documentos' | null>(null);

  const verReservas = puede('view_bookings') && (esHogar || esPersonal);
  const verHistorial = puede('view_audit_log');
  const puedeCredenciales = puede('manage_accounts') && (!esAdmin || puede('manage_admins'));
  const puedeEditar = esHogar ? puede('manage_households') : rol === 'responsable' ? puede('manage_companies') : esPersonal ? puede('manage_staff') : false;
  const puedeSuspender = puede('manage_accounts');
  const puedeEliminar = puede('manage_accounts') && (!esAdmin || puede('manage_admins'));

  const acciones = useAccionesCuenta((hecho) => (hecho === 'eliminar' ? navigate('/admin/usuarios', { replace: true }) : recargar()));

  // Lo que necesitan los números y las pestañas de cada rol.
  const direcciones = useConsulta(() => adminHogarRepo.listAddresses(cuenta.id), esHogar);
  const telefonos = useConsulta(() => adminHogarRepo.listPhones(cuenta.id), esHogar);
  const metodos = useConsulta(() => adminHogarRepo.listPaymentMethods(cuenta.id), esHogar);
  const reservas = useConsulta(
    () => adminBookingRepo.list({ ...(esHogar ? { idUsuario: cuenta.id } : { idPersonal: cuenta.id }), pagina: 1, limite: esHogar ? 4 : 1 }),
    verReservas
  );
  const ficha = useConsulta(
    () => new StaffRepository({ tipo: 'admin', idEmpresa: cuenta.companyId ?? '', pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) }).getById(cuenta.id),
    esPersonal
  );
  const empresa = useConsulta(() => adminCompanyRepo.getById(cuenta.companyId ?? ''), rol === 'responsable' && Boolean(cuenta.companyId) && puede('view_companies'));
  const servicios = useConsulta(() => adminCatalogRepo.listActiveForFilter(), esPersonal);
  const accionesRegistradas = useConsulta(() => adminAuditRepo.list({ idAdministrador: cuenta.id, pagina: 1, limite: 1 }), esAdmin && verHistorial);

  const nombresServicios = useMemo(() => Object.fromEntries((servicios.dato ?? []).map((s) => [s.id, s.name])), [servicios.dato]);

  const tabs = [
    { clave: 'general', etiqueta: 'Información general', icono: <FileText />, contador: undefined as number | null | undefined },
    ...(esHogar
      ? [
          { clave: 'direcciones', etiqueta: 'Direcciones', icono: <MapPin />, contador: direcciones.dato?.length ?? null },
          { clave: 'telefonos', etiqueta: 'Teléfonos', icono: <Phone />, contador: telefonos.dato?.length ?? null },
          { clave: 'pagos', etiqueta: 'Métodos de pago', icono: <CreditCard />, contador: metodos.dato?.length ?? null },
        ]
      : []),
    ...(verReservas ? [{ clave: 'reservas', etiqueta: 'Reservas', icono: <CalendarDays />, contador: reservas.dato?.total ?? null }] : []),
    ...(!esAdmin
      ? [
          { clave: 'tickets', etiqueta: 'Tickets', icono: <LifeBuoy />, contador: cuenta.tickets.length },
          { clave: 'incidencias', etiqueta: 'Incidencias', icono: <TriangleAlert />, contador: cuenta.incidents.length },
        ]
      : []),
    ...(puedeCredenciales ? [{ clave: 'credenciales', etiqueta: 'Credenciales', icono: <KeyRound />, contador: undefined }] : []),
    ...(verHistorial ? [{ clave: 'historial', etiqueta: 'Historial', icono: <History />, contador: undefined }] : []),
  ];
  const activa = usePestana(
    tabs.map((t) => t.clave),
    'general'
  );

  const estado = cuenta.status ? ESTADO_CUENTA[cuenta.status][0] : null;
  const alta = fechaLarga(fechaSD(cuenta.createdAt));
  const guion = '—';
  const estadisticas: Array<[string, React.ReactNode]> = esHogar
    ? [
        ['Reservas', cuenta.totalBookings],
        ['Tickets', cuenta.tickets.length],
        ['Incidencias', cuenta.incidents.length],
        ['Teléfono', cuenta.phone ?? guion],
        ['Alta', alta],
      ]
    : esPersonal
      ? [
          ['Empresa', cuenta.companyName ?? guion],
          ['Reservas', verReservas ? (reservas.dato?.total ?? guion) : guion],
          ['Verificación', ficha.dato ? VERIFICACION[ficha.dato.status][0] : guion],
          ['Incidencias', cuenta.incidents.length],
          ['Alta', alta],
        ]
      : rol === 'responsable'
        ? [
            ['Empresa', cuenta.companyName ?? guion],
            ['Teléfono', cuenta.phone ?? guion],
            ['Tickets', cuenta.tickets.length],
            ['Estado', estado ?? guion],
            ['Alta', alta],
          ]
        : [
            ['Nivel', cuenta.adminLevel ? NIVEL_ETIQUETA[cuenta.adminLevel] : guion],
            ['Estado', estado ?? guion],
            ['Acciones registradas', verHistorial ? (accionesRegistradas.dato?.total ?? guion) : guion],
            ['Correo', <small key="c" style={{ color: '#fff', fontSize: 12, fontWeight: 600 }}>{cuenta.email}</small>],
            ['Alta', alta],
          ];

  const suspendida = cuenta.status === 'suspendida';
  const pastilla =
    cuenta.status === 'suspendida' ? (
      <PastillaHero tono="bad" icono={<Pause className="i14" />}>Suspendida</PastillaHero>
    ) : cuenta.status === 'invitada' ? (
      <PastillaHero tono="neu" icono={<Mail className="i14" />}>Invitada</PastillaHero>
    ) : cuenta.status === 'activa' ? (
      <PastillaHero tono="ok" icono={<CircleCheck className="i14" />}>Activa</PastillaHero>
    ) : undefined;

  const empresaMeta = cuenta.companyName ?? 'Cliente de la app';
  const recargarTodo = () => {
    recargar();
    direcciones.recargar();
    telefonos.recargar();
    metodos.recargar();
    reservas.recargar();
  };

  return (
    <>
      <BotonVolver ruta="/admin/usuarios" texto="Volver a Usuarios" />
      <Hero
        avatar={iniciales(cuenta.name)}
        colorAvatar={ROL_COLOR[rol]}
        titulo={cuenta.name}
        meta={[ROL_ETIQUETA[rol], esAdmin && cuenta.adminLevel ? NIVEL_ETIQUETA[cuenta.adminLevel] : empresaMeta, cuenta.email]}
        acciones={
          puedeCredenciales ? (
            <Link className="hbtn" to="?tab=credenciales">
              <KeyRound className="i14" />
              Credenciales
            </Link>
          ) : undefined
        }
        pastilla={pastilla}
        estadisticas={estadisticas}
      />

      <div className="arow">
        {verReservas && (
          <Link className="abtn solid" to="?tab=reservas">
            <CalendarDays className="i14" />
            Ver sus reservas
          </Link>
        )}
        {puedeEditar && esPersonal && (
          <button type="button" className="abtn info" onClick={() => setPanel('personal')}>
            <Pencil className="i14" />
            Editar ficha
          </button>
        )}
        {puedeEditar && esPersonal && (
          <button type="button" className="abtn info" onClick={() => setPanel('foto')}>
            <Image className="i14" />
            Cambiar foto
          </button>
        )}
        {puedeEditar && esPersonal && ficha.dato && ficha.dato.status !== 'aprobada' && (
          <button type="button" className="abtn info" onClick={() => setPanel('documentos')}>
            <FolderUp className="i14" />
            Subir documentos
          </button>
        )}
        {puedeEditar && (esHogar || rol === 'responsable') && (
          <button type="button" className="abtn info" onClick={() => setPanel('cuenta')}>
            <Pencil className="i14" />
            {esHogar ? 'Editar datos del hogar' : 'Editar datos'}
          </button>
        )}
        {puedeCredenciales && (
          <Link className="abtn tang" to="?tab=credenciales">
            <KeyRound className="i14" />
            Credenciales
          </Link>
        )}
        {esHogar && (
          <Link className="abtn neu" to="?tab=direcciones">
            <MapPin className="i14" />
            Direcciones
          </Link>
        )}
        {cuenta.companyId && puede('view_companies') && (
          <Link className="abtn neu" to={`/admin/empresas/${cuenta.companyId}`}>
            <Building2 className="i14" />
            Ver empresa
          </Link>
        )}
        {puedeSuspender && (
          <button type="button" className="abtn coral" disabled={esAdmin} onClick={() => acciones.pedirSuspension(cuenta)}>
            {suspendida ? <Play className="i14" /> : <Pause className="i14" />}
            {suspendida ? 'Reactivar cuenta' : 'Suspender cuenta'}
          </button>
        )}
        {puedeEliminar && (
          <button type="button" className="abtn dg" disabled={esAdmin && cuenta.adminLevel === 'superadmin'} onClick={() => acciones.pedirEliminar(cuenta)}>
            <Trash2 className="i14" />
            Eliminar
          </button>
        )}
      </div>

      <Pestanas items={tabs} activa={activa} />

      {activa === 'direcciones' && esHogar && <PestanaDirecciones idHogar={cuenta.id} lista={direcciones} />}
      {activa === 'telefonos' && esHogar && <PestanaTelefonos idHogar={cuenta.id} lista={telefonos} />}
      {activa === 'pagos' && esHogar && <PestanaPagos idHogar={cuenta.id} lista={metodos} />}
      {activa === 'reservas' && verReservas && <PestanaReservas cuenta={cuenta} />}
      {activa === 'tickets' && !esAdmin && <PestanaTickets cuenta={cuenta} />}
      {activa === 'incidencias' && !esAdmin && <PestanaIncidencias cuenta={cuenta} />}
      {activa === 'credenciales' && puedeCredenciales && <PestanaCredenciales cuenta={cuenta} alCambiar={recargar} />}
      {activa === 'historial' && verHistorial && <PestanaHistorial cuenta={cuenta} />}
      {activa === 'general' && (
        <PestanaGeneral
          cuenta={cuenta}
          ficha={ficha.dato}
          nombresServicios={nombresServicios}
          empresa={empresa.dato}
          recientes={esHogar && verReservas ? (reservas.dato?.items ?? null) : null}
        />
      )}

      {panel === 'cuenta' && (
        <PanelEditarCuenta
          cuenta={cuenta}
          enlaceCredenciales={puedeCredenciales ? '?tab=credenciales' : null}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            recargarTodo();
          }}
        />
      )}
      {panel === 'personal' && (
        <PanelEditarPersonal
          cuenta={cuenta}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            recargar();
            ficha.recargar();
          }}
        />
      )}
      {(panel === 'foto' || panel === 'documentos') && cuenta.companyId && (
        <PanelDePersonal
          panel={panel}
          persona={{ id: cuenta.id, name: cuenta.name, idEmpresa: cuenta.companyId, photoUrl: ficha.dato?.photoUrl ?? null }}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            recargar();
            ficha.recargar();
          }}
        />
      )}
      {acciones.dialogos}
    </>
  );
};

/** Foto o documentos del personal (M07, `PUT /admin/personal/{id}/foto` y `POST /admin/personal/{id}/documentos`), con motivo. */
const PanelDePersonal: React.FC<{
  panel: 'foto' | 'documentos';
  persona: { id: string; name: string; idEmpresa: string; photoUrl: string | null };
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ panel, ...resto }) => (panel === 'foto' ? <PanelFotoPersonal {...resto} /> : <PanelDocumentosPersonal {...resto} />);

export default UsuarioPerfilPage;
