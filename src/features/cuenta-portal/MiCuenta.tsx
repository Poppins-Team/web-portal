import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Circle, CircleCheck, Info, KeyRound, Lock, LogOut, Mail, MailCheck, Monitor, Pencil, Save, Shield, User } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/ErrorState';
import { Hero, PastillaHero } from '@/components/ui/Hero';
import { Pestanas } from '@/components/ui/Pestanas';
import { ListaDatos } from '@/components/ui/Tarjeta';
import { Badge } from '@/components/ui/Badge';
import { getErrorMessage, type YoResponse } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { usePestana } from '@/hooks/usePestana';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { ACCOUNT_TEXTS, validatePasswordRules } from '@/features/account/passwordUtils';
import { fechaDeReserva } from '@/features/reservas/formato';
import { cuentaRepo, type CambiosPerfil } from './servicios';

export interface DatosCuenta {
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string | null;
  /** «Miembro desde» (BE-001). */
  fechaCreacion?: string;
  estadoCuenta?: string;
}

interface Props {
  /** El portal de la empresa tiene teléfono en el perfil; el backoffice no (`PATCH /yo` lo rechaza). */
  rol: 'empresa' | 'admin';
  usuario: DatosCuenta;
  /** Administrador: la etiqueta de su nivel («Superadministrador»); empresa: su nombre comercial. */
  extra: string;
  /** Recibe el `GET /yo` actualizado para refrescar la sesión del portal. */
  alActualizar: (yo: YoResponse) => void;
  /** Cambiar la contraseña cierra todas las sesiones, también esta: el portal debe volver a pedir entrar. */
  alCambiarContrasena: () => Promise<void>;
}

const PESTANAS = ['datos', 'acceso', 'sesiones'];
const RE_CORREO = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const PATRON_TELEFONO = new RegExp(RESTRICCIONES['PATCH /yo'].campos.telefono.patron);

/** Estado de la cuenta que entrega `GET /yo` → texto, tono de la pastilla y de la insignia. */
function estadoDeCuenta(estado?: string): { texto: string; tono: 'ok' | 'bad' | 'neu' } {
  if (estado === 'suspendida' || estado === 'suspendido') return { texto: 'Suspendida', tono: 'bad' };
  if (estado === 'invitado' || estado === 'invitada') return { texto: 'Invitada', tono: 'neu' };
  return { texto: 'Activa', tono: 'ok' };
}

/** «Chrome en Linux», como lo arma el prototipo a partir del navegador. */
function sesionActual(): string {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const navegador = /Edg/.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Navegador';
  const so = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'macOS' : 'Linux';
  return `${navegador} en ${so}`;
}

/**
 * M16-V02 a V04 (administrador) y V06 a V08 (empresa) · «Mi cuenta» (`/admin/cuenta` y `/empresa/cuenta`, `?tab=datos|acceso|sesiones`):
 * encabezado con el perfil, acciones rápidas y tres pestañas. Datos (`PATCH /yo`; el administrador no tiene teléfono), Correo y contraseña
 * (`PATCH /yo/credenciales`; la contraseña avisa que se cierran todas las sesiones) y Sesiones (`POST /yo/cerrar-sesiones`).
 */
