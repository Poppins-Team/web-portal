import React, { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatCurrencyRD } from '@/utils/format';
import { adminCatalogRepo } from '../services';
import { AdminServiceOffer, CertificationStatus } from '../types';

type OfferWithEligibility = AdminServiceOffer & {
  companyStatus: CertificationStatus;
  eligible: boolean;
};

/**
 * A07 · Supervisión del catálogo (/admin/servicios)
 * Revisa ofertas activas por empresa y categoría MVP (Express, Profunda, Mudanza),
 * detectando publicaciones de empresas suspendidas o no certificadas.
 */
export const AdminCatalogPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState<OfferWithEligibility[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'TODAS' | 'Express' | 'Profunda' | 'Mudanza'>('TODAS');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    adminCatalogRepo
      .list()
      .then(setOffers)
      .finally(() => setLoading(false));
  }, []);

  const alertsCount = offers.filter((o) => o.active && o.companyStatus !== 'CERTIFICADA').length;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return offers.filter((o) => {
      if (categoryFilter !== 'TODAS' && o.category !== categoryFilter) return false;
      if (onlyAlerts && !(o.active && o.companyStatus !== 'CERTIFICADA')) return false;
      if (q && !`${o.name} ${o.companyName} ${o.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [offers, categoryFilter, onlyAlerts, search]);

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODAS', 'Express', 'Profunda', 'Mudanza'] as const).map((cat) => (
          <div
            key={cat}
            className={`fchip ${categoryFilter === cat ? 'on' : ''}`}
            onClick={() => setCategoryFilter(cat)}
            role="button"
            tabIndex={0}
          >
            {cat === 'TODAS' ? `Todas · ${offers.length}` : cat}
          </div>
        ))}
        <div
          className={`fchip ${onlyAlerts ? 'on' : ''}`}
          onClick={() => setOnlyAlerts((v) => !v)}
          role="button"
          tabIndex={0}
        >
          ⚠ Alertas de elegibilidad · {alertsCount}
        </div>
        <div className="search" style={{ marginLeft: 'auto', width: '220px' }}>
          <span>🔎</span>
          <input
            placeholder="Buscar empresa o servicio…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar ofertas del catálogo"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
          Categorías MVP habilitadas: Express, Profunda y Mudanza. Las variaciones de tarifa nunca modifican reservas ya agendadas (RN-07).
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Categoría</th>
              <th>Servicio</th>
              <th>Empresa</th>
              <th>Duración</th>
              <th>Tarifa</th>
              <th>Estado oferta</th>
              <th>Elegible en marketplace</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay ofertas que coincidan con el filtro.
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const suspendedAlert = o.active && o.companyStatus !== 'CERTIFICADA';
                return (
                  <tr key={o.id}>
                    <td>
                      <span className="proto-badge b-gray">{o.category}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{o.name}</td>
                    <td>
                      <div>{o.companyName}</div>
                      <div className="proto-muted" style={{ fontSize: '10.5px' }}>
                        Certificación: {o.companyStatus}
                      </div>
                    </td>
                    <td>{o.durationHours} h</td>
                    <td>
                      <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>
                        {formatCurrencyRD(o.price)}
                      </b>
                    </td>
                    <td>
                      <span className={`proto-badge ${o.active ? 'b-ok' : 'b-gray'}`}>
                        {o.active ? 'ACTIVO' : 'INACTIVO'}
                      </span>
                    </td>
                    <td>
                      {o.eligible ? (
                        <span className="proto-badge b-ok">✔ Elegible</span>
                      ) : suspendedAlert ? (
                        <span className="proto-badge b-wine">
                          ⚠ Bloqueado ({o.companyStatus})
                        </span>
                      ) : (
                        <span className="proto-badge b-gray">No publicado</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminCatalogPage;
