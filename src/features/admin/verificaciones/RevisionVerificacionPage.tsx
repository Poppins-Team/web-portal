import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Building2, ChevronDown, ChevronUp, CircleX, Clock, Eye, FileText, FolderOpen, History, Link2Off, Scale, ScanSearch } from 'lucide-react';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { Hero, PastillaHero } from '@/components/ui/Hero';
import { Tarjeta, ListaDatos } from '@/components/ui/Tarjeta';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { EmptyState } from '@/components/ui/EmptyState';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { VisorDocumento } from '@/components/ui/VisorDocumento';
import { ESTADO_EMPRESA, VERIFICACION } from '@/components/ui/estadosInsignia';
import { useMigas } from '@/hooks/useMigas';
import { useEncabezadoPropio } from '@/hooks/useEncabezadoPropio';
import { getErrorMessage } from '@/lib/api';
import { fechaDeReserva, fechaHoraDeReserva } from '@/features/reservas/formato';
import { iniciales } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { adminVerificationRepo } from '../services';
import { usePuede } from '../capacidades';
import { HistorialBitacora } from '../components/Detalle';
import { colorEmpresa } from '../empresas/comun';
import { COLOR_PERSONAL, EnlaceSinEmpresa, OBSERVACION_MAX, OBSERVACION_MIN, aprobarRevision, cargarRevision, etiquetaDocumentoEnvio, rechazarRevision, type Revision } from './revision';

const PASTILLA = {
  pendiente: { tono: 'warn', Icono: Clock },
  aprobada: { tono: 'ok', Icono: BadgeCheck },
  rechazada: { tono: 'bad', Icono: CircleX },
} as const;

const ICONO_HISTORIAL = { pendiente: Clock, aprobada: BadgeCheck, rechazada: CircleX } as const;

/** Un documento abierto en el visor: la URL firmada vive solo mientras el visor está abierto. */
interface DocumentoAbierto {
  nombre: string;
  descripcion: string;
  url: string;
}

