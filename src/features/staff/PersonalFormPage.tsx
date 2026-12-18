import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useBlocker, useNavigate, useParams } from 'react-router-dom';
import {
  CalendarClock,
  CircleAlert,
  FolderUp,
  Camera,
  Clock,
  FileText,
  NotebookPen,
  Plus,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { CatalogService, CompanyZone, StaffAvailability, StaffChanges, StaffDetail, StaffSchedule } from '@/types';
import { esCancelado } from '@/repositories';
import { TIPOS_FOTO } from '@/repositories/staffRepository';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { VERSION_POLITICA } from '@/config/politica';
import { useAuthStore } from '@/store/authStore';
import { useMigas } from '@/hooks/useMigas';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { cn } from '@/utils/cn';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { useRepositoriosEmpresa, useSoloLecturaPersonal } from '@/features/company-profile/repositoriosEmpresa';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { ErrorState } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { AYUDA_ARCHIVO, DIAS, DISPONIBILIDAD, PATRON_CLAVE, PATRON_CORREO, zonaTexto } from './comun';
import { mensajePersonal } from './conflictos';

/** Un bloque del horario con su llave, para que borrar uno del medio no mueva los campos de los demás. */
interface Bloque extends StaffSchedule {
  llave: number;
}

type Errores = Partial<Record<'nombres' | 'apellidos' | 'zona' | 'correo' | 'clave' | 'servicios' | 'horario' | 'documentos', boolean>>;

const MAX_BLOQUES: number = RESTRICCIONES['PATCH /empresa/personal/{id}'].campos.horarios.maxElementos;
const BLOQUE_NUEVO: StaffSchedule = { day: 1, start: '08:00', end: '17:00' };

const mismoHorario = (a: StaffSchedule[], b: StaffSchedule[]) => JSON.stringify(a) === JSON.stringify(b);
const mismasCategorias = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();

/**
 * M06-V08 y M06-V12 · «Agregar personal» (`/empresa/personal/nuevo`, `POST /empresa/personal`) y «Editar ficha»
 * (`/empresa/personal/:id/editar`, `PATCH /empresa/personal/{id}` y, si se eligió, la foto). Es una página, no un panel:
 * «Guardar cambios» se activa cuando algo cambia y, con cambios sin guardar, salir de la pantalla (menú, «Cancelar»,
 * atrás o cerrar la pestaña) pide confirmación. El alta sube cédula y antecedentes y registra la política vigente.
 */
export const PersonalFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const soloLectura = useSoloLecturaPersonal();
  if (soloLectura) return <Navigate to={id ? `/empresa/personal/${id}` : '/empresa/personal'} replace />;
  return <Formulario idPersonal={id ?? null} />;
};

