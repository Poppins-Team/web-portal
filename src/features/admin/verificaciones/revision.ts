import { ApiError } from '@/lib/api';
import { MAX_PAGE_LIMIT } from '@/lib/api/mappers';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { adminCompanyRepo, adminVerificationRepo } from '../services';
import type { CertificationStatus, VerificationStatus } from '../types';
import { etiquetaDocumento } from '../empresas/comun';

/** Color del avatar del personal (el del prototipo). */
export const COLOR_PERSONAL = '#CE4257';

/** Mínimo de la observación al rechazar: el prototipo pide 10; el contrato admite de 3 a 1000. */
export const OBSERVACION_MIN = 10;
export const OBSERVACION_MAX = RESTRICCIONES['POST /admin/verificaciones/personal/{id}/rechazar'].campos.observaciones.maxLargo;

const DOCUMENTO_PERSONAL: Record<string, string> = {
  cedula: 'Cédula de identidad',
  antecedentes: 'Antecedentes penales',
};

/** Texto de un documento del envío (`tipo` de la API → etiqueta del prototipo). */
export const etiquetaDocumentoEnvio = (tipo: string): string => DOCUMENTO_PERSONAL[tipo] ?? etiquetaDocumento(tipo);

/** Un envío de verificación de una empresa o de una persona del personal, con lo que necesita la página de revisión. */
export interface Revision {
  tipo: 'empresa' | 'personal';
  id: string;
  nombre: string;
  idEmpresa: string;
  empresa: string;
  estadoEmpresa: CertificationStatus;
  correo: string | null;
  estado: VerificationStatus;
  enviada: string;
  decidida: string | null;
  observaciones: string | null;
  /** Falso si el sujeto ya mandó documentos más recientes: ese envío ya no se decide. */
  vigente: boolean;
  documentos: { id: string; type: string }[];
  historial: { id: string; estado: VerificationStatus; enviada: string }[];
}

/** Pista del enlace de la lista: con ella no hace falta adivinar si el envío es de una empresa o de una persona. */
export interface PistaRevision {
  tipo?: string;
  empresa?: string;
}

const noEncontrado = () => new ApiError({ status: 404, codigo: 'not_found', mensaje: 'No encontramos esta verificación.' });

/** `GET /admin/verificaciones` no filtra por id: se recorre la lista de empresas hasta dar con el envío (con pista no se llega aquí). */
async function empresaDelEnvio(id: string): Promise<string> {
  for (let pagina = 1; pagina <= 50; pagina += 1) {
    const res = await adminVerificationRepo.list({ tipo: 'empresa', pagina, limite: MAX_PAGE_LIMIT });
    const fila = res.items.find((v) => v.id === id);
    if (fila) return fila.companyId;
    if (pagina * res.limit >= res.total) break;
  }
  throw noEncontrado();
}

async function cargarEmpresa(id: string, idEmpresa: string): Promise<Revision> {
  const empresa = await adminCompanyRepo.getById(idEmpresa);
  const envio = empresa.verifications.find((v) => v.id === id);
  if (!envio) throw noEncontrado();
  const masNuevo = empresa.verifications.some((v) => v.submittedAt > envio.submittedAt);
  return {
    tipo: 'empresa',
    id,
    nombre: empresa.name,
    idEmpresa: empresa.id,
    empresa: empresa.name,
    estadoEmpresa: empresa.status,
    correo: empresa.email,
    estado: envio.status,
    enviada: envio.submittedAt,
    decidida: envio.decidedAt,
    observaciones: envio.observations,
    vigente: !masNuevo,
    documentos: envio.documents,
    historial: [...empresa.verifications]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .map((v) => ({ id: v.id, estado: v.status, enviada: v.submittedAt })),
  };
}

/** Carga el envío `id`: de personal (`GET /admin/verificaciones/personal/{id}`) o, si no es de personal, de empresa. */
export async function cargarRevision(id: string, pista: PistaRevision = {}): Promise<Revision> {
  if (pista.tipo !== 'empresa') {
    try {
      const d = await adminVerificationRepo.getStaff(id);
      return {
        tipo: 'personal',
        id: d.id,
        nombre: d.staff.name,
        idEmpresa: d.company.id,
        empresa: d.company.name,
        estadoEmpresa: d.company.status,
        correo: d.staff.email,
        estado: d.status,
        enviada: d.submittedAt,
        decidida: d.decidedAt,
        observaciones: d.observations,
        vigente: d.current,
        documentos: d.documents,
        historial: d.history.map((h) => ({ id: h.id, estado: h.status, enviada: h.submittedAt })),
      };
    } catch (err) {
      if (pista.tipo === 'personal' || !(err instanceof ApiError) || err.status !== 404) throw err;
    }
  }
  return cargarEmpresa(id, pista.empresa || (await empresaDelEnvio(id)));
}

/** Aprueba: certifica a la empresa o aprueba al personal. Ninguna de las dos operaciones lleva observación. */
export async function aprobarRevision(r: Revision): Promise<void> {
  if (r.tipo === 'empresa') await adminCompanyRepo.certify(r.idEmpresa);
  else await adminVerificationRepo.approve(r.id);
}

/** Rechaza con la observación del revisor (la empresa o la persona la ve para corregir y volver a enviar). */
export async function rechazarRevision(r: Revision, observaciones: string): Promise<void> {
  if (r.tipo === 'empresa') await adminCompanyRepo.reject(r.idEmpresa, observaciones);
  else await adminVerificationRepo.reject(r.id, observaciones);
}
