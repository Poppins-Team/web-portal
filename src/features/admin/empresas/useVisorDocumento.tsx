import { useState } from 'react';
import { VisorDocumento } from '@/components/ui/VisorDocumento';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { adminVerificationRepo } from '../services';
import { etiquetaDocumento } from './comun';

/**
 * M08-P06 y P07 · Ver un documento del expediente («Póliza de seguro», «Representante legal»…). Pide la URL firmada de corta vida
 * (`GET /admin/documentos/empresa/{id}/url`, `view_verification_documents`) y abre el visor lateral.
 */
export function useVisorDocumento(empresa: string) {
  const [documento, setDocumento] = useState<{ nombre: string; url: string } | null>(null);
  const ver = async (idDocumento: string, tipo: string) => {
    try {
      const url = await adminVerificationRepo.getDocumentUrl('empresa', idDocumento);
      setDocumento({ nombre: etiquetaDocumento(tipo), url });
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo abrir el documento.'), 'error');
    }
  };
  const visor = documento ? (
    <VisorDocumento isOpen nombre={documento.nombre} descripcion={`${empresa} · expediente de verificación`} url={documento.url} onClose={() => setDocumento(null)} />
  ) : null;
  return { ver, visor };
}
