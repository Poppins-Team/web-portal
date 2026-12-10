import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Paginador } from '@/components/ui/Paginador';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { useAvisosStore } from './avisosStore';
import { avisosRepo, ETIQUETA_AVISO, type PaginaAvisos, type TipoAviso } from './servicios';

interface Props {
  /**
   * Pantalla que abre cada aviso. `GET /notificaciones` no trae el id de la reserva o del ticket, así que
   * cada tipo lleva a su sección. `null` si el usuario no puede entrar a esa sección.
   */
  destino: (tipo: TipoAviso) => string | null;
}

/** Bandeja de avisos (X3, WEB-015): `GET /notificaciones` paginado, marcar uno o todos y abrir. */
export const BandejaAvisos: React.FC<Props> = ({ destino }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const pagina = Math.max(1, Number(params.get('p')) || 1);
  const fijarContador = useAvisosStore((s) => s.fijar);
  const [data, setData] = useState<PaginaAvisos | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const res = await avisosRepo.listar(pagina);
      setData(res);
      fijarContador(res.sinLeer);
    } catch (err) {
      setError(err);
    }
  }, [pagina, fijarContador]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const marcar = async (id: string) => {
    setOcupado(true);
    try {
      await avisosRepo.marcarLeido(id);
      await cargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo marcar el aviso como leído.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const marcarTodos = async () => {
    setOcupado(true);
    try {
      const n = await avisosRepo.marcarTodos();
      showToast(n === 1 ? 'Marcamos 1 aviso como leído.' : `Marcamos ${n} avisos como leídos.`, 'success');
      await cargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron marcar los avisos.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const abrir = async (id: string, leido: boolean, ruta: string) => {
    if (!leido) {
      try {
        await avisosRepo.marcarLeido(id);
        fijarContador(Math.max(0, (data?.sinLeer ?? 1) - 1));
      } catch (err) {
        showToast(getErrorMessage(err, 'No se pudo marcar el aviso como leído.'), 'error');
      }
    }
    navigate(ruta);
  };

  return (
    <div className="proto-pane">
      <div className="proto-card">
        <div className="cardhead">
          <div className="t">
            Avisos {data ? `(${data.sinLeer} sin leer)` : ''}
          </div>
          <button type="button" className="tbtn" disabled={ocupado || !data || data.sinLeer === 0} onClick={marcarTodos}>
            Marcar todos como leídos
          </button>
        </div>

        {error ? (
          <ErrorState message={getErrorMessage(error, 'No se pudieron cargar los avisos.')} onRetry={cargar} />
        ) : !data ? (
          <LoadingSkeleton rows={4} />
        ) : data.items.length === 0 ? (
          <div className="proto-muted" style={{ padding: 16 }}>
            No tienes avisos.
          </div>
        ) : (
          <>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.items.map((a) => {
                const ruta = destino(a.tipo);
                return (
                  <li
                    key={a.id}
                    className="vitem"
                    data-testid="aviso"
                    style={{ background: a.leido ? '#fff' : '#fdf6f2', alignItems: 'flex-start', gap: 12 }}
                  >
                    <div className="info" style={{ flex: 1, minWidth: 0 }}>
                      <div className="nm">
                        {!a.leido && <span className="proto-badge b-tang" style={{ marginRight: 6 }}>Nuevo</span>}
                        {ETIQUETA_AVISO[a.tipo] ?? a.tipo}
                      </div>
                      <div style={{ fontSize: 12.5 }}>{a.mensaje}</div>
                      <div className="proto-muted" style={{ fontSize: 11 }}>
                        {formatDateTime(a.fecha)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {ruta && (
                        <button type="button" className="tbtn pri" disabled={ocupado} onClick={() => abrir(a.id, a.leido, ruta)}>
                          Abrir
                        </button>
                      )}
                      {!a.leido && (
                        <button type="button" className="tbtn" disabled={ocupado} onClick={() => marcar(a.id)}>
                          Marcar como leído
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Paginador
              pagina={data.pagina}
              limite={data.limite}
              total={data.total}
              disabled={ocupado}
              onCambiar={(p) => setParams(p > 1 ? { p: String(p) } : {}, { replace: true })}
            />
          </>
        )}
      </div>
    </div>
  );
};
