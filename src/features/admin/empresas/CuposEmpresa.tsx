import React, { useCallback, useEffect, useState } from 'react';
import type { CupoLista } from '@/repositories';
import { FormularioCupo, type DatosCupo } from '@/features/calendar/FormularioCupo';
import { useRepositoriosEmpresa, useSoloLecturaEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { formatDateShort } from '@/utils/format';
import { mensajeError } from '../components/Lista';

/** El servidor acepta hasta 31 días y 50 por página. */
const DIAS = 30;
const LIMITE = 20;

/**
 * Cupos de la empresa desde el backoffice (Y4): la lista de los próximos 30 días (`GET /admin/empresas/{id}/cupos`) y el
 * mismo formulario de cupo del portal (`FormularioCupo`) para crear, editar y borrar, con motivo.
 */
export const CuposEmpresa: React.FC = () => {
  const { cupos } = useRepositoriosEmpresa();
  const soloLectura = useSoloLecturaEmpresa();
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState<{ items: CupoLista[]; total: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [abierto, setAbierto] = useState<DatosCupo | null>(null);

  const cargar = useCallback(async () => {
    const hoy = hoyEnSantoDomingo();
    try {
      setError(null);
      setDatos(await cupos.listSlots({ from: hoy, to: toISODate(addDays(parseLocalDate(hoy), DIAS)), page: pagina, limit: LIMITE }));
    } catch (err) {
      setError(err);
    }
  }, [cupos, pagina]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const nuevo = (): DatosCupo => ({
    id: null,
    date: toISODate(addDays(parseLocalDate(hoyEnSantoDomingo()), 1)),
    startTime: '08:00',
    endTime: '10:00',
    capacity: 1,
  });

  const paginas = datos ? Math.max(1, Math.ceil(datos.total / LIMITE)) : 1;

  return (
    <section aria-label="Cupos" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <b style={{ fontSize: 12.5 }}>Cupos de los próximos {DIAS} días {datos ? `(${datos.total})` : ''}</b>
        {!soloLectura && !abierto && (
          <button type="button" className="tbtn pri" onClick={() => setAbierto(nuevo())}>
            + Abrir cupo
          </button>
        )}
      </div>

      {abierto && (
        <div className="proto-card" style={{ padding: 12 }}>
          <FormularioCupo
            key={abierto.id ?? 'nuevo'}
            cupo={abierto}
            soloLectura={soloLectura}
            onCambio={cargar}
            onCerrar={() => setAbierto(null)}
          />
        </div>
      )}

      {error ? (
        <ErrorState message={mensajeError(error, 'No se pudieron cargar los cupos.')} onRetry={cargar} />
      ) : !datos ? (
        <LoadingSkeleton rows={3} />
      ) : datos.items.length === 0 ? (
        <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
          No hay cupos en estos días.
        </p>
      ) : (
        <table className="proto-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Horario</th>
              <th>Capacidad</th>
              <th>Ocupados</th>
              <th>Reservas</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {datos.items.map((c) => (
              <tr key={c.id} data-testid="cupo">
                <td>{formatDateShort(c.date)}</td>
                <td>
                  {c.startTime} – {c.endTime}
                </td>
                <td>{c.capacity}</td>
                <td>{c.occupied}</td>
                <td>{c.bookings}</td>
                <td>
                  <button
                    type="button"
                    className="tbtn"
                    aria-label={`${soloLectura ? 'Ver' : 'Editar'} cupo del ${c.date} a las ${c.startTime}`}
                    onClick={() => setAbierto({ id: c.id, date: c.date, startTime: c.startTime, endTime: c.endTime, capacity: c.capacity })}
                  >
                    {soloLectura ? 'Ver' : 'Editar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {paginas > 1 && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12 }}>
          <button type="button" className="tbtn" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
            Anterior
          </button>
          <span>
            Página {pagina} de {paginas}
          </span>
          <button type="button" className="tbtn" disabled={pagina >= paginas} onClick={() => setPagina((p) => p + 1)}>
            Siguiente
          </button>
        </div>
      )}
    </section>
  );
};
