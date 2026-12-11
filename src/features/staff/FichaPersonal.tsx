import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { esCancelado } from '@/repositories';
import { TIPOS_FOTO } from '@/repositories/staffRepository';
import { useEnBackoffice, useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import type { CatalogService, CompanyZone, StaffAvailability, StaffChanges, StaffDetail, StaffSchedule } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { STAFF_STATUS_BADGE, STAFF_STATUS_LABELS } from '@/utils/metrics';
import { formatDateDO } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { validatePasswordRules, ACCOUNT_TEXTS } from '@/features/account/passwordUtils';
import type { AccionCuenta } from './DialogoCuentaPersonal';
import { mensajePersonal } from './conflictos';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DISPONIBILIDAD: Record<StaffAvailability, string> = {
  disponible: 'Disponible',
  no_disponible: 'No disponible',
  vacaciones: 'De vacaciones',
};

const campo: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 10,
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: 12.5,
};
const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section aria-label={titulo} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
      <h3 style={{ margin: 0, fontSize: 13, color: 'var(--wine)' }}>{titulo}</h3>
      {children}
    </section>
  );
}

const mismoHorario = (a: StaffSchedule[], b: StaffSchedule[]) => JSON.stringify(a) === JSON.stringify(b);
const mismasCategorias = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();

interface Props {
  id: string;
  soloLectura: boolean;
  /** La lista debe recargarse (cambió algo visible en ella). */
  alCambiar: () => void;
  /** Pide al padre abrir el diálogo de suspender, reactivar o eliminar. */
  alPedirAccion: (accion: AccionCuenta, persona: StaffDetail) => void;
}

/**
 * X5 (WEB-010, TRANS-012, MOB-003) · Ficha del personal: foto, datos de trabajo (`PATCH /empresa/personal/{id}`),
 * acceso a la app (`PATCH …/credenciales`), verificación con reenvío de documentos y estado de la cuenta.
 *
 * Y5: la misma ficha en el backoffice (`/admin/personal/{id}`, con motivo en cada escritura). Ahí no salen el acceso a
 * la app ni las acciones de la cuenta: esas siguen en Cuentas.
 */
