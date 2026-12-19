import type { Page, ReviewItem, ReviewSummary } from '@/types';
import { ConsultaResenas, IReviewRepository } from './contracts';
import { apiClient, clampPageLimit, construirRuta, RUTAS } from '@/lib/api';
import type { Respuesta } from '@/lib/api/tipos';
import { fechaSD } from '@/utils/dates';

type ApiResenas = Respuesta<'/empresa/resenas', 'get'>;

/**
 * Reseñas de la empresa. El contrato no trae el autor ni el servicio: se muestran el código de la
 * reserva, la fecha, la calificación, el comentario y las etiquetas (WEB-021).
 */
export class ReviewRepository implements IReviewRepository {
  async list(params?: ConsultaResenas): Promise<Page<ReviewItem> & { summary: ReviewSummary }> {
    const res = await apiClient.get<ApiResenas>(construirRuta(RUTAS.empresaResenas), {
      query: {
        calificacion: params?.calificacion,
        orden: params?.orden,
        direccion: params?.direccion,
        pagina: params?.pagina ?? 1,
        limite: clampPageLimit(params?.limite ?? 50),
      },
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
      summary: { average: res.resumen.promedio, total: res.resumen.total, byStars: res.resumen.porEstrellas },
    };
  }

  /** El motivo (3 a 500 caracteres) lo ve el administrador al moderar. */
  async report(id: string, motivo: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaResenaReportar, { id }), { motivo }, {
      idempotencyKey: true,
    });
  }
}

export const reviewRepository = new ReviewRepository();
