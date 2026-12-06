import type { Page, ReviewItem } from '@/types';
import { IReviewRepository } from './contracts';
import { apiClient, clampPageLimit, construirRuta, RUTAS } from '@/lib/api';
import type { Respuesta } from '@/lib/api/tipos';
import { fechaSD } from '@/utils/dates';

type ApiResenas = Respuesta<'/empresa/resenas', 'get'>;

/**
 * Reseñas de la empresa. El contrato no trae el autor ni el servicio: se muestran el código de la
 * reserva, la fecha, la calificación, el comentario y las etiquetas (WEB-021).
 */
export class ReviewRepository implements IReviewRepository {
  async list(params?: { pagina?: number; limite?: number }): Promise<Page<ReviewItem>> {
    const res = await apiClient.get<ApiResenas>(construirRuta(RUTAS.empresaResenas), {
      query: { pagina: params?.pagina ?? 1, limite: clampPageLimit(params?.limite ?? 50) },
    });
    return {
      items: res.elementos.map((r) => ({
        id: r.idResena,
        bookingId: r.idReserva,
        bookingCode: r.codigoReserva,
        rating: r.calificacion,
        comment: r.comentario,
        tags: r.etiquetas,
        date: fechaSD(r.fecha),
        status: r.estadoModeracion,
      })),
      page: res.pagina,
      limit: res.limite,
      total: res.total,
    };
  }

  /** El contrato no recibe motivo (llega con la ORDEN-ALAN-WEB-4). */
  async report(id: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaResenaReportar, { id }), undefined, {
      idempotencyKey: true,
    });
  }
}

export const reviewRepository = new ReviewRepository();
