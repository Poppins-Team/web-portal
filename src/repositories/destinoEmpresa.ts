import { construirRuta, type RutaApi } from '@/lib/api';

/** Lo que se le muestra a la persona antes de una escritura del backoffice: qué va a pasar (§3.3). */
export interface AccionConMotivo {
  titulo: string;
  consecuencias: string[];
  peligrosa?: boolean;
}

/** Pide el motivo en un diálogo; se rechaza con `MotivoCancelado` si la persona cierra sin confirmar. */
export type PedirMotivo = (accion: AccionConMotivo) => Promise<string>;

/**
 * A quién le hablan los repositorios de la empresa (ORDEN-ALAN-WEB-5, Y4): el portal de la empresa
 * (`/empresa/...`, sin motivo) o el backoffice a nombre de una empresa (`/admin/empresas/{id}/...`, con motivo).
 * Así las pantallas del portal sirven para los dos sin una segunda versión.
 */
export type DestinoEmpresa =
  | { tipo: 'portal' }
  | { tipo: 'admin'; idEmpresa: string; pedirMotivo: PedirMotivo };

export const PORTAL: DestinoEmpresa = { tipo: 'portal' };

/** La persona cerró el diálogo del motivo: no se envió nada y no hay error que mostrar. */
export class MotivoCancelado extends Error {
  constructor() {
    super('Acción cancelada.');
    this.name = 'MotivoCancelado';
  }
}

export const esCancelado = (err: unknown): err is MotivoCancelado => err instanceof MotivoCancelado;

export const esAdmin = (d: DestinoEmpresa): d is Extract<DestinoEmpresa, { tipo: 'admin' }> => d.tipo === 'admin';

/**
 * Base de los repositorios con destino: escoge la ruta y añade el motivo cuando escribe el backoffice.
 * `motivo` explícito: lo escribió la persona en el mismo formulario (patrón de Y1); si no, se pide en el diálogo.
 */
export abstract class ConDestino {
  constructor(protected readonly destino: DestinoEmpresa = PORTAL) {}

  protected get admin() {
    return esAdmin(this.destino) ? this.destino : null;
  }

  /** Ruta del portal o del backoffice; `id` de la empresa va en `{id}` y el resto de los parámetros en su nombre. */
  protected ruta(portal: RutaApi, admin: RutaApi, params: { portal?: Record<string, string>; admin?: Record<string, string> } = {}) {
    const a = this.admin;
    return a ? construirRuta(admin, { id: a.idEmpresa, ...params.admin }) : construirRuta(portal, params.portal);
  }

  /** `{ motivo }` para el cuerpo del backoffice; `{}` en el portal. */
  protected async motivo(accion: AccionConMotivo, escrito?: string): Promise<{ motivo?: string }> {
    const a = this.admin;
    if (!a) return {};
    return { motivo: escrito ?? (await a.pedirMotivo(accion)) };
  }
}
