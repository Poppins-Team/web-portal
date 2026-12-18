import type { CatalogService, CatalogServiceChanges, CompanyAddon } from '@/types';
import { ICatalogRepository } from './contracts';
import { apiClient, centavosToRD, construirRuta, rdToCentavos, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';
import { ConDestino } from './destinoEmpresa';

type ApiCategorias = Respuesta<'/catalogo/categorias', 'get'>;
type ApiCategoria = ApiCategorias['elementos'][number];
type ApiServicio = Respuesta<'/empresa/servicios', 'get'>[number];
type ApiAdicionales = Respuesta<'/catalogo/servicios-adicionales', 'get'>;
type ApiAdicional = Respuesta<'/empresa/servicios-adicionales', 'get'>[number];

/** Máximo de la descripción propia de una oferta (el backend acepta hasta 500 caracteres). */
export const MAX_DESCRIPCION_OFERTA = 500;

function mapServicio(s: ApiServicio, categoria?: ApiCategoria): CatalogService {
  return {
    id: s.idCategoria,
    name: categoria?.nombre ?? s.nombre,
    description: categoria?.descripcion ?? null,
    ownDescription: s.descripcion ?? null,
    offered: true,
    paused: s.activo === false,
    // `/catalogo/categorias` solo lista las categorías activas: una oferta cuya categoría no está ahí
    // es de una categoría retirada.
    retired: !categoria,
    price: centavosToRD(s.precioCentavos),
    durationMinutes: s.duracionMinutos,
    referencePrice: referenciaRD(s.precioReferencialCentavos),
    referenceMinutes: s.duracionReferencialMinutos ?? null,
  };
}

/** Precio de referencia en RD$; `null` si la categoría no lo define. */
function referenciaRD(centavos: number | null | undefined): number | null {
  return centavos === null || centavos === undefined ? null : centavosToRD(centavos);
}

function noOfrecida(c: ApiCategoria): CatalogService {
  return {
    id: c.idCategoria,
    name: c.nombre,
    description: c.descripcion,
    ownDescription: null,
    offered: false,
    paused: false,
    retired: false,
    price: null,
    durationMinutes: null,
    // `/catalogo/categorias` trae la referencia de la categoría aunque la empresa no la ofrezca.
    referencePrice: referenciaRD(c.precioReferencialCentavos),
    referenceMinutes: c.duracionReferencialMinutos ?? null,
  };
}

function mapAdicional(a: ApiAdicional): CompanyAddon {
  return {
    id: a.idServicioAdicional,
    name: a.nombre,
    offered: true,
    paused: a.activo === false,
    price: centavosToRD(a.precioCentavos),
  };
}

/**
 * Servicios de la empresa: las categorías activas del catálogo (`/catalogo/categorias`) con su estado
 * en la empresa (`/empresa/servicios`), más las ofertas de categorías ya retiradas, que se muestran al
 * final. El precio y la duración los fija la empresa; la referencia de Poppins (BE-005) se muestra al lado,
 * solo como guía: no limita lo que la empresa escribe. Sustituye a DEC-17, que la ocultaba.
 */
/** Aviso de Y4: el precio nuevo no cambia lo que ya está reservado. */
export const AVISO_PRECIO_RESERVAS = 'El precio nuevo aplica a las reservas que se hagan desde ahora; las que ya existen conservan su precio.';

export class CatalogRepository extends ConDestino implements ICatalogRepository {
  async list(): Promise<CatalogService[]> {
    const [categorias, propios] = await Promise.all([
      apiClient.get<ApiCategorias>(construirRuta(RUTAS.catalogoCategorias)),
      apiClient.get<Respuesta<'/empresa/servicios', 'get'>>(this.ruta(RUTAS.empresaServicios, RUTAS.adminEmpresaServicios)),
    ]);
    const porId = new Map(propios.map((s) => [s.idCategoria, s]));
    const activas = new Set(categorias.elementos.map((c) => c.idCategoria));
    const delCatalogo = categorias.elementos.map((c) => {
      const s = porId.get(c.idCategoria);
      return s ? mapServicio(s, c) : noOfrecida(c);
    });
    const retiradas = propios.filter((s) => !activas.has(s.idCategoria)).map((s) => mapServicio(s));
    return [...delCatalogo, ...retiradas];
  }

  /** Ofrece o edita una categoría. Solo envía lo que viene en `changes`; el backend conserva lo demás. */
  async save(categoryId: string, changes: CatalogServiceChanges, motivoEscrito?: string): Promise<CatalogService> {
    const descripcion = changes.ownDescription === undefined ? undefined : changes.ownDescription?.trim() || null;
    if (descripcion && descripcion.length > MAX_DESCRIPCION_OFERTA) {
      throw new Error(`La descripción admite hasta ${MAX_DESCRIPCION_OFERTA} caracteres.`);
    }
    const motivo = await this.motivo(
      {
        titulo: 'Guardar el servicio',
        consecuencias: [
          'La empresa ofrece el servicio con estos datos.',
          ...(changes.price !== undefined ? [AVISO_PRECIO_RESERVAS] : []),
        ],
      },
      motivoEscrito
    );
    const body: Peticion<'/empresa/servicios/{id}', 'put'> = {
      ...motivo,
      ...(changes.price !== undefined ? { precioCentavos: rdToCentavos(changes.price) } : {}),
      ...(changes.durationMinutes !== undefined ? { duracionMinutos: Math.round(changes.durationMinutes) } : {}),
      ...(descripcion !== undefined ? { descripcion } : {}),
      ...(changes.paused !== undefined ? { activo: !changes.paused } : {}),
    };
    const res = await apiClient.put<Respuesta<'/empresa/servicios/{id}', 'put'>>(
      this.ruta(RUTAS.empresaServicioGuardar, RUTAS.adminEmpresaServicioGuardar, { portal: { id: categoryId }, admin: { idCategoria: categoryId } }),
      body
    );
    return { ...mapServicio(res), retired: false };
  }

  async stopOffering(categoryId: string, nombre?: string): Promise<void> {
    const motivo = await this.motivo({
      titulo: 'Dejar de ofrecer el servicio',
      consecuencias: [`Los hogares ya no pueden reservar ${nombre ?? 'este servicio'} con la empresa.`, 'Las reservas que ya existen se mantienen.'],
      peligrosa: true,
    });
    await apiClient.delete(
      this.ruta(RUTAS.empresaServicioEliminar, RUTAS.adminEmpresaServicioEliminar, { portal: { id: categoryId }, admin: { idCategoria: categoryId } }),
      undefined,
      motivo.motivo ? motivo : undefined
    );
  }

  /** Adicionales del catálogo (`/catalogo/servicios-adicionales`) con el precio y el estado de la empresa. */
  async listAddons(): Promise<CompanyAddon[]> {
    const [catalogo, propios] = await Promise.all([
      apiClient.get<ApiAdicionales>(construirRuta(RUTAS.catalogoAdicionales)),
      apiClient.get<Respuesta<'/empresa/servicios-adicionales', 'get'>>(this.ruta(RUTAS.empresaAdicionales, RUTAS.adminEmpresaAdicionales)),
    ]);
    const porId = new Map(propios.map((a) => [a.idServicioAdicional, a]));
    const enCatalogo = new Set(catalogo.elementos.map((a) => a.idServicioAdicional));
    return [
      ...catalogo.elementos.map((a): CompanyAddon => {
        const propio = porId.get(a.idServicioAdicional);
        return propio
          ? mapAdicional(propio)
          : { id: a.idServicioAdicional, name: a.nombre, offered: false, paused: false, price: null };
      }),
      ...propios.filter((a) => !enCatalogo.has(a.idServicioAdicional)).map(mapAdicional),
    ];
  }

  /** Ofrece un adicional o cambia su precio o su pausa. Al ofrecerlo, el precio es obligatorio. */
  async saveAddon(addonId: string, changes: { price?: number; paused?: boolean }, nombre?: string): Promise<CompanyAddon> {
    const motivo = await this.motivo({
      titulo: changes.paused === undefined ? 'Guardar el adicional' : changes.paused ? 'Pausar el adicional' : 'Reanudar el adicional',
      consecuencias: [
        changes.paused === undefined
          ? `La empresa ofrece ${nombre ?? 'el adicional'} con este precio.`
          : changes.paused
            ? `Los hogares dejan de ver ${nombre ?? 'el adicional'} hasta que se reanude.`
            : `Los hogares vuelven a ver ${nombre ?? 'el adicional'}.`,
        ...(changes.price !== undefined ? [AVISO_PRECIO_RESERVAS] : []),
      ],
    });
    const body: Peticion<'/empresa/servicios-adicionales/{id}', 'put'> = {
      ...motivo,
      ...(changes.price !== undefined ? { precioCentavos: rdToCentavos(changes.price) } : {}),
      ...(changes.paused !== undefined ? { activo: !changes.paused } : {}),
    };
    const res = await apiClient.put<Respuesta<'/empresa/servicios-adicionales/{id}', 'put'>>(
      this.ruta(RUTAS.empresaAdicionalGuardar, RUTAS.adminEmpresaAdicionalGuardar, {
        portal: { id: addonId },
        admin: { idServicioAdicional: addonId },
      }),
      body
    );
    return mapAdicional(res);
  }

  async removeAddon(addonId: string, nombre?: string): Promise<void> {
    const motivo = await this.motivo({
      titulo: 'Quitar el adicional',
      consecuencias: [`Los hogares ya no pueden pedir ${nombre ?? 'este adicional'} con la empresa.`, 'Las reservas que ya existen se mantienen.'],
      peligrosa: true,
    });
    await apiClient.delete(
      this.ruta(RUTAS.empresaAdicionalEliminar, RUTAS.adminEmpresaAdicionalEliminar, {
        portal: { id: addonId },
        admin: { idServicioAdicional: addonId },
      }),
      undefined,
      motivo.motivo ? motivo : undefined
    );
  }
}

export const catalogRepository = new CatalogRepository();
