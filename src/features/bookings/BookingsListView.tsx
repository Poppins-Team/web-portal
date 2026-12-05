import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { bookingRepository, catalogRepository } from '@/repositories';
import { Booking, BookingStatus, ServiceItem } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { countByStatus, STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { parseHour } from '@/utils/dates';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,var(--wine),var(--red))',
  'linear-gradient(135deg,var(--coral),var(--tang))',
  'linear-gradient(135deg,var(--red),var(--coral))',
  'linear-gradient(135deg,#7c1220,var(--wine))',
  'linear-gradient(135deg,var(--tang),var(--tang2))',
];

const STATUS_CHIPS: { value: BookingStatus | 'todas'; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'confirmada', label: 'Confirmadas' },
  { value: 'en_camino', label: 'En camino' },
  { value: 'en_ejecucion', label: 'En ejecución' },
  { value: 'completada', label: 'Completadas' },
  { value: 'cancelada', label: 'Canceladas' },
];

type SortKey = 'id' | 'customerName' | 'date' | 'totalAmount';
type SortDir = 'asc' | 'desc';

/**
 * W03 · Reservas recibidas
 * Solo reservas con pago aprobado (CONFIRMADA en adelante). Búsqueda, filtros y orden local.
 */
export const BookingsListView: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);

  const statusFilter = (searchParams.get('status') as BookingStatus | null) ?? 'todas';
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') ?? '');
  const [serviceFilter, setServiceFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [assignFilter, setAssignFilter] = useState<'todas' | 'asignadas' | 'sin_asignar'>('todas');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [bookingsData, servicesData] = await Promise.all([
        bookingRepository.list(),
        catalogRepository.list(),
      ]);
      setBookings(bookingsData);
      setServices(servicesData);
    } catch {
      setError('No fue posible cargar las reservas locales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Sincroniza búsqueda proveniente del buscador global del header
  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearchTerm(q);
  }, [searchParams]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const counts = useMemo(() => countByStatus(bookings), [bookings]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = bookings.filter((b) => {
      if (statusFilter !== 'todas' && b.status !== statusFilter) return false;
      if (serviceFilter && b.serviceId !== serviceFilter) return false;
      if (dateFrom && b.date < dateFrom) return false;
      if (dateTo && b.date > dateTo) return false;
      if (assignFilter === 'asignadas' && !b.assignedStaffId) return false;
      if (assignFilter === 'sin_asignar' && b.assignedStaffId) return false;
      if (q) {
        const haystack = `${b.id} ${b.customerName} ${b.zone} ${b.serviceName} ${b.assignedStaffName ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'totalAmount') cmp = a.totalAmount - b.totalAmount;
      else if (sortKey === 'date') cmp = a.date.localeCompare(b.date) || parseHour(a.time) - parseHour(b.time);
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [bookings, statusFilter, serviceFilter, dateFrom, dateTo, assignFilter, searchTerm, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortIndicator = (key: SortKey) => (sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '');

  const hasExtraFilters = serviceFilter || dateFrom || dateTo || assignFilter !== 'todas' || searchTerm;
  const clearFilters = () => {
    setServiceFilter('');
    setDateFrom('');
    setDateTo('');
    setAssignFilter('todas');
    setSearchTerm('');
    updateParam('q', null);
  };

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="proto-pane">
      {/* Chips de estado con conteo */}
      <div className="filterbar">
        {STATUS_CHIPS.map((chip) => (
          <div
            key={chip.value}
            className={`fchip ${statusFilter === chip.value ? 'on' : ''}`}
            onClick={() => updateParam('status', chip.value === 'todas' ? null : chip.value)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && updateParam('status', chip.value === 'todas' ? null : chip.value)}
          >
            {chip.label} · {chip.value === 'todas' ? bookings.length : counts[chip.value]}
          </div>
        ))}
      </div>

      {/* Filtros secundarios: categoría, fecha, asignación y búsqueda */}
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <select
          className="fselect"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          aria-label="Filtrar por servicio"
        >
          <option value="">Servicio: todos</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="fselect"
          value={assignFilter}
          onChange={(e) => setAssignFilter(e.target.value as typeof assignFilter)}
          aria-label="Filtrar por asignación"
        >
          <option value="todas">Personal: todos</option>
          <option value="asignadas">Con personal asignado</option>
          <option value="sin_asignar">Sin asignar</option>
        </select>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Desde
          <input type="date" className="fselect" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </label>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Hasta
          <input type="date" className="fselect" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </label>
        {hasExtraFilters && (
          <button className="tbtn" onClick={clearFilters}>
            Limpiar filtros
          </button>
        )}
        <div className="search" style={{ marginLeft: 'auto', width: '240px' }}>
          <span>🔎</span>
          <input
            placeholder="Cliente, zona, ID o personal…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Buscar reserva"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
          {filtered.length} de {bookings.length} reservas · Toda reserva listada tiene el pago aprobado por la plataforma.
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggleSort('id')}>Reserva{sortIndicator('id')}</th>
              <th className="sortable" onClick={() => toggleSort('customerName')}>Hogar / Cliente{sortIndicator('customerName')}</th>
              <th>Servicio</th>
              <th className="sortable" onClick={() => toggleSort('date')}>Fecha{sortIndicator('date')}</th>
              <th>Zona</th>
              <th className="sortable" onClick={() => toggleSort('totalAmount')}>Monto{sortIndicator('totalAmount')}</th>
              <th>Estado</th>
              <th>Personal asignado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '32px' }} className="proto-muted">
                  No se encontraron reservas con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              filtered.map((b, index) => (
                <tr key={b.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${b.id}`)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.id}</b>
                  </td>
                  <td>
                    <div className="proto-co">
                      <div className="lg" style={{ background: AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length] }}>
                        {b.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="nm">{b.customerName}</div>
                        <div className="sub">{b.customerPhone}</div>
                      </div>
                    </div>
                  </td>
                  <td>{b.serviceName}</td>
                  <td>
                    {formatDateShort(b.date)}
                    <div className="proto-muted" style={{ fontSize: '10.5px' }}>{b.time}</div>
                  </td>
                  <td>{b.zone}</td>
                  <td>
                    <b>{formatCurrencyRD(b.totalAmount)}</b>
                  </td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
                  </td>
                  <td>
                    {b.assignedStaffName ? (
                      <span style={{ fontWeight: 500 }}>{b.assignedStaffName}</span>
                    ) : b.status === 'cancelada' ? (
                      <span className="proto-muted">—</span>
                    ) : (
                      <span className="proto-badge b-warn">Sin asignar</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className={`tbtn ${!b.assignedStaffId && b.status === 'confirmada' ? 'pri' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/empresa/reservas/${b.id}`);
                      }}
                    >
                      {!b.assignedStaffId && b.status === 'confirmada' ? 'Asignar' : 'Ver detalle'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BookingsListView;
