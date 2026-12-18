import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Camera, CircleX, Clock, FileText, KeyRound, Pause, Pencil, Play, ShieldCheck, Trash2 } from 'lucide-react';
import type { CatalogService, CompanyZone, StaffDetail } from '@/types';
import { bookingRepository } from '@/repositories';
import { useMigas } from '@/hooks/useMigas';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { useConsulta } from '@/hooks/useConsulta';
import { usePestana } from '@/hooks/usePestana';
import { useRefresco } from '@/hooks/useRefresco';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { fechaCortaDeReserva, fechaDeReserva, horaDeReserva } from '@/features/reservas/formato';
import { useRepositoriosEmpresa, useSoloLecturaPersonal } from '@/features/company-profile/repositoriosEmpresa';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { Hero, PastillaHero } from '@/components/ui/Hero';
import { Pestanas } from '@/components/ui/Pestanas';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { DISPONIBILIDAD, ESTADOS_VIVOS, zonaTexto } from './comun';
import { DialogoCuentaPersonal, type AccionCuenta } from './DialogoCuentaPersonal';
import { PanelFoto } from './PanelFoto';
import { PerfilAcceso, PerfilGeneral, PerfilHorario, PerfilVerificacion } from './PerfilPestanas';
import { PerfilReservas } from './PerfilReservas';
import type { ReservaAsignada } from './conflictos';

const PESTANAS = ['general', 'horario', 'reservas', 'verificacion', 'acceso'];

/**
 * M06-V03 a V07, V09 a V11 · Ficha de una persona del personal (`/empresa/personal/:id?tab=`). El encabezado resume su
 * estado y las acciones (editar, foto, ver reservas, acceso, suspender o reactivar, eliminar); debajo, cinco pestañas.
 * El número de reservas asignadas y la próxima salen de las reservas vivas de la API (confirmada, en camino y en
 * ejecución), las mismas que impiden suspender o eliminar (DEC-05).
 */
