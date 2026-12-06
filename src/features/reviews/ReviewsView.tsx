import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reviewRepository } from '@/repositories';
import type { Page, ReviewItem } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { formatDateShort } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';
import { useSoloLectura } from '@/store/authStore';

type RatingFilter = 'todas' | 5 | 4 | 3 | 'bajas';

const ESTADO_RESENA: Record<ReviewItem['status'], string> = {
  visible: 'Visible',
  reportada: 'Reportada',
  oculta: 'Oculta',
};

/**
 * W09 · Reseñas de la empresa. La lista viene paginada de `GET /empresa/resenas`; el contrato no
 * trae autor ni servicio, solo código de reserva, fecha, calificación, comentario y etiquetas.
 * El filtro por estrellas se aplica sobre la página cargada; no se calculan promedios en el navegador.
 */
export const ReviewsView: React.FC = () => {
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [data, setData] = useState<Page<ReviewItem> | null>(null);
  const [filter, setFilter] = useState<RatingFilter>('todas');
  const [sort, setSort] = useState<'recientes' | 'mejor' | 'peor'>('recientes');
  const [reporting, setReporting] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await reviewRepository.list({ pagina, limite: TAMANO_PAGINA }));
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar las reseñas.'));
    } finally {
      setLoading(false);
    }
  }, [pagina]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const list = (data?.items ?? []).filter((r) => {
      if (filter === 'todas') return true;
      if (filter === 'bajas') return r.rating <= 2;
      return r.rating === filter;
    });
    return [...list].sort((a, b) => {
      if (sort === 'mejor') return b.rating - a.rating || b.date.localeCompare(a.date);
      if (sort === 'peor') return a.rating - b.rating || b.date.localeCompare(a.date);
      return b.date.localeCompare(a.date);
    });
  }, [data, filter, sort]);

  const handleReport = async (id: string) => {
    if (!window.confirm('¿Reportar esta reseña para que Poppins la revise?')) return;
    try {
      setReporting(id);
      await reviewRepository.report(id);
      showToast('Reseña reportada. El equipo de Poppins la revisará.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo reportar la reseña.'), 'error');
    } finally {
      setReporting(null);
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={5} />;
  if (error || !data) return <ErrorState message={error ?? 'No fue posible cargar las reseñas.'} onRetry={load} />;

  const chips: { value: RatingFilter; label: string }[] = [
    { value: 'todas', label: 'Todas' },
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

      <div className="proto-card">
        <div className="cardhead">
          <div className="t">Reseñas de tus servicios</div>
          <div className="proto-muted">{data.total} en total</div>
        </div>
        {visible.length === 0 ? (
          <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
            {data.total === 0 ? 'Aún no tienes reseñas.' : 'No hay reseñas con esta calificación en esta página.'}
          </div>
        ) : (
          visible.map((r) => (
            <div key={r.id} className="rev">
              <div className="h">
                <span
                  style={{ color: 'var(--tang)', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => navigate(`/empresa/reservas/${r.bookingId}`)}
                  role="button"
                  tabIndex={0}
                >
                  {r.bookingCode}
                </span>
                <span className="proto-rating" aria-label={`${r.rating} de 5 estrellas`}>
                  {'★'.repeat(r.rating)}
                  <span style={{ color: '#e6d6cf' }}>{'★'.repeat(5 - r.rating)}</span>
                </span>
              </div>
              {r.comment ? <p>{r.comment}</p> : <p className="proto-muted">Sin comentario.</p>}
              <div className="dt" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                <span>{formatDateShort(r.date)}</span>
                {r.tags.map((t) => (
                  <span key={t} className="proto-badge b-info">{t}</span>
                ))}
                <span className="proto-badge b-ok" style={{ marginLeft: 'auto' }}>{ESTADO_RESENA[r.status]}</span>
                {r.status === 'visible' && !soloLectura && (
                  <button className="tbtn" disabled={reporting === r.id} onClick={() => handleReport(r.id)}>
                    Reportar
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        <Paginador pagina={data.page} limite={data.limit} total={data.total} onCambiar={setPagina} disabled={loading} />
      </div>
    </div>
  );
};

export default ReviewsView;
