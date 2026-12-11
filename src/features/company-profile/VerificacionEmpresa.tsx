import React, { useCallback, useEffect, useState } from 'react';
import { esCancelado } from '@/repositories';
import type { CompanyVerification, CompanyVerificationRecord } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from './repositoriosEmpresa';

const ESTADO: Record<CompanyVerificationRecord['status'], { texto: string; clase: string }> = {
  pendiente: { texto: 'En revisión', clase: 'b-warn' },
  aprobada: { texto: 'Aprobada', clase: 'b-ok' },
  rechazada: { texto: 'Rechazada', clase: 'b-wine' },
};

const DOCUMENTO: Record<string, string> = {
  rnc: 'Certificado RNC',
  poliza: 'Póliza de seguro',
  representante_legal: 'Documento del representante legal',
};

type Clave = 'rnc' | 'poliza' | 'representanteLegal';
const CAMPOS: { clave: Clave; etiqueta: string }[] = [
  { clave: 'rnc', etiqueta: DOCUMENTO.rnc },
  { clave: 'poliza', etiqueta: DOCUMENTO.poliza },
  { clave: 'representanteLegal', etiqueta: DOCUMENTO.representante_legal },
];

/**
 * X4 (TRANS-010) · Verificación de la empresa pendiente: `GET /empresa/verificacion` (historial y
 * observaciones del rechazo) y reenvío de los tres documentos con `POST /empresa/verificacion/documentos`.
 *
 * Y4: en el backoffice sube los documentos a nombre de la empresa (`POST /admin/empresas/{id}/verificacion/documentos`,
 * multipart con el motivo como campo de texto).
 */
export const VerificacionEmpresa: React.FC = () => {
  const { empresa: companyRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const soloLectura = useSoloLecturaEmpresa();
  const [datos, setDatos] = useState<CompanyVerification | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [archivos, setArchivos] = useState<Record<Clave, File | null>>({ rnc: null, poliza: null, representanteLegal: null });
  const [reemplazar, setReemplazar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setDatos(await companyRepository.getVerification());
    } catch (err) {
      setError(err);
    }
  }, [companyRepository]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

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
      setDatos(await companyRepository.resubmitDocuments({ rnc, poliza, representanteLegal }));
      setArchivos({ rnc: null, poliza: null, representanteLegal: null });
      setReemplazar(false);
      showToast(
        enBackoffice ? 'Subimos los documentos. Operaciones recibe el aviso para revisarlos.' : 'Enviamos tus documentos. El equipo de Poppins los revisará.',
        'success'
      );
    } catch (err) {
      if (esCancelado(err)) return;
      setErrorEnvio(getErrorMessage(err, 'No se pudieron enviar los documentos.'));
    } finally {
      setEnviando(false);
    }
  };

  if (error) return <ErrorState message={getErrorMessage(error, 'No se pudo cargar la verificación.')} onRetry={cargar} />;
  if (!datos) return <LoadingSkeleton rows={3} />;

  // La API devuelve el historial del más reciente al más antiguo; se ordena igual por si acaso.
  const historial = [...datos.history].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const ultima = historial[0];
  const rechazada = ultima?.status === 'rechazada';
  const mostrarFormulario = !soloLectura && (rechazada || !ultima || reemplazar);
  const pendienteDeEmpresa = datos.companyStatus === 'pendiente';

  return (
    <section aria-label="Verificación" className="proto-card" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 className="t" style={{ margin: 0, fontSize: 15 }}>
        Verificación
      </h2>

      {rechazada ? (
        <div role="status" style={{ background: '#fff0f2', border: '1px solid #f2b8c2', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#720026' }}>
          <strong>{enBackoffice ? 'Se rechazó el último envío de la empresa.' : 'Poppins rechazó tu último envío.'}</strong>
          <div style={{ marginTop: 4 }}>Observaciones: {ultima.observations ?? 'Sin observaciones.'}</div>
          <div style={{ marginTop: 4 }}>Corrige lo indicado y vuelve a enviar los tres documentos.</div>
        </div>
      ) : ultima?.status === 'pendiente' ? (
        <div role="status" className="proto-muted" style={{ fontSize: 13 }}>
          {enBackoffice ? 'Hay documentos en revisión, enviados el' : 'Estamos revisando los documentos que enviaste el'} {formatDateTime(ultima.sentAt)}.
        </div>
      ) : null}

      {enBackoffice && !pendienteDeEmpresa ? (
        <div className="proto-muted" style={{ fontSize: 12.5 }}>
          Los documentos solo se suben mientras la empresa está pendiente.
        </div>
      ) : mostrarFormulario ? (
        <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label="Reenviar documentos">
          {CAMPOS.map((c) => (
            <label key={c.clave} style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
              {c.etiqueta}
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png"
                onChange={(e) => setArchivos((prev) => ({ ...prev, [c.clave]: e.target.files?.[0] ?? null }))}
              />
            </label>
          ))}
          <div className="proto-muted" style={{ fontSize: 11.5 }}>
            PDF, JPG o PNG. Máximo 5 MB por archivo y 4 MB entre los tres.
          </div>
          {errorEnvio && (
            <div role="alert" style={{ color: '#a8071a', fontSize: 12.5 }}>
              {errorEnvio}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="submit"
              className="tbtn pri"
              disabled={enviando || !archivos.rnc || !archivos.poliza || !archivos.representanteLegal}
            >
              {enviando ? 'Enviando…' : 'Reenviar documentos'}
            </button>
            {reemplazar && (
              <button type="button" className="tbtn" onClick={() => setReemplazar(false)}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      ) : soloLectura ? null : (
        <button type="button" className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => setReemplazar(true)}>
          Reemplazar los documentos enviados
        </button>
      )}

      <div>
        <div className="proto-muted" style={{ fontWeight: 600, marginBottom: 6 }}>
          Historial de envíos
        </div>
        {historial.length === 0 ? (
          <div className="proto-muted">Todavía no hay envíos registrados.</div>
        ) : (
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {historial.map((h) => (
              <li key={h.id} data-testid="envio" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span>Enviado el {formatDateTime(h.sentAt)}</span>
                  <span className={`proto-badge ${ESTADO[h.status].clase}`}>{ESTADO[h.status].texto}</span>
                </div>
                {h.documents.length > 0 && (
                  <div className="proto-muted">{h.documents.map((d) => DOCUMENTO[d] ?? d).join(' · ')}</div>
                )}
                {h.observations && <div style={{ marginTop: 4 }}>Observaciones: {h.observations}</div>}
                {h.decidedAt && <div className="proto-muted">Decidido el {formatDateTime(h.decidedAt)}</div>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};