export const FichaPersonal: React.FC<Props> = ({ id, soloLectura, alCambiar, alPedirAccion }) => {
  const { personal: staffRepository, empresa: companyRepository, catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const [ficha, setFicha] = useState<StaffDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [zonas, setZonas] = useState<CompanyZone[]>([]);
  const [categorias, setCategorias] = useState<CatalogService[]>([]);
  const [ocupado, setOcupado] = useState<null | 'foto' | 'datos' | 'acceso' | 'documentos'>(null);
  const archivoFoto = useRef<HTMLInputElement>(null);

  // Datos de trabajo
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [idZona, setIdZona] = useState('');
  const [disponibilidad, setDisponibilidad] = useState<StaffAvailability>('disponible');
  const [idsCategorias, setIdsCategorias] = useState<string[]>([]);
  const [horario, setHorario] = useState<StaffSchedule[]>([]);
  const [errorDatos, setErrorDatos] = useState<string | null>(null);

  // Acceso a la app
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [errorAcceso, setErrorAcceso] = useState<string | null>(null);

  // Documentos
  const [cedula, setCedula] = useState<File | null>(null);
  const [antecedentes, setAntecedentes] = useState<File | null>(null);
  const [errorDocumentos, setErrorDocumentos] = useState<string | null>(null);

  const tomar = (d: StaffDetail) => {
    setFicha(d);
    setNombres(d.firstName);
    setApellidos(d.lastName);
    setIdZona(d.zoneId);
    setDisponibilidad(d.availability);
    setIdsCategorias(d.categoryIds);
    setHorario(d.schedule);
  };

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [d, z, c] = await Promise.all([staffRepository.getById(id), companyRepository.listZones(), catalogRepository.list()]);
      tomar(d);
      setZonas(z);
      setCategorias(c);
    } catch (err) {
      setError(err);
    }
  }, [id, staffRepository, companyRepository, catalogRepository]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  if (error) return <ErrorState message={getErrorMessage(error, 'No se pudo cargar la ficha.')} onRetry={cargar} />;
  if (!ficha) return <LoadingSkeleton rows={5} />;

  const subirFoto = async (archivo: File | undefined) => {
    if (!archivo) return;
    setOcupado('foto');
    try {
      tomar(await staffRepository.uploadPhoto(ficha.id, archivo));
      showToast('Guardamos la foto.', 'success');
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) showToast(getErrorMessage(err, 'No se pudo subir la foto.'), 'error');
    } finally {
      setOcupado(null);
      if (archivoFoto.current) archivoFoto.current.value = '';
    }
  };

  const guardarDatos = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDatos(null);
    if (!nombres.trim() || !apellidos.trim()) return setErrorDatos('Escribe nombres y apellidos.');
    if (idsCategorias.length === 0) return setErrorDatos('Elige al menos un servicio que atiende.');
    if (horario.some((h) => h.end <= h.start)) return setErrorDatos('En cada horario, la hora de fin debe ser posterior a la de inicio.');
    const cambios: StaffChanges = {};
    if (nombres.trim() !== ficha.firstName) cambios.firstName = nombres;
    if (apellidos.trim() !== ficha.lastName) cambios.lastName = apellidos;
    if (idZona !== ficha.zoneId) cambios.zoneId = idZona;
    if (disponibilidad !== ficha.availability) cambios.availability = disponibilidad;
    if (!mismasCategorias(idsCategorias, ficha.categoryIds)) cambios.categoryIds = idsCategorias;
    if (!mismoHorario(horario, ficha.schedule)) cambios.schedule = horario;
    if (Object.keys(cambios).length === 0) {
      showToast('No hay cambios que guardar.', 'info');
      return;
    }
    setOcupado('datos');
    try {
      tomar(await staffRepository.update(ficha.id, cambios));
      showToast('Guardamos los datos.', 'success');
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) setErrorDatos(mensajePersonal(err, 'No se pudieron guardar los datos.'));
    } finally {
      setOcupado(null);
    }
  };

  const guardarAcceso = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAcceso(null);
    const cambios: { email?: string; password?: string } = {};
    if (correo.trim()) cambios.email = correo;
    if (contrasena) {
      const reglas = validatePasswordRules(contrasena, contrasena);
      if (!reglas.hasMinLength || !reglas.hasLettersAndNumbers) return setErrorAcceso(ACCOUNT_TEXTS.weakPassword);
      cambios.password = contrasena;
    }
    if (!cambios.email && !cambios.password) return setErrorAcceso('Escribe el correo o la contraseña nuevos.');
    setOcupado('acceso');
    try {
      await staffRepository.updateCredentials(ficha.id, cambios);
      setCorreo('');
      setContrasena('');
      showToast('Actualizamos el acceso a la app. Avísale a la trabajadora.', 'success');
      if (cambios.email) {
        tomar(await staffRepository.getById(ficha.id));
        alCambiar();
      }
    } catch (err) {
      setErrorAcceso(getErrorMessage(err, 'No se pudo cambiar el acceso.'));
    } finally {
      setOcupado(null);
    }
  };

  const reenviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDocumentos(null);
    if (!cedula || !antecedentes) return setErrorDocumentos('Adjunta la cédula y los antecedentes penales.');
    setOcupado('documentos');
    try {
      tomar(await staffRepository.resubmitDocuments(ficha.id, { idCard: cedula, criminalRecord: antecedentes }));
      setCedula(null);
      setAntecedentes(null);
      showToast('Enviamos los documentos. Poppins los revisará.', 'success');
      alCambiar();
    } catch (err) {
      if (!esCancelado(err)) setErrorDocumentos(getErrorMessage(err, 'No se pudieron enviar los documentos.'));
    } finally {
      setOcupado(null);
    }
  };

  const verificaciones = [...ficha.verifications].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const ultimaRechazada = verificaciones[0]?.status === 'rechazada' ? verificaciones[0] : null;
  const iniciales = `${ficha.firstName[0] ?? ''}${ficha.lastName[0] ?? ''}`.toUpperCase();
  const bloqueado = soloLectura || ocupado !== null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {ficha.photoUrl ? (
          <img src={ficha.photoUrl} alt={`Foto de ${ficha.name}`} style={{ width: 64, height: 64, borderRadius: 16, objectFit: 'cover', border: '1px solid var(--line)' }} />
        ) : (
          <div
            aria-label="Sin foto"
            style={{ width: 64, height: 64, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,var(--wine),var(--red))', color: '#fff', fontWeight: 700, fontSize: 20 }}
          >
            {iniciales}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div>
            <span className={`proto-badge ${STAFF_STATUS_BADGE[ficha.status]}`}>{STAFF_STATUS_LABELS[ficha.status]}</span>{' '}
            {ficha.accountStatus === 'suspendida' && <span className="proto-badge b-gray">Cuenta suspendida</span>}
          </div>
          {!soloLectura && (
            <>
              <input
                ref={archivoFoto}
                type="file"
                accept={TIPOS_FOTO.join(',')}
                aria-label="Archivo de la foto"
                style={{ display: 'none' }}
                onChange={(e) => void subirFoto(e.target.files?.[0])}
              />
              <button type="button" className="tbtn" disabled={bloqueado} onClick={() => archivoFoto.current?.click()}>
                {ocupado === 'foto' ? 'Subiendo…' : ficha.photoUrl ? 'Cambiar foto' : 'Subir foto'}
              </button>
            </>
          )}
        </div>
      </div>

      <Bloque titulo="Datos de trabajo">
        <form onSubmit={guardarDatos} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <fieldset disabled={soloLectura} style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={etiqueta}>
                Nombres
                <input style={campo} value={nombres} onChange={(e) => setNombres(e.target.value)} />
              </label>
              <label style={etiqueta}>
                Apellidos
                <input style={campo} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={etiqueta}>
                Zona
                <select style={campo} value={idZona} onChange={(e) => setIdZona(e.target.value)}>
                  {zonas.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.zone} · {z.province}
                    </option>
                  ))}
                </select>
              </label>
              <label style={etiqueta}>
                Disponibilidad
                <select style={campo} value={disponibilidad} onChange={(e) => setDisponibilidad(e.target.value as StaffAvailability)}>
                  {(Object.keys(DISPONIBILIDAD) as StaffAvailability[]).map((d) => (
                    <option key={d} value={d}>
                      {DISPONIBILIDAD[d]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div>
              <span style={{ ...etiqueta, display: 'block', marginBottom: 4 }}>Servicios que atiende</span>
              {/* Una categoría retirada solo aparece si el personal ya la tenía, para poder quitársela. */}
              {categorias.filter((c) => !c.retired || ficha.categoryIds.includes(c.id)).map((c) => (
                <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <input
                    type="checkbox"
                    checked={idsCategorias.includes(c.id)}
                    onChange={() => setIdsCategorias((a) => (a.includes(c.id) ? a.filter((x) => x !== c.id) : [...a, c.id]))}
                  />
                  {c.name}
                </label>
              ))}
            </div>
            <div>
              <span style={{ ...etiqueta, display: 'block', marginBottom: 4 }}>Horario semanal</span>
              {horario.map((h, i) => (
                <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                  <select aria-label="Día" value={h.day} style={{ ...campo, width: 'auto' }} onChange={(e) => setHorario((a) => a.map((x, j) => (j === i ? { ...x, day: Number(e.target.value) } : x)))}>
                    {DIAS.map((d, idx) => (
                      <option key={d} value={idx + 1}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input aria-label="Inicio" type="time" value={h.start} style={{ ...campo, width: 'auto' }} onChange={(e) => setHorario((a) => a.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} />
                  <input aria-label="Fin" type="time" value={h.end} style={{ ...campo, width: 'auto' }} onChange={(e) => setHorario((a) => a.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} />
                  <button type="button" className="tbtn" aria-label="Quitar horario" onClick={() => setHorario((a) => a.filter((_, j) => j !== i))}>
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" className="tbtn" onClick={() => setHorario((a) => [...a, { day: 1, start: '08:00', end: '17:00' }])}>
                + Agregar horario
              </button>
            </div>
          </fieldset>
          {errorDatos && (
            <div role="alert" style={{ color: '#a8071a' }}>
              {errorDatos}
            </div>
          )}
          {!soloLectura && (
            <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={bloqueado}>
              Guardar datos
            </button>
          )}
        </form>
      </Bloque>

      {!soloLectura && !enBackoffice && (
        <Bloque titulo="Acceso a la app">
          <form onSubmit={guardarAcceso} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="proto-muted">Hoy entra con {ficha.email}.</div>
            <label style={etiqueta}>
              Correo nuevo
              <input style={campo} type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
            </label>
            <label style={etiqueta}>
              Contraseña nueva
              <input style={campo} type="password" autoComplete="new-password" value={contrasena} maxLength={72} onChange={(e) => setContrasena(e.target.value)} />
            </label>
            <div className="proto-muted">Al menos 8 caracteres, con letras y números.</div>
            {errorAcceso && (
              <div role="alert" style={{ color: '#a8071a' }}>
                {errorAcceso}
              </div>
            )}
            <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={bloqueado}>
              Cambiar acceso
            </button>
          </form>
        </Bloque>
      )}

      <Bloque titulo="Verificación">
        {ultimaRechazada && (
          <div role="status" style={{ background: '#fff0f2', border: '1px solid #f2b8c2', borderRadius: 10, padding: '8px 12px', color: '#720026' }}>
            <strong>Poppins rechazó los documentos.</strong> Observaciones: {ultimaRechazada.notes ?? 'Sin observaciones.'}
          </div>
        )}
        {verificaciones.length === 0 ? (
          <div className="proto-muted">Sin envíos registrados.</div>
        ) : (
          verificaciones.map((v) => (
            <div key={v.id} data-testid="verificacion" style={{ padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 10 }}>
              <span className={`proto-badge ${STAFF_STATUS_BADGE[v.status]}`}>{STAFF_STATUS_LABELS[v.status]}</span>{' '}
              <span className="proto-muted">Enviada el {formatDateDO(v.sentAt)}</span>
              {v.notes && <div style={{ marginTop: 4 }}>Observaciones: {v.notes}</div>}
            </div>
          ))
        )}
        {!soloLectura && ficha.status !== 'aprobada' && (
          <form onSubmit={reenviar} aria-label={verificaciones.length === 0 ? 'Subir documentos del personal' : 'Reenviar documentos del personal'} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={etiqueta}>
              Cédula de identidad
              <input type="file" accept=".pdf,image/jpeg,image/png" onChange={(e) => setCedula(e.target.files?.[0] ?? null)} />
            </label>
            <label style={etiqueta}>
              Antecedentes penales
              <input type="file" accept=".pdf,image/jpeg,image/png" onChange={(e) => setAntecedentes(e.target.files?.[0] ?? null)} />
            </label>
            {errorDocumentos && (
              <div role="alert" style={{ color: '#a8071a' }}>
                {errorDocumentos}
              </div>
            )}
            <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={bloqueado || !cedula || !antecedentes}>
              {ocupado === 'documentos' ? 'Enviando…' : verificaciones.length === 0 ? 'Subir documentos' : 'Reenviar documentos'}
            </button>
          </form>
        )}
      </Bloque>

      {enBackoffice && (
        <div className="proto-muted">
          Suspender, reactivar, eliminar o cambiar el acceso a la app se hace desde Cuentas.{' '}
          <Link to={`/admin/usuarios?id=personal.${ficha.id}`}>Abrir la cuenta</Link>
        </div>
      )}

      {!soloLectura && !enBackoffice && (
        <Bloque titulo="Cuenta">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="tbtn" disabled={bloqueado} onClick={() => alPedirAccion(ficha.accountStatus === 'suspendida' ? 'reactivar' : 'suspender', ficha)}>
              {ficha.accountStatus === 'suspendida' ? 'Reactivar cuenta' : 'Suspender cuenta'}
            </button>
            <button type="button" className="tbtn dg" disabled={bloqueado} onClick={() => alPedirAccion('eliminar', ficha)}>
              Eliminar
            </button>
          </div>
        </Bloque>
      )}
    </div>
  );
};