export const PersonalPerfilPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { personal, empresa, catalogo } = useRepositoriosEmpresa();
  const soloLectura = useSoloLecturaPersonal();
  const pestanaUrl = usePestana(PESTANAS, 'general');
  // Sin permiso de escritura no hay «Acceso y cuenta»: la pestaña solo tiene acciones.
  const pestana = soloLectura && pestanaUrl === 'acceso' ? 'general' : pestanaUrl;

  const [ficha, setFicha] = useState<StaffDetail | null>(null);
  const [zonas, setZonas] = useState<CompanyZone[]>([]);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [accion, setAccion] = useState<AccionCuenta | null>(null);
  const [cambiandoFoto, setCambiandoFoto] = useState(false);
  const [categorias, setCategorias] = useState<CatalogService[]>([]);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        setErrorCarga(null);
        setFicha(await personal.getById(id));
      } catch (err) {
        if (!silencioso) setErrorCarga(err);
      }
    },
    [personal, id]
  );
  useEffect(() => {
    setFicha(null);
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));
  useEffect(() => {
    // La provincia solo adorna la zona: si no llega, la ficha sigue con el nombre de la zona.
    empresa
      .listZones()
      .then(setZonas)
      .catch(() => setZonas([]));
    // Los nombres de los servicios que atiende vienen del catálogo; sin él, la tarjeta queda sin chips.
    catalogo
      .list()
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, [empresa, catalogo]);

  // Reservas vivas: dan el número y la próxima del encabezado y la lista del diálogo de suspender.
  const vivas = useConsulta(async () => {
    const paginas = await Promise.all(ESTADOS_VIVOS.map((status) => bookingRepository.list({ staffId: id, status, limite: 50 })));
    return paginas.flatMap((p) => p.items).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }, Boolean(id));
  const total = useConsulta(
    async () =>
      (
        await bookingRepository.list({
          staffId: id,
          status: 'todas',
          limite: 1,
        })
      ).total,
    Boolean(id)
  );

  const migas = useMemo(
    () => [{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Personal', ruta: '/empresa/personal' }, { etiqueta: ficha?.name ?? '…' }],
    [ficha?.name]
  );
  useMigas(migas);
  useEncabezadoPropio();

  if (!ficha) {
    if (errorCarga) {
      return (
        <ErrorDetalle
          error={errorCarga}
          entidad="Persona"
          onRetry={() => void cargar()}
          onBack={() => navigate('/empresa/personal')}
          backLabel="Volver a Personal"
        />
      );
    }
    return <EsqueletoPagina tipo="perfil" />;
  }

  const zona = zonas.find((z) => z.id === ficha.zoneId);
  const zonaCompleta = zona ? zonaTexto(zona) : ficha.zone;
  const suspendida = ficha.accountStatus === 'suspendida';
  const ahora = new Date().toISOString();
  const proxima = vivas.dato?.find((r) => r.startsAt >= ahora) ?? null;
  // En el diálogo, de la más lejana a la más cercana (como en el prototipo).
  const listaVivas: ReservaAsignada[] = [...(vivas.dato ?? [])].reverse().map((r) => ({
    codigo: r.code,
    estado: r.status,
    fecha: r.startsAt,
  }));
  const base = `/empresa/personal/${ficha.id}`;
  const verHorarios = `${base}?tab=horario`;
  const editar = `${base}/editar`;

  const pastilla =
    ficha.status === 'aprobada' ? (
      <PastillaHero tono="ok" icono={<BadgeCheck className="i14" />}>
        Aprobada
      </PastillaHero>
    ) : ficha.status === 'rechazada' ? (
      <PastillaHero tono="bad" icono={<CircleX className="i14" />}>
        Documentos rechazados
      </PastillaHero>
    ) : (
      <PastillaHero tono="warn" icono={<Clock className="i14" />}>
        Verificación pendiente
      </PastillaHero>
    );

  const avatar = ficha.photoUrl ? (
    <img
      src={ficha.photoUrl}
      alt={`Foto de ${ficha.name}`}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: 'inherit',
      }}
    />
  ) : (
    iniciales(ficha.name)
  );

  const items = [
    { clave: 'general', etiqueta: 'Información general', icono: <FileText /> },
    { clave: 'horario', etiqueta: 'Horario', icono: <Clock /> },
    {
      clave: 'reservas',
      etiqueta: 'Reservas',
      icono: <CalendarDays />,
      contador: total.dato,
    },
    { clave: 'verificacion', etiqueta: 'Verificación', icono: <ShieldCheck /> },
    ...(soloLectura ? [] : [{ clave: 'acceso', etiqueta: 'Acceso y cuenta', icono: <KeyRound /> }]),
  ];

  return (
    <>
      <BotonVolver ruta="/empresa/personal" texto="Volver a Personal" />

      <Hero
        avatar={avatar}
        titulo={ficha.name}
        meta={['Personal de limpieza', zonaCompleta, `Desde ${fechaDeReserva(ficha.createdAt)}`]}
        acciones={
          !soloLectura && (
            <Link className="hbtn" to={editar}>
              <Pencil className="i14" />
              Editar ficha
            </Link>
          )
        }
        pastilla={
          <>
            {pastilla}
            {suspendida && (
              <PastillaHero tono="bad" icono={<Pause className="i14" />}>
                Cuenta suspendida
              </PastillaHero>
            )}
          </>
        }
        estadisticas={[
          ['Disponibilidad', DISPONIBILIDAD[ficha.availability]],
          ['Reservas asignadas', vivas.cargando ? '…' : vivas.error ? '—' : (vivas.dato?.length ?? 0)],
          [
            'Próxima reserva',
            proxima ? (
              <>
                {fechaCortaDeReserva(proxima.startsAt)} <small>{horaDeReserva(proxima.startsAt)}</small>
              </>
            ) : (
              <small>Ninguna</small>
            ),
          ],
          ['Servicios que atiende', ficha.categoryIds.length],
          [
            'Horario',
            <>
              {ficha.schedule.length} <small>bloques a la semana</small>
            </>,
          ],
        ]}
      />

      <div className="arow">
        {!soloLectura && (
          <Link className="abtn solid" to={editar}>
            <Pencil className="i14" />
            Editar ficha
          </Link>
        )}
        {!soloLectura && (
          <button type="button" className="abtn tang" data-act="foto" onClick={() => setCambiandoFoto(true)}>
            <Camera className="i14" />
            Cambiar foto
          </button>
        )}
        <Link className="abtn info" to={`${base}?tab=reservas`}>
          <CalendarDays className="i14" />
          Ver reservas
        </Link>
        {!soloLectura && (
          <Link className="abtn neu" to={`${base}?tab=acceso`}>
            <KeyRound className="i14" />
            Acceso a la app
          </Link>
        )}
        {!soloLectura && (
          <button type="button" className="abtn coral" data-act="staff-susp" onClick={() => setAccion(suspendida ? 'reactivar' : 'suspender')}>
            {suspendida ? <Play className="i14" /> : <Pause className="i14" />}
            {suspendida ? 'Reactivar cuenta' : 'Suspender cuenta'}
          </button>
        )}
        {!soloLectura && (
          <button type="button" className="abtn dg" data-act="staff-del" onClick={() => setAccion('eliminar')}>
            <Trash2 className="i14" />
            Eliminar
          </button>
        )}
      </div>

      <Pestanas items={items} activa={pestana} />

      {pestana === 'general' && (
        <PerfilGeneral ficha={ficha} zona={zonaCompleta} soloLectura={soloLectura} categorias={categorias} editar={editar} verSemana={verHorarios} />
      )}
      {pestana === 'horario' && <PerfilHorario ficha={ficha} soloLectura={soloLectura} editar={editar} />}
      {pestana === 'reservas' && <PerfilReservas idPersonal={ficha.id} />}
      {pestana === 'verificacion' && <PerfilVerificacion ficha={ficha} soloLectura={soloLectura} alCambiar={() => void cargar(true)} />}
      {pestana === 'acceso' && <PerfilAcceso ficha={ficha} alCambiarCorreo={() => void cargar(true)} alPedirAccion={(a) => setAccion(a)} />}

      {cambiandoFoto && <PanelFoto persona={ficha} onClose={() => setCambiandoFoto(false)} onSubida={() => void cargar(true)} />}

      <DialogoCuentaPersonal
        accion={accion}
        persona={ficha}
        vivas={listaVivas}
        alCancelar={() => setAccion(null)}
        alIrAReservas={() => navigate(`${base}?tab=reservas`)}
        alTerminar={(mensaje) => {
          const eliminada = accion === 'eliminar';
          setAccion(null);
          showToast(mensaje, 'success');
          if (eliminada) {
            navigate('/empresa/personal');
            return;
          }
          void cargar(true);
          vivas.recargar();
        }}
      />
    </>
  );
};
