import type { CatalogService, CatalogServiceChanges, CompanyAddon } from '@/types';
import { ICatalogRepository } from './contracts';
import { apiClient, centavosToRD, construirRuta, rdToCentavos, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';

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
  };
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
 * final. El precio y la duración los fija la empresa; no se muestra ningún valor de referencia (DEC-17).
 */
export class CatalogRepository implements ICatalogRepository {
  async list(): Promise<CatalogService[]> {
    const [categorias, propios] = await Promise.all([
      apiClient.get<ApiCategorias>(construirRuta(RUTAS.catalogoCategorias)),
      apiClient.get<Respuesta<'/empresa/servicios', 'get'>>(construirRuta(RUTAS.empresaServicios)),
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
  async save(categoryId: string, changes: CatalogServiceChanges): Promise<CatalogService> {
    const descripcion = changes.ownDescription === undefined ? undefined : changes.ownDescription?.trim() || null;
    if (descripcion && descripcion.length > MAX_DESCRIPCION_OFERTA) {
      throw new Error(`La descripción admite hasta ${MAX_DESCRIPCION_OFERTA} caracteres.`);
    }
    const body: Peticion<'/empresa/servicios/{id}', 'put'> = {
      ...(changes.price !== undefined ? { precioCentavos: rdToCentavos(changes.price) } : {}),
      ...(changes.durationMinutes !== undefined ? { duracionMinutos: Math.round(changes.durationMinutes) } : {}),
      ...(descripcion !== undefined ? { descripcion } : {}),
      ...(changes.paused !== undefined ? { activo: !changes.paused } : {}),
    };
    const res = await apiClient.put<Respuesta<'/empresa/servicios/{id}', 'put'>>(
      construirRuta(RUTAS.empresaServicioGuardar, { id: categoryId }),
      body
    );
    return { ...mapServicio(res), retired: false };
  }

  async stopOffering(categoryId: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.empresaServicioEliminar, { id: categoryId }));
  }

  /** Adicionales del catálogo (`/catalogo/servicios-adicionales`) con el precio y el estado de la empresa. */
  async listAddons(): Promise<CompanyAddon[]> {
    const [catalogo, propios] = await Promise.all([
      apiClient.get<ApiAdicionales>(construirRuta(RUTAS.catalogoAdicionales)),
      apiClient.get<Respuesta<'/empresa/servicios-adicionales', 'get'>>(construirRuta(RUTAS.empresaAdicionales)),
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
  async saveAddon(addonId: string, changes: { price?: number; paused?: boolean }): Promise<CompanyAddon> {
    const body: Peticion<'/empresa/servicios-adicionales/{id}', 'put'> = {
      ...(changes.price !== undefined ? { precioCentavos: rdToCentavos(changes.price) } : {}),
      ...(changes.paused !== undefined ? { activo: !changes.paused } : {}),
    };
    const res = await apiClient.put<Respuesta<'/empresa/servicios-adicionales/{id}', 'put'>>(
      construirRuta(RUTAS.empresaAdicionalGuardar, { id: addonId }),
      body
    );
    return mapAdicional(res);
  }

  async removeAddon(addonId: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.empresaAdicionalEliminar, { id: addonId }));
  }
}

export const catalogRepository = new CatalogRepository();
