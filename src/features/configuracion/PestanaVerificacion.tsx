import React, { useState } from 'react';
import { BadgeCheck, CircleAlert, Clock, FileText, Info, ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { companyRepository, esCancelado } from '@/repositories';
import { ApiError, getErrorMessage } from '@/lib/api';
import { useConsulta } from '@/hooks/useConsulta';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import type { CompanyVerification, CompanyVerificationRecord } from '@/types';
import { showToast } from '@/utils/toast';

const ESTADO = {
  pendiente: ['En revisión', 'warn'],
  aprobada: ['Aprobada', 'ok'],
  rechazada: ['Rechazada', 'bad'],
} as const;
const ICONO = { pendiente: Clock, aprobada: BadgeCheck, rechazada: X } as const;

/** Texto de cada documento (`tipo` de la API → etiqueta del prototipo). */
const DOCUMENTO: Record<string, string> = { poliza: 'Póliza de seguro', representante_legal: 'Representante legal', rnc: 'RNC' };

const AVISO_SUSPENDIDA = 'La verificación no está disponible mientras tu empresa esté suspendida. Si crees que es un error, escríbenos desde Soporte.';

type Clave = 'rnc' | 'poliza' | 'representanteLegal';
const CAMPOS: { clave: Clave; etiqueta: string }[] = [
  { clave: 'rnc', etiqueta: 'Certificado RNC' },
  { clave: 'poliza', etiqueta: 'Póliza de seguro' },
  { clave: 'representanteLegal', etiqueta: 'Documento del representante legal' },
];
const SIN_ARCHIVOS: Record<Clave, File | null> = { rnc: null, poliza: null, representanteLegal: null };

/**
 * M15-V06 · «Verificación» (`/empresa/configuracion?tab=verificacion`). El expediente de la empresa (`GET /empresa/verificacion`) como línea de
 * tiempo: estado de cada envío, cuándo se envió y se decidió, las observaciones del rechazo y los documentos que lo forman. Mientras la empresa
 * está pendiente (y no suspendida) se pueden subir los tres documentos otra vez (`POST /empresa/verificacion/documentos`): esa función ya existía y se
 * conserva dentro de esta pestaña.
 *
 * Brecha de cobertura (M15-P04, P05, A07, A08): el prototipo abre cada documento («Ver póliza de seguro»…), pero la API de la empresa solo devuelve
 * los tipos de documento («las rutas no se exponen») y no hay ninguna operación que dé la URL de sus propios documentos; la del backoffice
 * (`GET /admin/documentos/{tipo}/{id}/url`) no es del portal de la empresa. Por eso aquí cada documento se muestra como etiqueta y no como botón.
 */
export const PestanaVerificacion: React.FC<{ pendiente: boolean; soloLectura: boolean }> = ({ pendiente, soloLectura }) => {
  const consulta = useConsulta(() => companyRepository.getVerification());
  const [archivos, setArchivos] = useState(SIN_ARCHIVOS);
  const [reinicio, setReinicio] = useState(0);
  const [reemplazar, setReemplazar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [actualizada, setActualizada] = useState<CompanyVerification | null>(null);

  const datos = actualizada ?? consulta.dato;
  // D-30: con la empresa suspendida el servidor responde 403 `company_suspended`; ese caso tiene aviso propio, el resto de errores usa el genérico.
  if (consulta.error && !datos && consulta.error instanceof ApiError && consulta.error.status === 403 && consulta.error.codigo === 'company_suspended') {
    return <ErrorState title="Verificación no disponible" message={AVISO_SUSPENDIDA} />;
  }
  if (consulta.error && !datos) return <ErrorState message={getErrorMessage(consulta.error, 'No se pudo cargar la verificación.')} onRetry={consulta.recargar} />;
  if (!datos) return <LoadingSkeleton rows={3} />;

  // La API devuelve el historial del más reciente al más antiguo; se ordena igual por si acaso.
  const historial = [...datos.history].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const ultima: CompanyVerificationRecord | undefined = historial[0];
  const rechazada = ultima?.status === 'rechazada';
  const puedeSubir = pendiente && !soloLectura;
  const mostrarFormulario = puedeSubir && (rechazada || !ultima || reemplazar);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const { rnc, poliza, representanteLegal } = archivos;
    if (!rnc || !poliza || !representanteLegal) {
      setErrorEnvio('Adjunta los tres documentos.');
      return;
    }
    setEnviando(true);
    setErrorEnvio(null);
    try {
      setActualizada(await companyRepository.resubmitDocuments({ rnc, poliza, representanteLegal }));
      setArchivos(SIN_ARCHIVOS);
      setReinicio((n) => n + 1);
      setReemplazar(false);
      showToast('Enviamos tus documentos. El equipo de Poppins los revisará.', 'success');
    } catch (err) {
      if (!esCancelado(err)) setErrorEnvio(getErrorMessage(err, 'No se pudieron enviar los documentos.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="cfgcard">
      <div className="cfgsec">
        <ShieldCheck className="i14" />
        Expediente de verificación
      </div>

      {historial.length === 0 ? (
        <div className="muted" style={{ fontSize: 12.5 }}>
          Todavía no hay envíos registrados.
        </div>
      ) : (
        <ul className="tl">
          {historial.map((h) => {
            const Icono = ICONO[h.status];
            const [etiqueta, tono] = ESTADO[h.status];
            return (
              <li key={h.id} data-testid="envio">
                <span className="dotc">
                  <Icono />
                </span>
                <div>
                  <div className="t">
                    <Badge tono={tono}>{etiqueta}</Badge>
                  </div>
                  <div className="s">
                    Enviado {fechaHoraDeReserva(h.sentAt)}
                    {h.decidedAt && <> · decidido {fechaHoraDeReserva(h.decidedAt)}</>}
                  </div>
                  {h.observations && (
                    <div className="s">
                      Observaciones: <i>“{h.observations}”</i>
                    </div>
                  )}
                  {h.documents.length > 0 && (
                    <div className="chips" style={{ marginTop: 8 }}>
                      {h.documents.map((d) => (
                        <span className="chip" key={d}>
                          <FileText className="i14" />
                          {DOCUMENTO[d] ?? d}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {rechazada && pendiente && (
        <div className="ferr" role="status" style={{ marginTop: 12 }}>
          <CircleAlert className="i14" />
          <span>
            <b>Poppins rechazó tu último envío.</b> Observaciones: {ultima.observations ?? 'Sin observaciones.'} Corrige lo indicado y vuelve a enviar los tres documentos.
          </span>
        </div>
      )}
      {ultima?.status === 'pendiente' && pendiente && (
        <p className="note" style={{ margin: '12px 0 0' }} role="status">
          <Info />
          Estamos revisando los documentos que enviaste el {fechaHoraDeReserva(ultima.sentAt)}.
        </p>
      )}

      {mostrarFormulario ? (
        <form onSubmit={enviar} aria-label="Reenviar documentos" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
          {CAMPOS.map((c) => (
            <div className="field" key={`${c.clave}-${reinicio}`}>
              <label>{c.etiqueta}</label>
              <SelectorArchivo name={c.clave} onElegir={(f) => setArchivos((prev) => ({ ...prev, [c.clave]: f }))} />
            </div>
          ))}
          <span className="help">PDF, JPG o PNG. Máximo 5 MB por archivo y 4 MB entre los tres.</span>
          {errorEnvio && (
            <div className="ferr" role="alert">
              <CircleAlert className="i14" />
              {errorEnvio}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn pri" disabled={enviando || !archivos.rnc || !archivos.poliza || !archivos.representanteLegal}>
              {enviando ? 'Enviando…' : 'Reenviar documentos'}
            </button>
            {reemplazar && (
              <button type="button" className="btn" onClick={() => setReemplazar(false)}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      ) : (
        puedeSubir && (
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn sm" onClick={() => setReemplazar(true)}>
              Reemplazar los documentos enviados
            </button>
          </div>
        )
      )}

      <p className="note" style={{ margin: '10px 0 0' }}>
        <Info />
        Los documentos solo se suben mientras la empresa está pendiente.
      </p>
    </div>
  );
};
