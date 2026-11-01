import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import { Booking, BookingStatus } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,var(--wine),var(--red))',
  'linear-gradient(135deg,var(--coral),var(--tang))',
  'linear-gradient(135deg,var(--red),var(--coral))',
  'linear-gradient(135deg,#7c1220,var(--wine))',
  'linear-gradient(135deg,var(--tang),var(--tang2))',
];

export const BookingsListView: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const statusParam = (searchParams.get('status') as BookingStatus | 'todas') || 'todas';
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'todas'>(statusParam);

  useEffect(() => {
    async function fetchBookings() {
      try {
        setLoading(true);
        const data = await bookingRepository.list({
          status: statusFilter === 'todas' ? undefined : statusFilter,
          search: searchTerm.trim() ? searchTerm : undefined,
        });
        setBookings(data);
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, [statusFilter, searchTerm]);

  const handleStatusChange = (val: BookingStatus | 'todas') => {
    setStatusFilter(val);
    if (val === 'todas') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', val);
    }
    setSearchParams(searchParams);
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'CONFIRMADA':
        return <span className="proto-badge b-ok">Confirmada</span>;
      case 'EN_CAMINO':
        return <span className="proto-badge b-tang">En camino</span>;
      case 'EN_EJECUCION':
        return <span className="proto-badge b-warn">En ejecución</span>;
      case 'COMPLETADA':
        return <span className="proto-badge b-ok">Completada</span>;
      case 'CANCELADA':
        return <span className="proto-badge b-wine">Cancelada</span>;
      default:
        return <span className="proto-badge b-gray">{status}</span>;
    }
  };

  if (loading && bookings.length === 0) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="proto-pane">
      {/* Barra de filtros por chips */}
      <div className="filterbar">
        <div
          className={`fchip ${statusFilter === 'todas' ? 'on' : ''}`}
          onClick={() => handleStatusChange('todas')}
          role="button"
          tabIndex={0}
        >
          Todas
        </div>
        <div
          className={`fchip ${statusFilter === 'CONFIRMADA' ? 'on' : ''}`}
          onClick={() => handleStatusChange('CONFIRMADA')}
          role="button"
          tabIndex={0}
        >
          Confirmadas
        </div>
        <div
          className={`fchip ${statusFilter === 'EN_CAMINO' ? 'on' : ''}`}
          onClick={() => handleStatusChange('EN_CAMINO')}
          role="button"
          tabIndex={0}
        >
          En camino
        </div>
        <div
          className={`fchip ${statusFilter === 'COMPLETADA' ? 'on' : ''}`}
          onClick={() => handleStatusChange('COMPLETADA')}
          role="button"
          tabIndex={0}
        >
          Completadas
        </div>
        <div
          className={`fchip ${statusFilter === 'CANCELADA' ? 'on' : ''}`}
          onClick={() => handleStatusChange('CANCELADA')}
          role="button"
          tabIndex={0}
        >
          Canceladas
        </div>

        {/* Buscador local */}
        <div className="search" style={{ marginLeft: 'auto', width: '220px' }}>
          <span>🔎</span>
          <input
            placeholder="Filtrar por cliente, zona o ID…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Buscar reserva"
          />
        </div>
      </div>

      {/* Tabla de Reservas estilo prototipo */}
      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Reserva</th>
              <th>Hogar / Cliente</th>
              <th>Servicio</th>
              <th>Fecha</th>
              <th>Zona</th>
              <th>Monto</th>
              <th>Estado</th>
              <th>Personal Asignado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '32px' }} className="proto-muted">
                  No se encontraron reservas con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              bookings.map((b, index) => {
                const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
                const initial = b.customerName ? b.customerName.charAt(0).toUpperCase() : 'H';

                return (
                  <tr key={b.id}>
                    <td>
                      <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.id}</b>
                    </td>
                    <td>
                      <div className="proto-co">
                        <div className="lg" style={{ background: gradient }}>
                          {initial}
                        </div>
                        <div>
                          <div className="nm">{b.customerName}</div>
                          <div className="sub">{b.zone}</div>
                        </div>
                      </div>
                    </td>
                    <td>{b.serviceName}</td>
                    <td>{formatDateShort(b.date)}</td>
                    <td>{b.zone}</td>
                    <td>
                      <b>{formatCurrencyRD(b.totalAmount)}</b>
                    </td>
                    <td>{getStatusBadge(b.status)}</td>
                    <td>
                      {b.assignedStaffName ? (
                        <span style={{ fontWeight: 500, color: 'var(--ink)' }}>
                          {b.assignedStaffName}
                        </span>
                      ) : (
                        <span className="proto-badge b-warn">Sin asignar</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="tbtn pri"
                        onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                      >
                        Ver detalle
                      </button>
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

export default BookingsListView;
