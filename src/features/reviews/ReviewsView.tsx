import React, { useEffect, useState } from 'react';
import { reviewRepository, companyRepository } from '@/repositories';
import { ReviewItem, CompanyProfile } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export const ReviewsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [reviewsData, companyData] = await Promise.all([
          reviewRepository.list(),
          companyRepository.getProfile(),
        ]);
        setReviews(reviewsData);
        setCompany(companyData);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  const renderStars = (rating: number) => {
    return '⭐'.repeat(rating);
  };

  return (
    <div className="proto-pane">
      <div className="proto-grid2">
        {/* Tarjeta de Reseñas Recientes */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Reseñas recientes</div>
            <div className="a">Todas · {company?.totalReviews || 312}</div>
          </div>

          <div>
            {reviews.map((r) => (
              <div key={r.id} className="rev">
                <div className="h">
                  <span className="nm">{r.customerName}</span>
                  <span className="proto-rating">{renderStars(r.rating)}</span>
                </div>
                <p>{r.comment}</p>
                <div className="dt">
                  {r.date} · {r.serviceName}{r.staffName ? ` · ${r.staffName}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tarjeta de Distribución de Estrellas */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Distribución</div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>5 ★</span>
              <b>268</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '86%', background: 'var(--tang)' }}></div>
            </div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>4 ★</span>
              <b>34</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '11%', background: 'var(--coral)' }}></div>
            </div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>3 ★</span>
              <b>7</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '3%', background: 'var(--red)' }}></div>
            </div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>2 ★</span>
              <b>2</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '1%', background: 'var(--wine)' }}></div>
            </div>
          </div>

          <div className="proto-progress">
            <div className="pl">
              <span>1 ★</span>
              <b>1</b>
            </div>
            <div className="track">
              <div className="fill" style={{ width: '1%', background: 'var(--wine)' }}></div>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '18px' }}>
            <div style={{ fontSize: '36px', fontWeight: 700, color: 'var(--wine)', lineHeight: 1 }}>
              {company?.rating || '4.9'}
            </div>
            <div className="proto-muted" style={{ marginTop: '4px' }}>
              promedio · {company?.totalReviews || 312} reseñas verificadas
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewsView;