export const MiCuenta: React.FC<Props> = ({ rol, usuario, extra, alActualizar, alCambiarContrasena }) => {
  const admin = rol === 'admin';
  const base = admin ? '/admin/cuenta' : '/empresa/cuenta';
  const activa = usePestana(PESTANAS, 'datos');
  useEncabezadoPropio(); // el encabezado de esta pantalla es el del perfil, no el título del marco
  const id = useId();

  const [nombres, setNombres] = useState(usuario.nombres);
  const [apellidos, setApellidos] = useState(usuario.apellidos);
  const [telefono, setTelefono] = useState(usuario.telefono ?? '');
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);

  const [correo, setCorreo] = useState('');
  const [errorCorreo, setErrorCorreo] = useState<string | null>(null);

  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errorContrasena, setErrorContrasena] = useState<string | null>(null);

  const [dialogo, setDialogo] = useState<null | 'sesiones' | 'contrasena'>(null);
  const [ocupado, setOcupado] = useState<null | 'perfil' | 'correo' | 'contrasena' | 'sesiones'>(null);

  const reglas = validatePasswordRules(contrasena, confirmacion);
  const contrasenaLista = reglas.hasMinLength && reglas.hasLettersAndNumbers && reglas.matches;
  const estado = estadoDeCuenta(usuario.estadoCuenta);
  const nombreCompleto = `${usuario.nombres} ${usuario.apellidos}`.trim() || usuario.correo;
  const miembroDesde = usuario.fechaCreacion ? fechaDeReserva(usuario.fechaCreacion) : null;

  const guardarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPerfil(null);
    if (!nombres.trim() || !apellidos.trim()) {
      setErrorPerfil('Escribe tus nombres y apellidos.');
      return;
    }
    if (!admin && telefono.trim() && !PATRON_TELEFONO.test(telefono.trim())) {
      setErrorPerfil('Escribe un teléfono válido, por ejemplo 809 555 0101.');
      return;
    }
    const cambios: CambiosPerfil = { nombres: nombres.trim(), apellidos: apellidos.trim() };
    if (!admin) cambios.telefono = telefono.trim() || null;
    setOcupado('perfil');
    try {
      alActualizar(await cuentaRepo.actualizarPerfil(cambios));
      showToast('Guardamos tus datos.', 'success');
    } catch (err) {
      setErrorPerfil(getErrorMessage(err, 'No se pudieron guardar tus datos.'));
    } finally {
      setOcupado(null);
    }
  };

  const cambiarCorreo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCorreo(null);
    const nuevo = correo.trim();
    if (!RE_CORREO.test(nuevo)) {
      setErrorCorreo('Escribe un correo válido.');
      return;
    }
    if (nuevo.toLowerCase() === usuario.correo.toLowerCase()) {
      setErrorCorreo('Ese ya es tu correo de acceso.');
      return;
    }
    setOcupado('correo');
    try {
      await cuentaRepo.cambiarCredenciales({ correo: nuevo });
      alActualizar(await cuentaRepo.leer());
      setCorreo('');
      showToast(`Tu correo de acceso ahora es ${nuevo}.`, 'success');
    } catch (err) {
      setErrorCorreo(getErrorMessage(err, 'No se pudo cambiar el correo.'));
    } finally {
      setOcupado(null);
    }
  };

  const pedirContrasena = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorContrasena(null);
    if (!reglas.hasMinLength || !reglas.hasLettersAndNumbers) {
      setErrorContrasena(ACCOUNT_TEXTS.weakPassword);
      return;
    }
    if (!reglas.matches) {
      setErrorContrasena('Las contraseñas no coinciden.');
      return;
    }
    setDialogo('contrasena');
  };

  const cambiarContrasena = async () => {
    setOcupado('contrasena');
    try {
      await cuentaRepo.cambiarCredenciales({ contrasena });
      showToast('Cambiamos tu contraseña. Vuelve a entrar con la nueva.', 'success');
      await alCambiarContrasena();
    } catch (err) {
      setDialogo(null);
      setErrorContrasena(getErrorMessage(err, 'No se pudo cambiar la contraseña.'));
      setOcupado(null);
    }
  };

  const cerrarOtras = async () => {
    setOcupado('sesiones');
    try {
      await cuentaRepo.cerrarOtrasSesiones();
      showToast('Cerramos tu sesión en los demás dispositivos. Esta sigue abierta.', 'success');
      setDialogo(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cerrar las otras sesiones.'), 'error');
    } finally {
      setOcupado(null);
    }
  };

  const estadisticas: Array<[string, React.ReactNode]> = [
    ['Correo de acceso', <small key="c" style={{ fontSize: 12.5, color: '#fff', fontWeight: 600 }}>{usuario.correo}</small>],
    admin ? ['Nivel', extra] : ['Teléfono', usuario.telefono || '—'],
    ['Rol', admin ? 'Administrador' : 'Responsable'],
    admin ? ['Panel', 'Backoffice'] : ['Empresa', extra],
    ['Estado de la cuenta', estado.texto],
    ['Miembro desde', miembroDesde ?? '—'],
  ];

  return (
    <>
      <Hero
        avatar={iniciales(nombreCompleto)}
        titulo={nombreCompleto}
        meta={[admin ? 'Administrador' : 'Responsable', extra, usuario.correo]}
        acciones={
          <Link className="hbtn" to={{ pathname: base, search: '?tab=acceso' }}>
            <Shield className="i14" />
            Seguridad
          </Link>
        }
        pastilla={
          <PastillaHero tono={estado.tono} icono={<CircleCheck className="i14" />}>
            Cuenta {estado.texto.toLowerCase()}
          </PastillaHero>
        }
        estadisticas={estadisticas}
      />

      <div className="arow">
        <Link className="abtn solid" to={{ pathname: base, search: '?tab=datos' }}>
          <Pencil className="i14" />
          Editar datos
        </Link>
        <Link className="abtn tang" to={{ pathname: base, search: '?tab=acceso' }}>
          <Mail className="i14" />
          Cambiar correo
        </Link>
        <Link className="abtn neu" to={{ pathname: base, search: '?tab=acceso' }}>
          <Lock className="i14" />
          Cambiar contraseña
        </Link>
        <button type="button" className="abtn coral" disabled={ocupado !== null} onClick={() => setDialogo('sesiones')}>
          <LogOut className="i14" />
          Cerrar otras sesiones
        </button>
      </div>

      <Pestanas
        activa={activa}
        items={[
          { clave: 'datos', etiqueta: 'Datos personales', icono: <User /> },
          { clave: 'acceso', etiqueta: 'Correo y contraseña', icono: <KeyRound /> },
          { clave: 'sesiones', etiqueta: 'Sesiones', icono: <Monitor /> },
        ]}
      />

      {activa === 'datos' && (
        <div className="grid2">
          <section className="ecard" aria-label="Datos personales">
            <div className="eh">
              <span className="ico">
                <User />
              </span>
              <h3>Datos personales</h3>
              <span className="r">Así te ve el equipo de Poppins{admin ? '' : ' y tu empresa'}.</span>
            </div>
            <form className="eb" onSubmit={guardarPerfil} noValidate>
              <div className="frow">
                <div className="field">
                  <label htmlFor={`${id}-nombres`}>
                    Nombres <span className="req">*</span>
                  </label>
                  <input id={`${id}-nombres`} className="inp" value={nombres} maxLength={100} onChange={(e) => setNombres(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor={`${id}-apellidos`}>
                    Apellidos <span className="req">*</span>
                  </label>
                  <input id={`${id}-apellidos`} className="inp" value={apellidos} maxLength={100} onChange={(e) => setApellidos(e.target.value)} />
                </div>
              </div>
              {!admin && (
                <div className="field">
                  <label htmlFor={`${id}-telefono`}>Teléfono</label>
                  <input
                    id={`${id}-telefono`}
                    className="inp"
                    inputMode="tel"
                    value={telefono}
                    placeholder="809 555 0101"
                    onChange={(e) => setTelefono(e.target.value)}
                  />
                </div>
              )}
              <FormError message={errorPerfil ?? undefined} />
              <div>
                <button type="submit" className="btn pri" disabled={ocupado !== null}>
                  <Save className="i14" />
                  Guardar datos
                </button>
              </div>
            </form>
          </section>

          <section className="card" aria-label="Resumen de la cuenta">
            <div className="ch">
              <div>
                <h3>Resumen de la cuenta</h3>
              </div>
            </div>
            <div className="cb">
              <ListaDatos
                filas={[
                  ['Rol', admin ? 'Administrador' : 'Responsable'],
                  [admin ? 'Nivel' : 'Empresa', extra],
                  ['Correo de acceso', usuario.correo],
                  ['Estado', <Badge key="e" tono={estado.tono}>{estado.texto}</Badge>],
                  ['Miembro desde', miembroDesde],
                ]}
              />
            </div>
          </section>
        </div>
      )}

      {activa === 'acceso' && (
        <div className="grid2">
          <section className="ecard" aria-label="Correo de acceso">
            <div className="eh">
              <span className="ico">
                <Mail />
              </span>
              <h3>Correo de acceso</h3>
            </div>
            <form className="eb" onSubmit={cambiarCorreo} noValidate>
              <p className="note" style={{ margin: '12px 0' }}>
                <Info />
                Hoy entras con <b style={{ color: 'var(--ink)' }}>{usuario.correo}</b>.
              </p>
              <div className="field">
                <label htmlFor={`${id}-correo`}>Correo nuevo</label>
                <input
                  id={`${id}-correo`}
                  className={`inp${errorCorreo ? ' err' : ''}`}
                  type="email"
                  value={correo}
                  autoComplete="email"
                  onChange={(e) => setCorreo(e.target.value)}
                />
              </div>
              <FormError message={errorCorreo ?? undefined} />
              <div>
                <button type="submit" className="btn pri" disabled={ocupado !== null}>
                  <MailCheck className="i14" />
                  Cambiar correo
                </button>
              </div>
            </form>
          </section>

          <section className="ecard" aria-label="Contraseña">
            <div className="eh">
              <span className="ico">
                <Lock />
              </span>
              <h3>Contraseña</h3>
            </div>
            <form className="eb" onSubmit={pedirContrasena} noValidate>
              <p className="note" style={{ margin: '12px 0' }}>
                <Info />
                Al cambiarla se cierran todas tus sesiones, también esta, y vuelves a entrar con la nueva.
              </p>
              <div className="frow">
                <div className="field">
                  <label htmlFor={`${id}-pw1`}>Contraseña nueva</label>
                  <input
                    id={`${id}-pw1`}
                    className="inp"
                    type="password"
                    value={contrasena}
                    maxLength={72}
                    autoComplete="new-password"
                    onChange={(e) => setContrasena(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${id}-pw2`}>Repite la contraseña nueva</label>
                  <input
                    id={`${id}-pw2`}
                    className="inp"
                    type="password"
                    value={confirmacion}
                    maxLength={72}
                    autoComplete="new-password"
                    onChange={(e) => setConfirmacion(e.target.value)}
                  />
                </div>
              </div>
              <ul className="rules" aria-label="Reglas de la contraseña">
                {[
                  [reglas.hasMinLength, 'Al menos 8 caracteres'],
                  [reglas.hasLettersAndNumbers, 'Letras y números'],
                  [reglas.matches, 'Las dos coinciden'],
                ].map(([cumple, texto]) => (
                  <li key={String(texto)} className={cumple ? 'ok' : undefined}>
                    {cumple ? <CircleCheck className="i14" /> : <Circle className="i14" />}
                    {texto}
                  </li>
                ))}
              </ul>
              <FormError message={errorContrasena ?? undefined} />
              <div>
                <button type="submit" className="btn pri" disabled={ocupado !== null || !contrasenaLista}>
                  <KeyRound className="i14" />
                  Cambiar contraseña
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {activa === 'sesiones' && (
        <section className="card" aria-label="Sesiones">
          <div className="ch">
            <div>
              <h3>Sesiones</h3>
            </div>
          </div>
          <div className="cb">
            <div className="drop" style={{ borderStyle: 'solid', marginBottom: 14 }}>
              <span className="fi">
                <Monitor />
              </span>
              <div>
                <div className="n">Esta sesión · {sesionActual()}</div>
                <div className="s">Activa ahora</div>
              </div>
              <div className="r">
                <Badge tono="ok">Actual</Badge>
              </div>
            </div>
            <p className="note" style={{ margin: '0 0 12px' }}>
              <Info />
              Si entraste desde otra computadora o un teléfono que ya no usas, cierra esas sesiones. Esta seguirá abierta.
            </p>
            <button type="button" className="btn" disabled={ocupado !== null} onClick={() => setDialogo('sesiones')}>
              <LogOut className="i14" />
              Cerrar sesión en otros dispositivos
            </button>
          </div>
        </section>
      )}

      <ConfirmDialog
        isOpen={dialogo === 'sesiones'}
        title="Cerrar sesión en otros dispositivos"
        description="Se cerrarán todas tus sesiones menos esta. En los demás dispositivos tendrás que volver a entrar."
        confirmLabel="Cerrar las otras sesiones"
        variant="danger"
        icon={<LogOut />}
        isLoading={ocupado === 'sesiones'}
        onConfirm={cerrarOtras}
        onCancel={() => setDialogo(null)}
      />
      <ConfirmDialog
        isOpen={dialogo === 'contrasena'}
        title="Cambiar contraseña"
        description="Se cerrarán todas tus sesiones, también esta, y tendrás que entrar con la nueva."
        confirmLabel="Cambiar y salir"
        icon={<KeyRound />}
        isLoading={ocupado === 'contrasena'}
        onConfirm={cambiarContrasena}
        onCancel={() => setDialogo(null)}
      />
    </>
  );
};
