import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { bookingRepository, catalogRepository, staffRepository } from '@/repositories';
import type { Booking, BookingStatus, Page } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { useRefresco } from '@/hooks/useRefresco';
import { CampoBusqueda, FiltroSelect } from '@/features/admin/components/Filtros';

const STATUS_CHIPS: { value: BookingStatus | 'todas'; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'confirmada', label: 'Confirmadas' },
  { value: 'en_camino', label: 'En camino' },
  { value: 'en_ejecucion', label: 'En ejecución' },
  { value: 'completada', label: 'Completadas' },
  { value: 'cancelada', label: 'Canceladas' },
];

interface Opcion {
  valor: string;
  etiqueta: string;
}

/**
 * Reservas recibidas. Todo lo filtra y pagina la API (`GET /empresa/reservas`), con los filtros en la
 * URL para poder recargar o compartir la vista:
 * - estado (`status` → `estado`) y "Requieren revisión" (`requiereRevision`, DEC-06);
 * - búsqueda por código o nombre del cliente (`q`, espera 300 ms y pide 2 caracteres);
 * - servicio (`idCategoria`) y personal (`idPersonal`).
 * Los filtros quedan montados mientras carga la lista, para no perder lo que se está escribiendo.
 */
export const BookingsListView: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Page<Booking> | null>(null);
  const [servicios, setServicios] = useState<Opcion[]>([]);
  const [personal, setPersonal] = useState<Opcion[]>([]);

  const statusParam = searchParams.get('status');
  const statusFilter: BookingStatus | 'todas' = STATUS_CHIPS.some((c) => c.value === statusParam)
    ? (statusParam as BookingStatus)
    : 'todas';
  const pagina = Math.max(1, Number(searchParams.get('pagina')) || 1);
  /** DEC-06: solo las reservas que el servidor marcó para revisión. */
  const revision = searchParams.get('requiereRevision') === 'true';
  const q = searchParams.get('q') ?? '';
  const idCategoria = searchParams.get('idCategoria') ?? '';
  const idPersonal = searchParams.get('idPersonal') ?? '';

  // Opciones de los filtros: los servicios que la empresa ofrece (también los retirados, que pueden
  // tener reservas) y su personal. Si fallan, la lista sigue funcionando sin esos filtros.
  useEffect(() => {
    catalogRepository
      .list()
      .then((lista) => setServicios(lista.filter((s) => s.offered).map((s) => ({ valor: s.id, etiqueta: s.name }))))
      .catch(() => setServicios([]));
    staffRepository
      .list()
      .then((lista) => setPersonal(lista.map((p) => ({ valor: p.id, etiqueta: p.name }))))
      .catch(() => setPersonal([]));
  }, []);

  const load = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setLoading(true);
        setError(null);
        setResult(
          await bookingRepository.list({
            status: statusFilter,
            requiresReview: revision,
            q,
            categoryId: idCategoria,
            staffId: idPersonal,
            pagina,
            limite: TAMANO_PAGINA,
          })
        );
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No fue posible cargar las reservas.'));
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, revision, q, idCategoria, idPersonal, pagina]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useRefresco(() => void load(true));

  /** Cambiar un filtro vuelve a la página 1. */
  const updateParams = (cambios: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(cambios).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('pagina' in cambios)) next.delete('pagina');
    setSearchParams(next, { replace: true });
  };

  const hayFiltros = Boolean(q || idCategoria || idPersonal || revision || statusFilter !== 'todas');

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {STATUS_CHIPS.map((chip) => (
          <div
            key={chip.value}
            className={`fchip ${statusFilter === chip.value ? 'on' : ''}`}
            onClick={() => updateParams({ status: chip.value === 'todas' ? null : chip.value })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && updateParams({ status: chip.value === 'todas' ? null : chip.value })}
          >
            {chip.label}
          </div>
        ))}
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
          <input
            type="checkbox"
            checked={revision}
            onChange={(e) => updateParams({ requiereRevision: e.target.checked ? 'true' : null })}
          />
          Requieren revisión
        </label>
      </div>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <CampoBusqueda
          valor={q}
          onCambiar={(v) => updateParams({ q: v })}
          placeholder="Código o nombre del cliente…"
          etiqueta="Buscar por código o cliente"
          ancho={240}
        />
        <FiltroSelect etiqueta="Servicio" valor={idCategoria} opciones={servicios} onCambiar={(v) => updateParams({ idCategoria: v })} />
        <FiltroSelect etiqueta="Personal" valor={idPersonal} opciones={personal} onCambiar={(v) => updateParams({ idPersonal: v })} />
        {hayFiltros && (
          <button className="tbtn" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>
            Quitar filtros
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : error || !result ? (
        <ErrorState message={error ?? 'No fue posible cargar las reservas.'} onRetry={() => load()} />
      ) : (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
            {result.total} reservas · Toda reserva listada tiene el pago aprobado por la plataforma.
          </div>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Reserva</th>
                <th>Servicio</th>
                <th>Fecha</th>
                <th>Zona</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Personal asignado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px' }} className="proto-muted">
                    No se encontraron reservas con estos filtros.
                  </td>
                </tr>
              ) : (
                result.items.map((b) => (
                  <tr key={b.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${b.id}`)}>
                    <td>
                      <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.code}</b>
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
                      {b.requiresReview && (
                        <span className="proto-badge b-warn" style={{ marginLeft: 4 }} title={b.reviewReason ?? undefined}>
                          Revisar
                        </span>
                      )}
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
          <Paginador
            pagina={result.page}
            limite={result.limit}
            total={result.total}
            onCambiar={(p) => updateParams({ pagina: p > 1 ? String(p) : null })}
          />
        </div>
      )}
    </div>
  );
};

export default BookingsListView;