const Formulario: React.FC<{ idPersonal: string | null }> = ({ idPersonal }) => {
  const navigate = useNavigate();
  const { personal, empresa, catalogo } = useRepositoriosEmpresa();
  const versionPolitica = useAuthStore((s) => s.user?.versionPoliticaVigente) ?? VERSION_POLITICA;
  const nuevo = idPersonal === null;

  const [ficha, setFicha] = useState<StaffDetail | null>(null);
  const [zonas, setZonas] = useState<CompanyZone[] | null>(null);
  const [servicios, setServicios] = useState<CatalogService[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);

  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [disponibilidad, setDisponibilidad] = useState<StaffAvailability>('disponible');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [categorias, setCategorias] = useState<string[]>([]);
  const [horario, setHorario] = useState<Bloque[]>([]);
  const [cedula, setCedula] = useState<File | null>(null);
  const [antecedentes, setAntecedentes] = useState<File | null>(null);
  const [foto, setFoto] = useState<File | null>(null);

  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const llaves = useRef(0);
  const nuevaLlave = () => ++llaves.current;

  const cargar = useCallback(async () => {
    setErrorCarga(null);
    try {
      const [z, c, f] = await Promise.all([empresa.listZones(), catalogo.list(), idPersonal ? personal.getById(idPersonal) : Promise.resolve(null)]);
      setZonas(z);
      setServicios(c);
      setFicha(f);
      if (f) {
        setNombres(f.firstName);
        setApellidos(f.lastName);
        setZonaId(f.zoneId);
        setDisponibilidad(f.availability);
        setCategorias(f.categoryIds);
        setHorario(f.schedule.map((h) => ({ ...h, llave: nuevaLlave() })));
      } else {
        setZonaId(z[0]?.id ?? '');
        setHorario([{ ...BLOQUE_NUEVO, llave: nuevaLlave() }]);
      }
    } catch (err) {
      setErrorCarga(err);
    }
  }, [empresa, catalogo, personal, idPersonal]);
  useEffect(() => {
    void cargar();
  }, [cargar]);

  const migas = useMemo(
    () =>
      nuevo
        ? [{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Personal', ruta: '/empresa/personal' }, { etiqueta: 'Agregar personal' }]
        : [
            { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
            { etiqueta: 'Personal', ruta: '/empresa/personal' },
            {
              etiqueta: ficha?.name ?? '…',
              ruta: `/empresa/personal/${idPersonal}`,
            },
            { etiqueta: 'Editar' },
          ],
    [nuevo, ficha?.name, idPersonal]
  );
  useMigas(migas);
  useEncabezadoPropio();

  // Salir con cambios sin guardar pide confirmación: desde dentro de la app (bloqueo del router) y al cerrar la pestaña.
  const bloqueo = useBlocker(sucio && !guardando);
  useEffect(() => {
    if (!sucio) return;
    const avisar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [sucio]);

  if (errorCarga) {
    const volver = idPersonal ? `/empresa/personal/${idPersonal}` : '/empresa/personal';
    return idPersonal ? (
      <ErrorDetalle
        error={errorCarga}
        entidad="Persona"
        onRetry={() => void cargar()}
        onBack={() => navigate(volver)}
        backLabel="Volver a la ficha"
      />
    ) : (
      <section className="card">
        <ErrorState message={getErrorMessage(errorCarga, 'No fue posible cargar el formulario.')} onRetry={() => void cargar()} />
      </section>
    );
  }
  if (!zonas || !servicios || (idPersonal && !ficha)) return <EsqueletoPagina tipo="perfil" />;

  const cambio =
    <T,>(poner: (v: T) => void) =>
    (v: T) => {
      poner(v);
      setSucio(true);
    };

  // Una categoría retirada solo se ofrece si la persona ya la tenía, para poder quitársela.
  const opcionesServicio = servicios.filter((s) => !s.retired || categorias.includes(s.id));
  const alternar = (sid: string) => cambio(setCategorias)(categorias.includes(sid) ? categorias.filter((x) => x !== sid) : [...categorias, sid]);
  const cambiarBloque = (llave: number, parte: Partial<StaffSchedule>) =>
    cambio(setHorario)(horario.map((b) => (b.llave === llave ? { ...b, ...parte } : b)));

  const validar = (): Errores => {
    const e: Errores = {};
    if (!nombres.trim()) e.nombres = true;
    if (!apellidos.trim()) e.apellidos = true;
    if (!zonaId) e.zona = true;
    if (categorias.length === 0) e.servicios = true;
    if (horario.some((b) => !b.start || !b.end || b.end <= b.start)) e.horario = true;
    if (nuevo) {
      if (!PATRON_CORREO.test(correo.trim())) e.correo = true;
      if (!PATRON_CLAVE.test(clave)) e.clave = true;
      if (!cedula || !antecedentes) e.documentos = true;
    }
    return e;
  };

  const guardar = async () => {
    setErrorApi(null);
    const problemas = validar();
    setErrores(problemas);
    if (Object.keys(problemas).length > 0) {
      showToast('Revisa los campos marcados.', 'error');
      setTimeout(() => document.querySelector<HTMLElement>('.inp.err, .ferr:not([hidden])')?.focus?.(), 0);
      return;
    }
    const horarioLimpio: StaffSchedule[] = horario.map(({ day, start, end }) => ({ day, start, end }));
    setGuardando(true);
    try {
      if (nuevo) {
        const { personal: creada } = await personal.create({
          firstName: nombres.trim(),
          lastName: apellidos.trim(),
          email: correo.trim(),
          password: clave,
          zoneId: zonaId,
          categoryIds: categorias,
          schedule: horarioLimpio,
          policyVersion: versionPolitica,
          idCard: cedula,
          criminalRecord: antecedentes,
        });
        setSucio(false);
        showToast('Agregamos a la persona. Queda pendiente de verificación.', 'success');
        navigate(`/empresa/personal/${creada.id}`);
        return;
      }
      if (!ficha) return;
      const cambios: StaffChanges = {};
      if (nombres.trim() !== ficha.firstName) cambios.firstName = nombres.trim();
      if (apellidos.trim() !== ficha.lastName) cambios.lastName = apellidos.trim();
      if (zonaId !== ficha.zoneId) cambios.zoneId = zonaId;
      if (disponibilidad !== ficha.availability) cambios.availability = disponibilidad;
      if (!mismasCategorias(categorias, ficha.categoryIds)) cambios.categoryIds = categorias;
      if (!mismoHorario(horarioLimpio, ficha.schedule)) cambios.schedule = horarioLimpio;
      if (Object.keys(cambios).length === 0 && !foto) {
        setSucio(false);
        showToast('No hay cambios que guardar.', 'info');
        return;
      }
      if (Object.keys(cambios).length > 0) await personal.update(ficha.id, cambios);
      let fotoFallida = false;
      if (foto) {
        try {
          await personal.uploadPhoto(ficha.id, foto);
        } catch (err) {
          if (esCancelado(err)) return;
          fotoFallida = true;
          showToast(`Guardamos los datos, pero no se pudo subir la foto. ${getErrorMessage(err, '')}`.trim(), 'error');
        }
      }
      setSucio(false);
      if (!fotoFallida) showToast('Guardamos los datos.', 'success');
      navigate(`/empresa/personal/${ficha.id}`);
    } catch (err) {
      if (!esCancelado(err)) setErrorApi(mensajePersonal(err, nuevo ? 'No se pudo agregar a la persona.' : 'No se pudieron guardar los datos.'));
    } finally {
      setGuardando(false);
    }
  };

  const nombreCompleto = ficha?.name ?? '';
  const volver = idPersonal ? `/empresa/personal/${idPersonal}` : '/empresa/personal';
  const inicialesFicha = iniciales(nombreCompleto || `${nombres} ${apellidos}`);

  return (
    <>
      <div className="ehead">
        <div>
          <h2>{nuevo ? 'Agregar personal' : 'Editar ficha'}</h2>
          <div className="s">
            {nuevo ? 'Queda pendiente de verificación hasta que Poppins revise sus documentos' : `${nombreCompleto} · Personal de limpieza`}
          </div>
        </div>
        <div className="r">
          <span className={cn('dirty', sucio && 'on')}>Cambios sin guardar</span>
          <Link className="btn" to={volver} data-act="cancel-edit">
            <X className="i14" />
            Cancelar
          </Link>
          <button type="button" className="btn wine" disabled={!sucio || guardando} onClick={() => void guardar()}>
            <Save className="i14" />
            Guardar cambios
          </button>
        </div>
      </div>

      {errorApi && (
        <div className="ferr" role="alert" style={{ marginBottom: 12 }}>
          <CircleAlert className="i14" />
          {errorApi}
        </div>
      )}

      <form className="edit-form" onSubmit={(e) => e.preventDefault()} noValidate>
        <div className="grid2">
          <section className="ecard">
            <div className="eh">
              <span className="ico">
                <User />
              </span>
              <h3>Datos de trabajo</h3>
            </div>
            <div className="eb">
              <div className="frow">
                <div className="field">
                  <label htmlFor="pf-nombres">
                    Nombres <span className="req">*</span>
                  </label>
                  <input
                    id="pf-nombres"
                    className={cn('inp', errores.nombres && 'err')}
                    name="nombres"
                    maxLength={100}
                    value={nombres}
                    onChange={(e) => cambio(setNombres)(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="pf-apellidos">
                    Apellidos <span className="req">*</span>
                  </label>
                  <input
                    id="pf-apellidos"
                    className={cn('inp', errores.apellidos && 'err')}
                    name="apellidos"
                    maxLength={100}
                    value={apellidos}
                    onChange={(e) => cambio(setApellidos)(e.target.value)}
                  />
                </div>
              </div>
              {nuevo ? (
                <div className="field">
                  <label htmlFor="pf-zona">
                    Zona <span className="req">*</span>
                  </label>
                  <select
                    id="pf-zona"
                    className={cn('inp', errores.zona && 'err')}
                    name="zona"
                    value={zonaId}
                    onChange={(e) => cambio(setZonaId)(e.target.value)}
                  >
                    {zonas.map((z) => (
                      <option key={z.id} value={z.id}>
                        {zonaTexto(z)}
                      </option>
                    ))}
                  </select>
                  <span className="help">Recibe reservas de hogares en esta zona.</span>
                </div>
              ) : (
                <>
                  <div className="frow">
                    <div className="field">
                      <label htmlFor="pf-zona">
                        Zona <span className="req">*</span>
                      </label>
                      <select
                        id="pf-zona"
                        className={cn('inp', errores.zona && 'err')}
                        name="zona"
                        value={zonaId}
                        onChange={(e) => cambio(setZonaId)(e.target.value)}
                      >
                        {zonas.map((z) => (
                          <option key={z.id} value={z.id}>
                            {zonaTexto(z)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="pf-disp">Disponibilidad</label>
                      <select
                        id="pf-disp"
                        className="inp"
                        name="disp"
                        value={disponibilidad}
                        onChange={(e) => cambio(setDisponibilidad)(e.target.value as StaffAvailability)}
                      >
                        {(Object.entries(DISPONIBILIDAD) as Array<[StaffAvailability, string]>).map(([valor, etiqueta]) => (
                          <option key={valor} value={valor}>
                            {etiqueta}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="pf-correo-actual">
                      Correo de la app <span className="hint">se cambia en Acceso y cuenta</span>
                    </label>
                    <input id="pf-correo-actual" className="inp" value={ficha?.email ?? ''} readOnly />
                  </div>
                </>
              )}
            </div>
          </section>

          {nuevo ? (
            <section className="ecard">
              <div className="eh">
                <span className="ico">
                  <Smartphone />
                </span>
                <h3>Acceso a la app</h3>
              </div>
              <div className="eb">
                <div className="field">
                  <label htmlFor="pf-correo">
                    Correo <span className="req">*</span>
                  </label>
                  <input
                    id="pf-correo"
                    className={cn('inp', errores.correo && 'err')}
                    name="correo"
                    type="email"
                    placeholder="nombre@correo.com"
                    autoComplete="off"
                    value={correo}
                    onChange={(e) => cambio(setCorreo)(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="pf-clave">
                    Contraseña inicial <span className="req">*</span>
                  </label>
                  <input
                    id="pf-clave"
                    className={cn('inp', errores.clave && 'err')}
                    name="clave"
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    value={clave}
                    onChange={(e) => cambio(setClave)(e.target.value)}
                  />
                  <span className="help">Al menos 8 caracteres, con letras y números. Compártela por un medio seguro.</span>
                </div>
                <p className="note" style={{ margin: 0 }}>
                  <ShieldCheck />
                  <span>Al guardar se registra que aceptó la política de privacidad vigente.</span>
                </p>
              </div>
            </section>
          ) : (
            <section className="ecard">
              <div className="eh">
                <span className="ico">
                  <Camera />
                </span>
                <h3>Foto</h3>
              </div>
              <div className="eb">
                <div className="logo-up">
                  <div
                    className="lg"
                    style={{
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg,var(--coral),var(--red))',
                      overflow: 'hidden',
                    }}
                  >
                    {ficha?.photoUrl ? (
                      <img
                        src={ficha.photoUrl}
                        alt=""
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    ) : (
                      inicialesFicha
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{ficha?.photoUrl ? 'Foto actual' : 'Sin foto'}</div>
                    <div className="help">Los hogares ven esta foto cuando se les asigna la reserva. JPG o PNG, hasta 5 MB.</div>
                    <div style={{ marginTop: 8 }}>
                      <SelectorArchivo name="foto" accept={TIPOS_FOTO.join(',')} etiqueta="Subir foto" onElegir={(f) => cambio(setFoto)(f)} />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="ecard span2">
            <div className="eh">
              <span className="ico">
                <Sparkles />
              </span>
              <h3>Servicios que atiende</h3>
              <span className="r">
                {categorias.length} de {opcionesServicio.length}
              </span>
            </div>
            <div className="eb">
              <div className="checks">
                {opcionesServicio.map((s) => (
                  <label className={cn('ck', categorias.includes(s.id) && 'on')} key={s.id}>
                    <input type="checkbox" name="cat" value={s.id} checked={categorias.includes(s.id)} onChange={() => alternar(s.id)} />
                    <span>
                      <span className="t">{s.name}</span>
                      <br />
                      <span className="s">{s.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="ferr" hidden={!errores.servicios}>
                <CircleAlert className="i14" />
                Elige al menos un servicio que atiende.
              </div>
            </div>
          </section>

          <section className="ecard span2">
            <div className="eh">
              <span className="ico">
                <Clock />
              </span>
              <h3>Horario semanal</h3>
              <span className="r">{horario.length === 1 ? '1 bloque' : `${horario.length} bloques`}</span>
            </div>
            <div className="eb">
              <div id="sched" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {horario.map((b, i) => (
                  <div className="item" key={b.llave}>
                    <div className="it">
                      <CalendarClock className="i14" />
                      Horario {i + 1}
                      <span className="r">
                        <button type="button" className="xbtn" onClick={() => cambio(setHorario)(horario.filter((x) => x.llave !== b.llave))}>
                          <X />
                          Eliminar
                        </button>
                      </span>
                    </div>
                    <div className="frow c3">
                      <div className="field">
                        <label htmlFor={`pf-dia-${b.llave}`}>Día</label>
                        <select
                          id={`pf-dia-${b.llave}`}
                          className="inp"
                          name="dia"
                          value={b.day}
                          onChange={(e) =>
                            cambiarBloque(b.llave, {
                              day: Number(e.target.value),
                            })
                          }
                        >
                          {DIAS.map((d, j) => (
                            <option key={d} value={j + 1}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor={`pf-ini-${b.llave}`}>Inicio</label>
                        <input
                          id={`pf-ini-${b.llave}`}
                          className={cn('inp', errores.horario && b.end <= b.start && 'err')}
                          type="time"
                          name="ini"
                          value={b.start}
                          onChange={(e) => cambiarBloque(b.llave, { start: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`pf-fin-${b.llave}`}>Fin</label>
                        <input
                          id={`pf-fin-${b.llave}`}
                          className={cn('inp', errores.horario && b.end <= b.start && 'err')}
                          type="time"
                          name="fin"
                          value={b.end}
                          onChange={(e) => cambiarBloque(b.llave, { end: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="ferr" hidden={!errores.horario}>
                <CircleAlert className="i14" />
                En cada horario, la hora de fin debe ser posterior a la de inicio.
              </div>
              {horario.length < MAX_BLOQUES && (
                <button type="button" className="addbtn" onClick={() => cambio(setHorario)([...horario, { ...BLOQUE_NUEVO, llave: nuevaLlave() }])}>
                  <Plus className="i14" />
                  Agregar horario
                </button>
              )}
            </div>
          </section>

          {nuevo && (
            <section className="ecard span2">
              <div className="eh">
                <span className="ico">
                  <FolderUp />
                </span>
                <h3>Documentos para la verificación</h3>
              </div>
              <div className="eb">
                {(
                  [
                    ['Cédula de identidad', cedula, setCedula],
                    ['Antecedentes penales', antecedentes, setAntecedentes],
                  ] as const
                ).map(([titulo, archivo, fijar]) => (
                  <div className="drop" key={titulo}>
                    <span className="fi">
                      <FileText />
                    </span>
                    <div>
                      <div className="n">{titulo}</div>
                      <div className="s">{AYUDA_ARCHIVO}</div>
                    </div>
                    <div className="r">
                      <SelectorArchivo name={titulo} className={cn(errores.documentos && !archivo && 'err')} onElegir={(f) => cambio(fijar)(f)} />
                    </div>
                  </div>
                ))}
                <div className="ferr" hidden={!errores.documentos}>
                  <CircleAlert className="i14" />
                  Sube la cédula y los antecedentes penales.
                </div>
              </div>
            </section>
          )}
        </div>
      </form>

      <ConfirmDialog
        isOpen={bloqueo.state === 'blocked'}
        title="Tienes cambios sin guardar"
        description="Si sales ahora, se pierden los cambios que hiciste en esta pantalla."
        confirmLabel="Descartar cambios"
        cancelLabel="Seguir editando"
        variant="danger"
        icon={<NotebookPen />}
        onConfirm={() => bloqueo.state === 'blocked' && bloqueo.proceed()}
        onCancel={() => bloqueo.state === 'blocked' && bloqueo.reset()}
      />
    </>
  );
};