const Decision: React.FC<{ revision: Revision; alDecidir: () => void }> = ({ revision, alDecidir }) => {
  const puede = usePuede();
  const [observacion, setObservacion] = useState('');
  const [invalida, setInvalida] = useState(false);
  const [trabajando, setTrabajando] = useState<'aprobar' | 'rechazar' | null>(null);
  const decidible = revision.estado === 'pendiente' && revision.vigente && puede('certify_companies');

  if (!decidible) {
    return (
      <Tarjeta titulo="Decisión" icono={<Scale />}>
        {revision.estado === 'pendiente' ? (
          <p className="note" style={{ margin: 0 }}>
            {revision.vigente
              ? 'Tu nivel de acceso no permite decidir esta verificación.'
              : 'Este envío ya no es el vigente: se enviaron documentos más recientes.'}
          </p>
        ) : (
          <ListaDatos
            filas={[
              ['Resultado', <Badge key="r" tono={VERIFICACION[revision.estado][1]}>{VERIFICACION[revision.estado][0]}</Badge>],
              ['Decidida', revision.decidida ? fechaHoraDeReserva(revision.decidida) : null],
              ['Observaciones', revision.observaciones],
            ]}
          />
        )}
      </Tarjeta>
    );
  }

  const aprobar = async () => {
    setTrabajando('aprobar');
    try {
      await aprobarRevision(revision);
      showToast(`Aprobamos la verificación de ${revision.nombre}.`, 'success');
      alDecidir();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo aprobar la verificación.'), 'error');
    } finally {
      setTrabajando(null);
    }
  };

  const rechazar = async () => {
    if (observacion.trim().length < OBSERVACION_MIN) {
      setInvalida(true);
      showToast('Escribe la observación para rechazar.', 'error');
      return;
    }
    setTrabajando('rechazar');
    try {
      await rechazarRevision(revision, observacion.trim());
      showToast(`Rechazamos la verificación de ${revision.nombre}.`, 'warning');
      alDecidir();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo rechazar la verificación.'), 'error');
    } finally {
      setTrabajando(null);
    }
  };

  return (
    <section className="ecard">
      <div className="eh">
        <span className="ico">
          <ScanSearch />
        </span>
        <h3>Decisión</h3>
      </div>
      <div className="eb">
        <div className="field">
          <label htmlFor="obsv">
            Observación del revisor <span className="hint">obligatoria para rechazar</span>
          </label>
          <textarea
            className={cn('inp', invalida && 'err')}
            id="obsv"
            placeholder="Ej.: La foto de la cédula está borrosa."
            maxLength={OBSERVACION_MAX}
            value={observacion}
            onChange={(e) => {
              setObservacion(e.target.value);
              setInvalida(false);
            }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button
            variant="wine"
            style={{ background: 'var(--ok)', borderColor: 'var(--ok)' }}
            icon={<BadgeCheck />}
            isLoading={trabajando === 'aprobar'}
            disabled={trabajando !== null}
            onClick={aprobar}
          >
            Aprobar verificación
          </Button>
          <Button variant="danger" icon={<CircleX />} isLoading={trabajando === 'rechazar'} disabled={trabajando !== null} onClick={rechazar}>
            Rechazar
          </Button>
        </div>
      </div>
    </section>
  );
};

/** Bitácora del envío, plegada: pide los eventos solo al abrirla (y solo la lee quien tenga `view_audit_log`). */
const Bitacora: React.FC<{ revision: Revision }> = ({ revision }) => {
  const [abierta, setAbierta] = useState(false);
  const esEmpresa = revision.tipo === 'empresa';
  return (
    <Tarjeta
      titulo="Bitácora"
      icono={<History />}
      derecha={
        <button type="button" className="btn sm" aria-expanded={abierta} onClick={() => setAbierta((v) => !v)}>
          {abierta ? <ChevronUp className="i14" /> : <ChevronDown className="i14" />}
          {abierta ? 'Ocultar' : 'Mostrar'}
        </button>
      }
    >
      {abierta ? (
        <HistorialBitacora entidad={esEmpresa ? 'empresa' : 'verificacion_personal'} idEntidad={esEmpresa ? revision.idEmpresa : revision.id} />
      ) : (
        <span className="faint">Quién decidió y cuándo. Se consulta al mostrarla.</span>
      )}
    </Tarjeta>
  );
};

const Cargada: React.FC<{ revision: Revision; recargar: () => void }> = ({ revision, recargar }) => {
  const puede = usePuede();
  const [abierto, setAbierto] = useState<DocumentoAbierto | null>(null);
  const esEmpresa = revision.tipo === 'empresa';
  const pastilla = PASTILLA[revision.estado];
  const enviada = fechaDeReserva(revision.enviada);

  const ver = async (id: string, tipo: string) => {
    const nombre = etiquetaDocumentoEnvio(tipo);
    try {
      const url = await adminVerificationRepo.getDocumentUrl(revision.tipo, id);
      setAbierto({ nombre, descripcion: esEmpresa ? `${revision.empresa} · expediente de verificación` : `PDF · enviado ${enviada}`, url });
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo abrir el documento.'), 'error');
    }
  };

  const primerEnvio = revision.historial.length === 0 || (esEmpresa && revision.historial.length <= 1);

  return (
    <>
      <BotonVolver ruta="/admin/verificaciones" texto="Volver a Verificaciones" />
      <Hero
        avatar={iniciales(revision.nombre)}
        colorAvatar={esEmpresa ? colorEmpresa(revision.idEmpresa) : COLOR_PERSONAL}
        titulo={revision.nombre}
        meta={[esEmpresa ? 'Verificación de empresa' : 'Verificación de personal', revision.empresa, `Enviada ${fechaHoraDeReserva(revision.enviada)}`]}
        pastilla={
          <PastillaHero tono={pastilla.tono} icono={<pastilla.Icono className="i14" />}>
            {VERIFICACION[revision.estado][0]}
          </PastillaHero>
        }
        estadisticas={[
          ['Tipo', esEmpresa ? 'Empresa' : 'Personal'],
          ['Empresa', <small key="e" style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{revision.empresa}</small>],
          ['Estado de la empresa', ESTADO_EMPRESA[revision.estadoEmpresa][0]],
          ['Documentos', revision.documentos.length],
          ['Decidida', revision.decidida ? fechaDeReserva(revision.decidida) : <small key="d">Sin decidir</small>],
        ]}
      />

      <div className="grid2" style={{ marginTop: 16 }}>
        <Tarjeta titulo="Documentos enviados" icono={<FolderOpen />}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {revision.documentos.length === 0 && <span className="faint">Este envío no trae documentos.</span>}
            {revision.documentos.map((d) => (
              <div className="drop" key={d.id}>
                <span className="fi">
                  <FileText />
                </span>
                <div>
                  <div className="n">{etiquetaDocumentoEnvio(d.type)}</div>
                  <div className="s">PDF · enviado {enviada}</div>
                </div>
                {puede('view_verification_documents') && (
                  <div className="r">
                    <button type="button" className="btn sm" onClick={() => void ver(d.id, d.type)}>
                      <Eye className="i14" />
                      Ver
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Tarjeta>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Decision revision={revision} alDecidir={recargar} />
          <Tarjeta
            titulo="Historial"
            icono={<History />}
            derecha={
              puede('view_companies') ? (
                <Link className="btn sm" to={`/admin/empresas/${revision.idEmpresa}`}>
                  <Building2 className="i14" />
                  Ver empresa
                </Link>
              ) : undefined
            }
          >
            {primerEnvio ? (
              <span className="faint">Es el primer envío.</span>
            ) : (
              <ul className="tl">
                {revision.historial.map((h) => {
                  const Icono = ICONO_HISTORIAL[h.estado];
                  return (
                    <li key={h.id}>
                      <span className="dotc">
                        <Icono />
                      </span>
                      <div>
                        <div className="t">
                          <Badge tono={VERIFICACION[h.estado][1]}>{VERIFICACION[h.estado][0]}</Badge>
                        </div>
                        <div className="s">Enviada {fechaHoraDeReserva(h.enviada)}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Tarjeta>
          <Bitacora revision={revision} />
        </div>
      </div>

      {abierto && <VisorDocumento isOpen nombre={abierto.nombre} descripcion={abierto.descripcion} url={abierto.url} onClose={() => setAbierto(null)} />}
    </>
  );
};

/**
 * M09-V02 y V03 · Revisión de un envío (`/admin/verificaciones/:id`), de una empresa o de una persona del personal. «Ver» pide la URL firmada
 * de corta vida (la lectura queda en la bitácora) y la muestra solo en el visor. «Aprobar verificación» certifica a la empresa o aprueba al
 * personal; «Rechazar» exige la observación del revisor (mínimo del contrato: 3 a 1000 caracteres).
 */
export const RevisionVerificacionPage: React.FC = () => {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tipoPista = params.get('tipo') ?? undefined;
  const empresaPista = params.get('empresa') ?? undefined;
  const [revision, setRevision] = useState<Revision | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setCargando(true);
        setRevision(await cargarRevision(id, { tipo: tipoPista, empresa: empresaPista }));
        setErrorCarga(null);
      } catch (err) {
        if (!silencioso) setErrorCarga(err);
      } finally {
        setCargando(false);
      }
    },
    [id, tipoPista, empresaPista]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);

  const migas = useMemo(
    () =>
      revision
        ? [{ etiqueta: 'Inicio', ruta: '/admin/dashboard' }, { etiqueta: 'Verificaciones', ruta: '/admin/verificaciones' }, { etiqueta: revision.nombre }]
        : null,
    [revision]
  );
  useMigas(migas);
  useEncabezadoPropio();

  if (cargando && !revision) return <EsqueletoPagina tipo="perfil" />;
  if (errorCarga instanceof EnlaceSinEmpresa) {
    return (
      <EmptyState
        icon={<Link2Off />}
        title="Este enlace ya no sirve"
        description="No trae la empresa de la verificación, así que no podemos abrirla. Búscala en la lista de Verificaciones."
        action={
          <Button variant="wine" onClick={() => navigate('/admin/verificaciones')}>
            Volver a Verificaciones
          </Button>
        }
      />
    );
  }
  if (errorCarga || !revision) {
    return (
      <ErrorDetalle
        error={errorCarga}
        entidad="Verificación"
        onRetry={() => void cargar()}
        onBack={() => navigate('/admin/verificaciones')}
        backLabel="Volver a Verificaciones"
      />
    );
  }
  return <Cargada revision={revision} recargar={() => void cargar(true)} />;
};

export default RevisionVerificacionPage;
