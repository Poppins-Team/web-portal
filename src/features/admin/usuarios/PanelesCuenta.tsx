import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HousePlus, Info, Pencil, Shield, ShieldCheck, Sparkles, User, UserPlus } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { VERSION_POLITICA } from '@/config/politica';
import { getErrorMessage } from '@/lib/api';
import { StaffRepository } from '@/repositories/staffRepository';
import { responsablesRepository } from '@/repositories/responsablesRepository';
import { showToast } from '@/utils/toast';
import { adminCatalogRepo, adminCompanyRepo, adminHogarRepo, adminUserRepo } from '../services';
import { NIVEL_ETIQUETA } from '../niveles';
import type { AdminRole, UserAccountDetail } from '../types';
import { DESCRIPCION_NIVEL, DISPONIBILIDAD, LARGO_NOMBRE, PATRON_CLAVE, PATRON_CORREO, PATRON_TELEFONO } from './comun';

const Ayuda: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="help">{children}</span>;

/** Texto «opcional» al lado de la etiqueta (`.hint`). */
const Opcional: React.FC = () => <span className="hint">opcional</span>;

/** M07-P01 · «Nuevo hogar» (A01, `POST /admin/cuentas/hogar`). La cuenta nace sin contraseña; Auth le envía el correo para fijarla. */
export const PanelNuevoHogar: React.FC<{ alCerrar: () => void; alCrear: (cuenta: UserAccountDetail, correoEnviado: boolean) => void }> = ({ alCerrar, alCrear }) => {
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const crear = async (motivo: string): Promise<boolean> => {
    setError(null);
    setEnviando(true);
    try {
      const { cuenta, correoEnviado } = await adminHogarRepo.create({
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        correo: correo.trim(),
        ...(telefono.trim() ? { telefono: telefono.trim() } : {}),
        versionPolitica: VERSION_POLITICA,
        motivo,
      });
      alCrear(cuenta, correoEnviado);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear la cuenta.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Nuevo hogar"
      description="La cuenta nace sin contraseña: le llega un correo para crearla"
      icon={<HousePlus />}
      confirmLabel="Crear hogar"
      motivo="Ej.: Alta pedida por teléfono (TCK-0422)."
      isLoading={enviando}
      onConfirm={crear}
    >
      <div className="dsec">
        <User className="i14" />
        Datos del hogar
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="nh-nombres">Nombres</label>
          <input className="inp" id="nh-nombres" name="nom" required maxLength={LARGO_NOMBRE} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nh-apellidos">Apellidos</label>
          <input className="inp" id="nh-apellidos" name="ape" required maxLength={LARGO_NOMBRE} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="nh-correo">Correo</label>
        <input
          className="inp"
          id="nh-correo"
          name="mail"
          type="email"
          required
          data-pattern={PATRON_CORREO}
          placeholder="nombre@correo.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="nh-tel">
          Teléfono <Opcional />
        </label>
        <input className="inp" id="nh-tel" name="tel" data-pattern={PATRON_TELEFONO} placeholder="809-555-0101" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <ShieldCheck />
        <span>Se registra la aceptación de la política de privacidad vigente a nombre del hogar.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/** M07-P02 · «Nuevo administrador» (A02, `POST /admin/administradores`, solo superadmin). Nunca crea otro superadministrador. */
export const PanelNuevoAdmin: React.FC<{ alCerrar: () => void; alCrear: (cuenta: UserAccountDetail) => void }> = ({ alCerrar, alCrear }) => {
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [nivel, setNivel] = useState<Exclude<AdminRole, 'superadmin'>>('operaciones');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const crear = async (): Promise<boolean> => {
    setError(null);
    setEnviando(true);
    try {
      const cuenta = await adminUserRepo.createAdmin({
        nombres,
        apellidos,
        correo,
        contrasena: clave,
        nivel,
        versionPolitica: VERSION_POLITICA,
      });
      alCrear(cuenta);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el administrador.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Nuevo administrador"
      description="Solo el superadministrador crea administradores"
      icon={<UserPlus />}
      confirmLabel="Crear administrador"
      isLoading={enviando}
      onConfirm={crear}
    >
      <div className="dsec">
        <User className="i14" />
        Datos
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="na-nombres">Nombres</label>
          <input className="inp" id="na-nombres" name="nom" required maxLength={LARGO_NOMBRE} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="na-apellidos">Apellidos</label>
          <input className="inp" id="na-apellidos" name="ape" required maxLength={LARGO_NOMBRE} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="na-correo">Correo</label>
        <input
          className="inp"
          id="na-correo"
          name="mail"
          type="email"
          required
          data-pattern={PATRON_CORREO}
          placeholder="nombre@poppinsrd.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="na-clave">Contraseña inicial</label>
        <input
          className="inp"
          id="na-clave"
          name="pw"
          type="password"
          autoComplete="new-password"
          required
          maxLength={72}
          data-pattern={PATRON_CLAVE}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
        />
        <Ayuda>Al menos 8 caracteres, con letras y números.</Ayuda>
      </div>
      <div className="dsec">
        <Shield className="i14" />
        Nivel
      </div>
      <div className="pickl">
        {DESCRIPCION_NIVEL.map(([clave, descripcion]) => (
          <label key={clave} className={`ck${nivel === clave ? ' on' : ''}`}>
            <input type="radio" name="nivel" value={clave} checked={nivel === clave} onChange={() => setNivel(clave)} />
            <span>
              <span className="t">{NIVEL_ETIQUETA[clave]}</span>
              <br />
              <span className="s">{descripcion}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Nunca se crea otro superadministrador desde aquí. Entrará con verificación en dos pasos.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M07-P04 y M07-P06 · «Editar datos del hogar» y «Editar datos del responsable» (A09, A10): nombres, apellidos y teléfono, con motivo.
 * Hogar: `PATCH /admin/cuentas/hogar/{id}`. Responsable: `PATCH /admin/responsables/{id}`. Solo viaja lo que cambió; un teléfono vacío lo borra.
 * El correo se muestra de solo lectura: se cambia en Credenciales.
 */
export const PanelEditarCuenta: React.FC<{
  cuenta: UserAccountDetail;
  /** Con permiso para cambiar credenciales, el correo enlaza a esa pestaña. */
  enlaceCredenciales: string | null;
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ cuenta, enlaceCredenciales, alCerrar, alGuardar }) => {
  const esHogar = cuenta.role === 'hogar';
  const [nombres, setNombres] = useState(cuenta.firstNames);
  const [apellidos, setApellidos] = useState(cuenta.lastNames);
  const [telefono, setTelefono] = useState(cuenta.phone ?? '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    const cambios: { nombres?: string; apellidos?: string; telefono?: string | null } = {};
    if (nombres.trim() !== cuenta.firstNames) cambios.nombres = nombres.trim();
    if (apellidos.trim() !== cuenta.lastNames) cambios.apellidos = apellidos.trim();
    if (telefono.trim() !== (cuenta.phone ?? '')) cambios.telefono = telefono.trim() || null;
    if (Object.keys(cambios).length === 0) {
      setError('No hay cambios que guardar.');
      return false;
    }
    setEnviando(true);
    try {
      if (esHogar) await adminHogarRepo.update(cuenta.id, { ...cambios, motivo });
      else await responsablesRepository.update(cuenta.id, { ...cambios, motivo });
      showToast('Guardamos los datos. Quedó en la bitácora.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron guardar los datos.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title={esHogar ? 'Editar datos del hogar' : 'Editar datos del responsable'}
      description={`${cuenta.name} · el correo se cambia en Credenciales`}
      icon={<Pencil />}
      confirmLabel="Guardar cambios"
      motivo="Ej.: Lo pidió la empresa por el ticket TCK-0418."
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="frow">
        <div className="field">
          <label htmlFor="ec-nombres">Nombres</label>
          <input className="inp" id="ec-nombres" name="nom" required maxLength={LARGO_NOMBRE} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ec-apellidos">Apellidos</label>
          <input className="inp" id="ec-apellidos" name="ape" required maxLength={LARGO_NOMBRE} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ec-tel">
          {esHogar ? 'Teléfono principal' : 'Teléfono'} <Opcional />
        </label>
        <input className="inp" id="ec-tel" name="tel" data-pattern={PATRON_TELEFONO} placeholder="809-555-0101" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="ec-correo">Correo</label>
        <input className="inp" id="ec-correo" name="mail" readOnly value={cuenta.email} />
        {enlaceCredenciales && (
          <Ayuda>
            <Link to={enlaceCredenciales} style={{ color: '#B9481B', fontWeight: 600 }}>
              Cambiar en Credenciales
            </Link>
          </Ayuda>
        )}
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M07-P07 · «Editar ficha del personal» (A11, `PATCH /admin/personal/{id}`): nombres, zona de su empresa, disponibilidad y servicios,
 * con motivo. El horario semanal se edita en la ficha completa de la empresa.
 */
export const PanelEditarPersonal: React.FC<{
  cuenta: UserAccountDetail;
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ cuenta, alCerrar, alGuardar }) => {
  const [nombres, setNombres] = useState(cuenta.firstNames);
  const [apellidos, setApellidos] = useState(cuenta.lastNames);
  const [zona, setZona] = useState('');
  const [disponibilidad, setDisponibilidad] = useState('disponible');
  const [servicios, setServicios] = useState<string[]>([]);
  const [zonas, setZonas] = useState<Array<[string, string]>>([]);
  const [catalogo, setCatalogo] = useState<Array<{ id: string; name: string }>>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inicial, setInicial] = useState<{ zona: string; disponibilidad: string; servicios: string[] } | null>(null);

  const idEmpresa = cuenta.companyId;

  useEffect(() => {
    let vigente = true;
    void (async () => {
      try {
        const [ficha, empresa, activos] = await Promise.all([
          new StaffRepository({ tipo: 'admin', idEmpresa: idEmpresa ?? '', pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) }).getById(cuenta.id),
          idEmpresa ? adminCompanyRepo.getById(idEmpresa) : Promise.resolve(null),
          adminCatalogRepo.listActiveForFilter(),
        ]);
        if (!vigente) return;
        setZona(ficha.zoneId);
        setDisponibilidad(ficha.availability);
        setServicios(ficha.categoryIds);
        setInicial({ zona: ficha.zoneId, disponibilidad: ficha.availability, servicios: ficha.categoryIds });
        setZonas((empresa?.zones ?? []).map((z): [string, string] => [z.id, `${z.zone} · ${z.province}`]));
        setCatalogo(activos);
      } catch (err) {
        if (vigente) setErrorCarga(getErrorMessage(err, 'No se pudo cargar la ficha.'));
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, [cuenta.id, idEmpresa]);

  const alternar = (id: string) => setServicios((actual) => (actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id]));

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (servicios.length === 0) {
      showToast('Elige al menos un servicio.', 'error');
      return false;
    }
    const cambios: Parameters<StaffRepository['update']>[1] = {};
    if (nombres.trim() !== cuenta.firstNames) cambios.firstName = nombres;
    if (apellidos.trim() !== cuenta.lastNames) cambios.lastName = apellidos;
    if (zona !== inicial?.zona) cambios.zoneId = zona;
    if (disponibilidad !== inicial?.disponibilidad) cambios.availability = disponibilidad as 'disponible' | 'no_disponible' | 'vacaciones';
    if ([...servicios].sort().join() !== [...(inicial?.servicios ?? [])].sort().join()) cambios.categoryIds = servicios;
    if (Object.keys(cambios).length === 0) {
      setError('No hay cambios que guardar.');
      return false;
    }
    setEnviando(true);
    try {
      await new StaffRepository({ tipo: 'admin', idEmpresa: idEmpresa ?? '', pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) }).update(cuenta.id, cambios, motivo);
      showToast('Guardamos la ficha. Quedó en la bitácora.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar la ficha.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Editar ficha del personal"
      description={`${cuenta.name} · ${cuenta.companyName ?? ''}`}
      icon={<Pencil />}
      confirmLabel="Guardar cambios"
      motivo="Ej.: Lo pidió la empresa por el ticket TCK-0418."
      isLoading={enviando || cargando}
      onConfirm={guardar}
    >
      <div className="dsec">
        <User className="i14" />
        Datos de trabajo
      </div>
      {errorCarga && <FormError message={errorCarga} />}
      <div className="frow">
        <div className="field">
          <label htmlFor="ep-nombres">Nombres</label>
          <input className="inp" id="ep-nombres" name="nom" required maxLength={LARGO_NOMBRE} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ep-apellidos">Apellidos</label>
          <input className="inp" id="ep-apellidos" name="ape" required maxLength={LARGO_NOMBRE} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
        </div>
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ep-zona">Zona</label>
          <select className="inp" id="ep-zona" name="zona" required value={zona} onChange={(e) => setZona(e.target.value)}>
            {!zonas.some(([id]) => id === zona) && <option value={zona}>{zona ? 'Zona actual' : 'Elige una zona'}</option>}
            {zonas.map(([id, texto]) => (
              <option key={id} value={id}>
                {texto}
              </option>
            ))}
          </select>
          <Ayuda>Solo zonas de su empresa.</Ayuda>
        </div>
        <div className="field">
          <label htmlFor="ep-disp">Disponibilidad</label>
          <select className="inp" id="ep-disp" name="disp" value={disponibilidad} onChange={(e) => setDisponibilidad(e.target.value)}>
            {DISPONIBILIDAD.map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="dsec">
        <Sparkles className="i14" />
        Servicios que atiende
      </div>
      <div className="checks">
        {catalogo.map((c) => (
          <label key={c.id} className={`ck${servicios.includes(c.id) ? ' on' : ''}`}>
            <input type="checkbox" name="cat" value={c.id} checked={servicios.includes(c.id)} onChange={() => alternar(c.id)} />
            <span>
              <span className="t">{c.name}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>El horario semanal se edita en la ficha completa, en Gestionar empresa · Personal.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
