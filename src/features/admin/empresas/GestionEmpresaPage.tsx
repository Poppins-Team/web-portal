import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { CircleAlert, NotebookPen, Save, X } from 'lucide-react';
import { useMigas } from '@/hooks/useMigas';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminCompanyRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdminCompanyDetail } from '../types';
import { SECCIONES_GESTION, esSeccionGestion, type ControlSeccion, type PropsSeccion, type SeccionGestion } from './comun';
import { GestionCupos } from './GestionCupos';
import { GestionDatos } from './GestionDatos';
import { GestionPersonal } from './GestionPersonal';
import { GestionResponsables } from './GestionResponsables';
import { GestionServicios } from './GestionServicios';

const SECCIONES: Record<SeccionGestion, React.FC<PropsSeccion>> = {
  datos: GestionDatos,
  servicios: GestionServicios,
  cupos: GestionCupos,
  personal: GestionPersonal,
  responsables: GestionResponsables,
};

/**
 * M08-V12 a V16 · «Gestionar empresa» (`/admin/empresas/:id/gestion/:seccion`). Un formulario de edición por sección: lo que se escribe queda pendiente
 * (aviso «Cambios sin guardar») hasta «Guardar cambios», que pide un solo motivo (5 a 500) y hace las llamadas de la sección una por una; si una falla,
 * dice cuál y no repite las que ya salieron. Salir con cambios pendientes pide confirmación. Pide `manage_companies`; sin ella, lleva al perfil.
 */
export const GestionEmpresaPage: React.FC = () => {
  const { id = '', seccion = '' } = useParams<{ id: string; seccion: string }>();
  const puede = usePuede();
  if (!puede('manage_companies')) return <Navigate to={`/admin/empresas/${id}`} replace />;
  if (!esSeccionGestion(seccion)) return <Navigate to={`/admin/empresas/${id}/gestion/datos`} replace />;
  return <Gestion key={id} id={id} seccion={seccion} />;
};

const Gestion: React.FC<{ id: string; seccion: SeccionGestion }> = ({ id, seccion }) => {
  const navigate = useNavigate();
  const puede = usePuede();
  const [empresa, setEmpresa] = useState<AdminCompanyDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [pidiendoMotivo, setPidiendoMotivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const obtener = useRef<(() => ControlSeccion) | null>(null);
  const hechas = useRef(new Set<string>());
  const sinBloqueo = useRef(false);
  const sucioRef = useRef(false);
  sucioRef.current = sucio;

  const cargar = useCallback(async () => {
    try {
      setEmpresa(await adminCompanyRepo.getById(id));
      setErrorCarga(null);
    } catch (err) {
      setErrorCarga(err);
    }
  }, [id]);
  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Cambiar de sección empieza de cero: lo pendiente de la anterior se descartó (o se guardó) antes de llegar aquí.
  useEffect(() => {
    setSucio(false);
    setError(null);
    hechas.current.clear();
  }, [seccion]);

  const nombreSeccion = SECCIONES_GESTION.find((s) => s.clave === seccion)?.etiqueta ?? '';
  const migas = useMemo(
    () =>
      empresa
        ? [
            { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
            { etiqueta: 'Empresas', ruta: '/admin/empresas' },
            { etiqueta: empresa.name, ruta: `/admin/empresas/${id}` },
            { etiqueta: nombreSeccion },
          ]
        : null,
    [empresa, id, nombreSeccion]
  );
  useMigas(migas);
  useEncabezadoPropio();

  const bloqueo = useBlocker(() => sucioRef.current && !sinBloqueo.current);
  useEffect(() => {
    if (!sucio) return;
    const avisar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [sucio]);

  const registrar = useCallback((fn: () => ControlSeccion) => {
    obtener.current = fn;
  }, []);
  const alSucio = useCallback((valor: boolean) => setSucio(valor), []);

  if (errorCarga || (!empresa && errorCarga !== null)) {
    return <ErrorDetalle error={errorCarga} entidad="Empresa" onRetry={() => void cargar()} onBack={() => navigate('/admin/empresas')} backLabel="Volver a Empresas" />;
  }
  if (!empresa) return <EsqueletoPagina tipo="perfil" />;

  const volver = `/admin/empresas/${id}`;
  const Seccion = SECCIONES[seccion];

  const pedirGuardar = () => {
    const control = obtener.current?.();
    if (!control) return;
    const problema = control.validar();
    if (problema) {
      showToast(problema, 'error');
      return;
    }
    setError(null);
    setPidiendoMotivo(true);
  };

  const guardar = async (motivo: string) => {
    setPidiendoMotivo(false);
    const control = obtener.current?.();
    if (!control) return;
    setGuardando(true);
    setError(null);
    try {
      for (const op of control.operaciones(motivo)) {
        if (hechas.current.has(op.clave)) continue;
        try {
          await op.ejecutar();
        } catch (err) {
          throw new Error(`${op.texto}: ${getErrorMessage(err, 'no se pudo guardar.')}`);
        }
        hechas.current.add(op.clave);
      }
      hechas.current.clear();
      sinBloqueo.current = true;
      showToast(`Guardamos los cambios de ${empresa.name}. Quedó en la bitácora.`, 'success');
      navigate(puede('view_audit_log') ? `${volver}?tab=historial` : volver);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="ehead">
        <div>
          <h2>Gestionar empresa</h2>
          <div className="s">
            {empresa.name} · RNC {empresa.rnc} · Cada cambio pide un motivo y queda en la bitácora
          </div>
        </div>
        <div className="r">
          <span className={cn('dirty', sucio && 'on')} id="dirty">
            Cambios sin guardar
          </span>
          <Link className="btn" to={volver} data-act="cancel-edit">
            <X className="i14" />
            Cancelar
          </Link>
          <button type="button" className="btn wine" id="savebtn" disabled={!sucio || guardando} onClick={pedirGuardar}>
            <Save className="i14" />
            Guardar cambios
          </button>
        </div>
      </div>

      {error && (
        <div className="ferr" role="alert" style={{ marginBottom: 12 }}>
          <CircleAlert className="i14" />
          {error}
        </div>
      )}

      <nav className="segnav" aria-label="Secciones de la empresa">
        {SECCIONES_GESTION.map((s) => (
          <Link key={s.clave} to={`${volver}/gestion/${s.clave}`} className={s.clave === seccion ? 'on' : undefined} aria-current={s.clave === seccion ? 'page' : undefined}>
            <s.icono className="i14" />
            {s.etiqueta}
          </Link>
        ))}
      </nav>

      <form className="edit-form" onSubmit={(e) => e.preventDefault()} noValidate>
        <Seccion key={seccion} empresa={empresa} recargarEmpresa={() => void cargar()} registrar={registrar} alSucio={alSucio} />
      </form>

      <PedirMotivo isOpen={pidiendoMotivo} accion={`Vas a guardar cambios en «${nombreSeccion}» de ${empresa.name}`} onGuardar={(m) => void guardar(m)} onCancelar={() => setPidiendoMotivo(false)} />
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

export default GestionEmpresaPage;
