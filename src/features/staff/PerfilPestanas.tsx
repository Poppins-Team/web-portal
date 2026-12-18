import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronRight,
  CircleX,
  Clock,
  FolderOpen,
  FileText,
  FileUp,
  History,
  Info,
  KeyRound,
  Mail,
  Pause,
  Pencil,
  Play,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  UserCog,
  type LucideIcon,
} from 'lucide-react';
import type { CatalogService, StaffDetail } from '@/types';
import { esCancelado } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { hora12 } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { fechaDeReserva, fechaHoraDeReserva } from '@/features/reservas/formato';
import { useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { Tarjeta, ListaDatos } from '@/components/ui/Tarjeta';
import { Badge } from '@/components/ui/Badge';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { cn } from '@/utils/cn';
import { AYUDA_ARCHIVO, DIAS, DISPONIBILIDAD, PATRON_CLAVE, PATRON_CORREO, VERIFICACION } from './comun';
import { ResumenHorario } from './PiezasPersonal';
import { mensajePersonal } from './conflictos';

interface PropsFicha {
  ficha: StaffDetail;
  soloLectura: boolean;
}

const ESTADO_CUENTA = {
  activa: ['Activa', 'ok'],
  suspendida: ['Suspendida', 'bad'],
} as const;

/** Horario del personal por día, para la tarjeta resumen y la pestaña «Horario». */
const bloquesDelDia = (ficha: StaffDetail, dia: number) => ficha.schedule.filter((h) => h.day === dia).sort((a, b) => a.start.localeCompare(b.start));

const ultimoEnvio = (ficha: StaffDetail) => [...ficha.verifications].sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0] ?? null;

/** M06-V03 · Información general. */
export const PerfilGeneral: React.FC<
  PropsFicha & {
    /** «Zona · Provincia» (la zona sola mientras no llegan las provincias). */
    zona: string;
    categorias: CatalogService[];
    editar: string;
    verSemana: string;
  }
> = ({ ficha, zona, soloLectura, categorias, editar, verSemana }) => {
  const [verificacion, tonoVer] = VERIFICACION[ficha.status];
  const [cuenta, tonoCuenta] = ESTADO_CUENTA[ficha.accountStatus];
  const envio = ultimoEnvio(ficha);
  const atendidas = ficha.categoryIds.map((id) => categorias.find((c) => c.id === id)?.name).filter((n): n is string => Boolean(n));

  return (
    <div className="grid2">
      <Tarjeta
        titulo="Datos de trabajo"
        icono={<User />}
        derecha={
          !soloLectura && (
            <Link className="btn sm" to={editar}>
              <Pencil className="i14" />
              Editar
            </Link>
          )
        }
      >
        <ListaDatos
          filas={[
            ['Nombres', ficha.firstName],
            ['Apellidos', ficha.lastName],
            ['Zona', zona],
            ['Disponibilidad', DISPONIBILIDAD[ficha.availability]],
            ['Correo de la app', ficha.email],
            ['Alta en Poppins', fechaDeReserva(ficha.createdAt)],
          ]}
        />
      </Tarjeta>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Tarjeta titulo="Servicios que atiende" icono={<Sparkles />}>
          {atendidas.length === 0 ? (
            <span className="faint">Sin servicios asignados.</span>
          ) : (
            <div className="chips">
              {atendidas.map((n) => (
                <span className="chip" key={n}>
                  <Sparkles className="i14" />
                  {n}
                </span>
              ))}
            </div>
          )}
        </Tarjeta>

        <Tarjeta
          titulo="Horario semanal"
          icono={<Clock />}
          derecha={
            <Link className="btn sm ghost" to={verSemana}>
              Ver semana
              <ChevronRight className="i14" />
            </Link>
          }
        >
          <ResumenHorario horario={ficha.schedule} />
        </Tarjeta>

        <Tarjeta titulo="Estado" icono={<ShieldCheck />}>
          <ListaDatos
            filas={[
              ['Verificación', <Badge tono={tonoVer}>{verificacion}</Badge>],
              ['Cuenta', <Badge tono={tonoCuenta}>{cuenta}</Badge>],
              ['Se le puede asignar', ficha.assignable ? 'Sí' : 'No'],
              ['Último envío', envio ? fechaHoraDeReserva(envio.sentAt) : <span className="faint">Sin envíos</span>],
            ]}
          />
        </Tarjeta>
      </div>
    </div>
  );
};

