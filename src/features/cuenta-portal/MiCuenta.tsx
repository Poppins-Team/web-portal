import React, { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage, type YoResponse } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { ACCOUNT_TEXTS, validatePasswordRules } from '@/features/account/passwordUtils';
import { cuentaRepo, type CambiosPerfil } from './servicios';

export interface DatosCuenta {
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string | null;
}

interface Props {
  usuario: DatosCuenta;
  /** El responsable tiene teléfono en su perfil; el administrador no (`PATCH /yo` lo rechaza). */
  conTelefono: boolean;
  /** Recibe el `GET /yo` actualizado para refrescar la sesión del portal. */
  alActualizar: (yo: YoResponse) => void;
  /** Cambiar la contraseña cierra todas las sesiones, también esta: el portal debe volver a pedir entrar. */
  alCambiarContrasena: () => Promise<void>;
}

const campo: React.CSSProperties = {
  width: '100%',
  padding: '9px 11px',
  border: '1px solid var(--line)',
  borderRadius: 10,
  font: 'inherit',
  fontSize: 13,
};

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion: string; children: React.ReactNode }) {
  return (
    <section className="proto-card" aria-label={titulo}>
      <div className="cardhead" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <h2 className="t" style={{ margin: 0 }}>
          {titulo}
        </h2>
        <div className="proto-muted">{descripcion}</div>
      </div>
      {children}
    </section>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactElement }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
      {etiqueta}
      {children}
    </label>
  );
}

function Mensaje({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <div role="alert" style={{ color: '#a8071a', fontSize: 12.5 }}>
      {error}
    </div>
  );
}

/** "Mi cuenta" (X3, WEB-016, TRANS-013): nombre, correo, contraseña y cierre de otras sesiones. */
export const MiCuenta: React.FC<Props> = ({ usuario, conTelefono, alActualizar, alCambiarContrasena }) => {
  const [nombres, setNombres] = useState(usuario.nombres);
  const [apellidos, setApellidos] = useState(usuario.apellidos);
  const [telefono, setTelefono] = useState(usuario.telefono ?? '');
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);

  const [correo, setCorreo] = useState('');
  const [errorCorreo, setErrorCorreo] = useState<string | null>(null);

  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errorContrasena, setErrorContrasena] = useState<string | null>(null);

  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [ocupado, setOcupado] = useState<null | 'perfil' | 'correo' | 'contrasena' | 'sesiones'>(null);

  const reglas = validatePasswordRules(contrasena, confirmacion);

  const guardarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPerfil(null);
    if (!nombres.trim() || !apellidos.trim()) {
      setErrorPerfil('Escribe tus nombres y apellidos.');
      return;
    }
    const cambios: CambiosPerfil = { nombres: nombres.trim(), apellidos: apellidos.trim() };
    if (conTelefono) cambios.telefono = telefono.trim() || null;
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
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(nuevo)) {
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

  const cambiarContrasena = async (e: React.FormEvent) => {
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
    setOcupado('contrasena');
    try {
      await cuentaRepo.cambiarCredenciales({ contrasena });
      showToast('Cambiamos tu contraseña. Vuelve a entrar con la nueva.', 'success');
      await alCambiarContrasena();
    } catch (err) {
      setErrorContrasena(getErrorMessage(err, 'No se pudo cambiar la contraseña.'));
      setOcupado(null);
    }
  };

  const cerrarOtras = async () => {
    setOcupado('sesiones');
    try {
      await cuentaRepo.cerrarOtrasSesiones();
      showToast('Cerramos tu sesión en los demás dispositivos. Esta sigue abierta.', 'success');
      setConfirmarCierre(false);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cerrar las otras sesiones.'), 'error');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 640 }}>
      <Seccion titulo="Datos personales" descripcion="Así te ve el equipo de Poppins y tu empresa.">
        <form onSubmit={guardarPerfil} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Campo etiqueta="Nombres">
            <input style={campo} value={nombres} maxLength={100} onChange={(e) => setNombres(e.target.value)} />
          </Campo>
          <Campo etiqueta="Apellidos">
            <input style={campo} value={apellidos} maxLength={100} onChange={(e) => setApellidos(e.target.value)} />
          </Campo>
          {conTelefono && (
            <Campo etiqueta="Teléfono">
              <input style={campo} value={telefono} inputMode="tel" placeholder="809 555 0101" onChange={(e) => setTelefono(e.target.value)} />
            </Campo>
          )}
          <Mensaje error={errorPerfil} />
          <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={ocupado !== null}>
            Guardar datos
          </button>
        </form>
      </Seccion>

      <Seccion titulo="Correo de acceso" descripcion={`Hoy entras con ${usuario.correo}.`}>
        <form onSubmit={cambiarCorreo} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Campo etiqueta="Correo nuevo">
            <input style={campo} type="email" value={correo} autoComplete="email" onChange={(e) => setCorreo(e.target.value)} />
          </Campo>
          <Mensaje error={errorCorreo} />
          <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={ocupado !== null || !correo.trim()}>
            Cambiar correo
          </button>
        </form>
      </Seccion>

      <Seccion
        titulo="Contraseña"
        descripcion="Al cambiarla se cierran todas tus sesiones, también esta, y vuelves a entrar con la nueva."
      >
        <form onSubmit={cambiarContrasena} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Campo etiqueta="Contraseña nueva">
            <input style={campo} type="password" value={contrasena} autoComplete="new-password" maxLength={72} onChange={(e) => setContrasena(e.target.value)} />
          </Campo>
          <Campo etiqueta="Repite la contraseña nueva">
            <input style={campo} type="password" value={confirmacion} autoComplete="new-password" maxLength={72} onChange={(e) => setConfirmacion(e.target.value)} />
          </Campo>
          <ul className="proto-muted" style={{ margin: 0, paddingLeft: 18, fontSize: 12 }} aria-label="Reglas de la contraseña">
            <li style={{ color: reglas.hasMinLength ? '#237804' : undefined }}>Al menos 8 caracteres</li>
            <li style={{ color: reglas.hasLettersAndNumbers ? '#237804' : undefined }}>Letras y números</li>
            <li style={{ color: reglas.matches ? '#237804' : undefined }}>Las dos coinciden</li>
          </ul>
          <Mensaje error={errorContrasena} />
          <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={ocupado !== null || !contrasena}>
            Cambiar contraseña
          </button>
        </form>
      </Seccion>

      <Seccion titulo="Sesiones" descripcion="Si entraste desde otra computadora o un teléfono que ya no usas, cierra esas sesiones.">
        <button type="button" className="tbtn" style={{ alignSelf: 'flex-start' }} disabled={ocupado !== null} onClick={() => setConfirmarCierre(true)}>
          Cerrar sesión en otros dispositivos
        </button>
      </Seccion>

      <ConfirmDialog
        isOpen={confirmarCierre}
        title="Cerrar sesión en otros dispositivos"
        description="Se cerrarán todas tus sesiones menos esta. En los demás dispositivos tendrás que volver a entrar."
        confirmLabel="Cerrar las otras sesiones"
        variant="danger"
        isLoading={ocupado === 'sesiones'}
        onConfirm={cerrarOtras}
        onCancel={() => setConfirmarCierre(false)}
      />
    </div>
  );
};
