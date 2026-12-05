import { ReviewItem } from '@/types';
import { IReviewRepository } from './contracts';
import {
  apiClient,
  clampPageLimit,
  construirRuta,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';

interface ApiResena {
  id: string;
  idReserva: string;
  autor?: string;
  hogar?: { nombres?: string; apellidos?: string } | null;
  calificacion: number;
  comentario?: string;
  creadoEn?: string;
  nombreServicio?: string;
  nombrePersonal?: string;
  estado?: 'visible' | 'reportada' | 'oculta';
}

function mapApiReview(r: ApiResena): ReviewItem {
  const customerName =
    r.autor ||
    (r.hogar ? `${r.hogar.nombres ?? ''} ${r.hogar.apellidos ?? ''}`.trim() : '') ||
    'Cliente';
  return {
    id: r.id,
    bookingId: r.idReserva,
    customerName,
    rating: r.calificacion,
    comment: r.comentario || '',
    date: (r.creadoEn || '').slice(0, 10),
    verified: true,
    serviceName: r.nombreServicio || 'Servicio',
    staffName: r.nombrePersonal,
    status: r.estado ?? 'visible',
  };
}

export class ReviewRepository implements IReviewRepository {
  async list(): Promise<ReviewItem[]> {
    const res = await apiClient.get<PaginatedResponse<ApiResena>>(
      construirRuta(RUTAS.empresaResenas),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map(mapApiReview);
  }

  async report(id: string, motivo: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.empresaResenaReportar, { id }), { motivo });
  }
}

export const reviewRepository = new ReviewRepository();