/** M06-V04 · Horario semanal. */
export const PerfilHorario: React.FC<PropsFicha & { editar: string }> = ({ ficha, soloLectura, editar }) => (
  <Tarjeta
    titulo="Horario semanal"
    descripcion="Solo recibe reservas dentro de estos bloques."
    icono={<Clock />}
    derecha={
      !soloLectura && (
        <Link className="btn sm" to={editar}>
          <Pencil className="i14" />
          Editar horario
        </Link>
      )
    }
  >
    <ListaDatos
      filas={DIAS.map((dia, i): [React.ReactNode, React.ReactNode] => {
        const bloques = bloquesDelDia(ficha, i + 1);
        return [
          dia,
          bloques.length ? (
            <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
              {bloques.map((b, j) => (
                <span className="chip" key={j}>
                  <Clock className="i14" />
                  {hora12(b.start)} – {hora12(b.end)}
                </span>
              ))}
            </span>
          ) : (
            <span className="faint">Libre</span>
          ),
        ];
      })}
    />
  </Tarjeta>
);

const ICONO_ENVIO: Record<StaffDetail['status'], LucideIcon> = {
  aprobada: BadgeCheck,
  rechazada: CircleX,
  pendiente: Clock,
};

/** M06-V06 · Verificación: historial y, si no está aprobada, el reenvío de documentos (`POST …/documentos`). */
export const PerfilVerificacion: React.FC<PropsFicha & { alCambiar: () => void }> = ({ ficha, soloLectura, alCambiar }) => {
  const { personal } = useRepositoriosEmpresa();
  const [cedula, setCedula] = useState<File | null>(null);
  const [antecedentes, setAntecedentes] = useState<File | null>(null);
  const [revisar, setRevisar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const envios = [...ficha.verifications].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const rechazo = envios[0]?.status === 'rechazada' ? envios[0] : null;

  const reenviar = async () => {
    setError(null);
    if (!cedula || !antecedentes) {
      setRevisar(true);
      showToast('Elige los dos documentos: cédula y antecedentes penales.', 'error');
      return;
    }
    setEnviando(true);
    try {
      await personal.resubmitDocuments(ficha.id, {
        idCard: cedula,
        criminalRecord: antecedentes,
      });
      showToast('Enviamos los documentos. Poppins los revisará.', 'success');
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) setError(getErrorMessage(err, 'No se pudieron enviar los documentos.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid2">
      <Tarjeta titulo="Historial de verificación" icono={<History />}>
        {rechazo && (
          <p className="note" role="status" style={{ color: 'var(--red)', margin: '0 0 6px' }}>
            <CircleX />
            <span>
              <b>Poppins rechazó los documentos.</b> Observaciones: {rechazo.notes ?? 'Sin observaciones.'}
            </span>
          </p>
        )}
        {envios.length === 0 ? (
          <span className="faint">Sin envíos registrados.</span>
        ) : (
          <ul className="tl">
            {envios.map((v) => {
              const Icono = ICONO_ENVIO[v.status];
              const [etiqueta, tono] = VERIFICACION[v.status];
              return (
                <li key={v.id} data-testid="verificacion">
                  <span className="dotc">
                    <Icono />
                  </span>
                  <div>
                    <div className="t">
                      <Badge tono={tono}>{etiqueta}</Badge>
                    </div>
                    <div className="s">
                      Enviada el {fechaHoraDeReserva(v.sentAt)}
                      {v.decidedAt && ` · decidida el ${fechaHoraDeReserva(v.decidedAt)}`}
                      {v.notes && ` · ${v.notes}`}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>

      {ficha.status !== 'aprobada' && !soloLectura ? (
        <section className="ecard">
          <div className="eh">
            <span className="ico">
              <FileUp />
            </span>
            <h3>Reenviar documentos</h3>
          </div>
          <div className="eb">
            {[
              ['Cédula de identidad', cedula, setCedula],
              ['Antecedentes penales', antecedentes, setAntecedentes],
            ].map(([nombre, archivo, fijar]) => (
              <div className="drop" key={nombre as string}>
                <span className="fi">
                  <FileText />
                </span>
                <div>
                  <div className="n">{nombre as string}</div>
                  <div className="s">{AYUDA_ARCHIVO}</div>
                </div>
                <div className="r">
                  <SelectorArchivo
                    name={(nombre as string).toLowerCase()}
                    className={cn(revisar && !archivo && 'err')}
                    onElegir={fijar as (f: File | null) => void}
                  />
                </div>
              </div>
            ))}
            <FormError message={error ?? undefined} />
            <div>
              <button type="button" className="btn pri" disabled={enviando} onClick={() => void reenviar()}>
                <Send className="i14" />
                Reenviar documentos
              </button>
            </div>
          </div>
        </section>
      ) : (
        ficha.status === 'aprobada' && (
          <Tarjeta titulo="Documentos" icono={<FolderOpen />}>
            <p className="note" style={{ margin: 0 }}>
              <ShieldCheck />
              Los documentos están aprobados.
            </p>
          </Tarjeta>
        )
      )}
    </div>
  );
};

interface PropsAcceso {
  ficha: StaffDetail;
  alCambiarCorreo: () => void;
  alPedirAccion: (accion: 'suspender' | 'reactivar' | 'eliminar') => void;
}

/** M06-V07 · Acceso y cuenta: correo y contraseña de la app (`PATCH …/credenciales`) y suspender, reactivar o eliminar. */
export const PerfilAcceso: React.FC<PropsAcceso> = ({ ficha, alCambiarCorreo, alPedirAccion }) => {
  const { personal } = useRepositoriosEmpresa();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suspendida = ficha.accountStatus === 'suspendida';

  const cambiar = async () => {
    setError(null);
    const nuevoCorreo = correo.trim();
    if (!nuevoCorreo && !contrasena) {
      showToast('Escribe un correo nuevo, una contraseña nueva o los dos.', 'error');
      return;
    }
    if ((nuevoCorreo && !PATRON_CORREO.test(nuevoCorreo)) || (contrasena && !PATRON_CLAVE.test(contrasena))) {
      showToast('Revisa el correo y la contraseña.', 'error');
      return;
    }
    setEnviando(true);
    try {
      await personal.updateCredentials(ficha.id, {
        ...(nuevoCorreo ? { email: nuevoCorreo } : {}),
        ...(contrasena ? { password: contrasena } : {}),
      });
      setCorreo('');
      setContrasena('');
      showToast('Actualizamos el acceso a la app. Avísale a la persona.', 'success');
      if (nuevoCorreo) alCambiarCorreo();
    } catch (err) {
      if (!esCancelado(err)) setError(mensajePersonal(err, 'No se pudo cambiar el acceso.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid2">
      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Smartphone />
          </span>
          <h3>Acceso a la app</h3>
        </div>
        <div className="eb">
          <p className="note" style={{ margin: 0 }}>
            <Mail />
            <span>
              Hoy entra con <b style={{ color: 'var(--ink)' }}>{ficha.email}</b>.
            </span>
          </p>
          <div className="field">
            <label htmlFor="acc-mail">Correo nuevo</label>
            <input
              id="acc-mail"
              className="inp"
              type="email"
              placeholder="nombre@correo.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-pw">Contraseña nueva</label>
            <input
              id="acc-pw"
              className="inp"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
            />
            <span className="help">Al menos 8 caracteres, con letras y números.</span>
          </div>
          <FormError message={error ?? undefined} />
          <div>
            <button type="button" className="btn pri" data-act="staff-acceso" disabled={enviando} onClick={() => void cambiar()}>
              <KeyRound className="i14" />
              Cambiar acceso
            </button>
          </div>
        </div>
      </section>

      <Tarjeta titulo="Cuenta" icono={<UserCog />}>
        <p className="note" style={{ margin: '0 0 12px' }}>
          <Info />
          Suspender impide entrar a la app y recibir reservas hasta reactivarla. Si tiene reservas asignadas, primero hay que reasignarlas o
          cancelarlas.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" data-act="staff-susp" onClick={() => alPedirAccion(suspendida ? 'reactivar' : 'suspender')}>
            {suspendida ? <Play className="i14" /> : <Pause className="i14" />}
            {suspendida ? 'Reactivar cuenta' : 'Suspender cuenta'}
          </button>
          <button type="button" className="btn dg" data-act="staff-del" onClick={() => alPedirAccion('eliminar')}>
            <Trash2 className="i14" />
            Eliminar
          </button>
        </div>
      </Tarjeta>
    </div>
  );
};
