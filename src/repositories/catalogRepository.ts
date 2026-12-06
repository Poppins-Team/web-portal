import type { CatalogService } from '@/types';
import { ICatalogRepository } from './contracts';
import { apiClient, centavosToRD, construirRuta, rdToCentavos, RUTAS } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';

type ApiCategorias = Respuesta<'/catalogo/categorias', 'get'>;
type ApiServicio = Respuesta<'/empresa/servicios', 'get'>[number];

function mapOfrecido(categoria: ApiCategorias['elementos'][number], s?: ApiServicio): CatalogService {
  return {
    id: categoria.idCategoria,
    name: categoria.nombre,
    description: categoria.descripcion,
    offered: Boolean(s),
    price: s ? centavosToRD(s.precioCentavos) : null,
    durationMinutes: s ? s.duracionMinutos : null,
  };
}

/**
 * Servicios de la empresa: todas las categorías del catálogo (`/catalogo/categorias`) con su estado
 * en la empresa (`/empresa/servicios`). El precio y la duración los fija la empresa; no se muestra
 * ningún valor de referencia (DEC-17).
 */
export class CatalogRepository implements ICatalogRepository {
  async list(): Promise<CatalogService[]> {
    const [categorias, propios] = await Promise.all([
      apiClient.get<ApiCategorias>(construirRuta(RUTAS.catalogoCategorias)),
      apiClient.get<Respuesta<'/empresa/servicios', 'get'>>(construirRuta(RUTAS.empresaServicios)),
    ]);
    const porId = new Map(propios.map((s) => [s.idCategoria, s]));
    return categorias.elementos.map((c) => mapOfrecido(c, porId.get(c.idCategoria)));
  }

  async save(
    categoryId: string,
    data: { price: number; durationMinutes: number }
  ): Promise<CatalogService> {
    const body: Peticion<'/empresa/servicios/{id}', 'put'> = {
      precioCentavos: rdToCentavos(data.price),
      duracionMinutos: Math.round(data.durationMinutes),
    };
    const res = await apiClient.put<Respuesta<'/empresa/servicios/{id}', 'put'>>(
      construirRuta(RUTAS.empresaServicioGuardar, { id: categoryId }),
      body
    );
    return {
      id: res.idCategoria,
      name: res.nombre,
      description: null,
      offered: true,
      price: centavosToRD(res.precioCentavos),
      durationMinutes: res.duracionMinutos,
    };
  }

  async stopOffering(categoryId: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.empresaServicioEliminar, { id: categoryId }));
  }
}

export const catalogRepository = new CatalogRepository();
