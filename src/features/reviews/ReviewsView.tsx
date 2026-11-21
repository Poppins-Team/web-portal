import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository, reviewRepository } from '@/repositories';
import { Booking, ReviewItem } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateShort } from '@/utils/format';

type RatingFilter = 'todas' | 5 | 4 | 3 | 'bajas';

const BAR_COLORS: Record<number, string> = {
  5: 'var(--tang)',
  4: 'var(--coral)',
  3: 'var(--red)',
  2: 'var(--wine)',
  1: 'var(--wine)',
};

/**
 * W09 · Reputación y reseñas
 * Solo reseñas de reservas COMPLETADAS. Promedio y distribución recalculados localmente.
 */
export const ReviewsView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<RatingFilter>('todas');
  const [sort, setSort] = useState<'recientes' | 'mejor' | 'peor'>('recientes');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [r, b] = await Promise.all([reviewRepository.list(), bookingRepository.list()]);
      setReviews(r);
      setBookings(b);
    } catch {
      setError('No fue posible cargar las reseñas locales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Regla: reseñas verificadas de servicios completados (o históricos fuera del escenario local)
  const valid = useMemo(
    () =>
      reviews.filter((r) => {
        if (!r.verified) return false;
        const booking = bookings.find((b) => b.id === r.bookingId);
        return !booking || booking.status === 'COMPLETADA';
      }),
    [reviews, bookings]
  );

  const stats = useMemo(() => {
    const dist = [5, 4, 3, 2, 1].map((star) => ({ star, count: valid.filter((r) => r.rating === star).length }));
    const avg = valid.length ? valid.reduce((s, r) => s + r.rating, 0) / valid.length : 0;
    return { dist, avg };
  }, [valid]);

  const visible = useMemo(() => {
    const list = valid.filter((r) => {
      if (filter === 'todas') return true;
      if (filter === 'bajas') return r.rating <= 2;
      return r.rating === filter;
    });
    return list.sort((a, b) => {
      if (sort === 'mejor') return b.rating - a.rating || b.date.localeCompare(a.date);
      if (sort === 'peor') return a.rating - b.rating || b.date.localeCompare(a.date);
      return b.date.localeCompare(a.date);
    });
  }, [valid, filter, sort]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const chips: { value: RatingFilter; label: string }[] = [
    { value: 'todas', label: `Todas · ${valid.length}` },
    { value: 5, label: '5 ★' },
    { value: 4, label: '4 ★' },
    { value: 3, label: '3 ★' },
    { value: 'bajas', label: '1–2 ★' },
  ];

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {chips.map((c) => (
          <div
            key={String(c.value)}
            className={`fchip ${filter === c.value ? 'on' : ''}`}
            onClick={() => setFilter(c.value)}
            role="button"
            tabIndex={0}
          >
            {c.label}
          </div>
        ))}
        <select
          className="fselect"
          style={{ marginLeft: 'auto' }}
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="Ordenar reseñas"
        >
          <option value="recientes">Más recientes</option>
          <option value="mejor">Mejor calificación</option>
          <option value="peor">Menor calificación</option>
        </select>
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Reseñas verificadas</div>
            <div className="proto-muted">{visible.length} resultado(s)</div>
          </div>
          {visible.length === 0 ? (
            <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
              No hay reseñas con esta calificación.
            </div>
          ) : (
            visible.map((r) => (
              <div key={r.id} className="rev">
                <div className="h">
                  <span className="nm">{r.customerName}</span>
                  <span className="proto-rating" aria-label={`${r.rating} de 5 estrellas`}>
                    {'★'.repeat(r.rating)}
                    <span style={{ color: '#e6d6cf' }}>{'★'.repeat(5 - r.rating)}</span>
                  </span>
                </div>
                <p>{r.comment}</p>
                <div className="dt" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <span>
                    {formatDateShort(r.date)} · {r.serviceName}
                    {r.staffName ? ` · ${r.staffName}` : ''}
                  </span>
                  <span
                    style={{ color: 'var(--tang)', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => navigate(`/empresa/reservas/${r.bookingId}`)}
                  >
                    {r.bookingId}
                  </span>
                  <span className="proto-badge b-ok" style={{ marginLeft: 'auto' }}>✔ Servicio completado</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Valoración general</div>
          </div>
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: '40px', fontWeight: 700, color: 'var(--wine)', lineHeight: 1 }}>
              {stats.avg.toFixed(1)}
            </div>
            <div className="proto-rating" style={{ fontSize: 16, marginTop: 4 }}>
              {'★'.repeat(Math.round(stats.avg))}
              <span style={{ color: '#e6d6cf' }}>{'★'.repeat(5 - Math.round(stats.avg))}</span>
            </div>
            <div className="proto-muted" style={{ marginTop: '4px' }}>
              promedio recalculado · {valid.length} opiniones
            </div>
          </div>
          {stats.dist.map((d) => (
            <div
              key={d.star}
              className="proto-progress"
              style={{ cursor: 'pointer' }}
              onClick={() => setFilter(d.star >= 3 ? (d.star as 5 | 4 | 3) : 'bajas')}
            >
              <div className="pl">
                <span>{d.star} ★</span>
                <b>{d.count}</b>
              </div>
              <div className="track">
                <div
                  className="fill"
                  style={{ width: `${valid.length ? (d.count / valid.length) * 100 : 0}%`, background: BAR_COLORS[d.star] }}
                ></div>
              </div>
            </div>
          ))}
          <div className="proto-muted" style={{ marginTop: 12 }}>
            Solo se aceptan reseñas de reservas completadas, máximo una por reserva.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewsView;
