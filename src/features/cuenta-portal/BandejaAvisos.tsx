import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Bell, CalendarDays, CheckCheck, LifeBuoy, ShieldCheck, Undo2, Wallet } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { PageHead } from '@/components/ui/PageHead';
import { Paginador } from '@/components/ui/Paginador';
import { getErrorMessage } from '@/lib/api';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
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

/** Ícono de cada aviso, como el prototipo: reserva, ticket, verificación, liquidación, reembolso; el resto, la campana. */
const ICONO: Partial<Record<TipoAviso, React.ComponentType>> = {
  reserva_confirmada: CalendarDays,
  reserva_reprogramada: CalendarDays,
  reserva_cancelada: CalendarDays,
  reserva_requiere_revision: CalendarDays,
  personal_asignado: CalendarDays,
  personal_en_camino: CalendarDays,
  servicio_iniciado: CalendarDays,
  servicio_completado: CalendarDays,
  ticket_respondido: LifeBuoy,
  ticket_abierto: LifeBuoy,
  ticket_sla_por_vencer: LifeBuoy,
  incidencia_reportada: LifeBuoy,
  verificacion_pendiente: ShieldCheck,
  pago_procesado: Wallet,
  reembolso_procesado: Undo2,
};

/** Valor del chip en la URL → filtro `leida` de la API (BE-011). */
const FILTROS = { sin_leer: false, leidos: true } as const;
type Filtro = keyof typeof FILTROS | '';

/**
 * M16-V01 (administrador) y V05 (empresa) · Avisos (`/admin/avisos`, `/empresa/avisos`). `GET /notificaciones` paginado con los chips
 * «Todos / Sin leer / Leídos» (`?estado=sin_leer|leidos`, BE-011), marcar uno o todos y abrir. Los tres números salen de la API; la campana
 * del encabezado comparte el contador con esta bandeja.
 */
export const BandejaAvisos: React.FC<Props> = ({ destino }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const pagina = Math.max(1, Number(params.get('p')) || 1);
  const pedido = params.get('estado') ?? '';
  const estado: Filtro = pedido === 'sin_leer' || pedido === 'leidos' ? pedido : '';
  const fijarContador = useAvisosStore((s) => s.fijar);
  const [data, setData] = useState<PaginaAvisos | null>(null);
  const [totales, setTotales] = useState<{ todos: number; sinLeer: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const filtro = estado ? FILTROS[estado] : undefined;
      // Una consulta de un solo aviso da el total y el `sinLeer` de la cuenta para los tres chips, tenga o no filtro la lista.
      const [res, resumen] = await Promise.all([avisosRepo.listar(pagina, undefined, filtro), avisosRepo.listar(1, 1)]);
      setData(res);
      setTotales({ todos: resumen.total, sinLeer: resumen.sinLeer });
      fijarContador(res.sinLeer);
    } catch (err) {
      setError(err);
    }
  }, [pagina, estado, fijarContador]);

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

  const cambiarFiltro = (valor: string) => {
    const siguiente = new URLSearchParams(params);
    siguiente.delete('p');
    if (valor) siguiente.set('estado', valor);
    else siguiente.delete('estado');
    setParams(siguiente, { replace: true });
  };

  const sinLeer = totales?.sinLeer ?? data?.sinLeer;

  return (
    <>
      <PageHead titulo="Avisos" subtitulo={sinLeer === undefined ? undefined : `${sinLeer} sin leer`}>
        <button type="button" className="btn" disabled={ocupado || !data || data.sinLeer === 0} onClick={marcarTodos}>
          <CheckCheck className="i14" />
          Marcar todos como leídos
        </button>
      </PageHead>

      <div className="toolbar">
        <FiltrosEstado
          opciones={[
            { valor: '', etiqueta: 'Todos', contador: totales?.todos ?? null },
            { valor: 'sin_leer', etiqueta: 'Sin leer', contador: totales?.sinLeer ?? null },
            { valor: 'leidos', etiqueta: 'Leídos', contador: totales ? totales.todos - totales.sinLeer : null },
          ]}
          valor={estado}
          onCambiar={cambiarFiltro}
        />
      </div>

      {error ? (
        <ErrorState message={getErrorMessage(error, 'No se pudieron cargar los avisos.')} onRetry={cargar} />
      ) : !data ? (
        <LoadingSkeleton rows={4} />
      ) : data.items.length === 0 ? (
        <section className="card">
          <EmptyState title="No tienes avisos" description="" icon={<Bell />} />
        </section>
      ) : (
        <>
          <section className="card">
            <div>
              {data.items.map((a) => {
                const ruta = destino(a.tipo);
                const Icono = ICONO[a.tipo] ?? Bell;
                return (
                  <div key={a.id} className="review" data-testid="aviso" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {a.leido ? <span style={{ width: 8 }} /> : <span className="unread" aria-label="Nuevo" />}
                    <span
                      className="dotc"
                      title={ETIQUETA_AVISO[a.tipo] ?? a.tipo}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        display: 'grid',
                        placeItems: 'center',
                        background: 'var(--subtle)',
                        color: 'var(--wine)',
                        flexShrink: 0,
                      }}
                    >
                      <Icono />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={a.leido ? undefined : { fontWeight: 600 }}>{a.mensaje}</div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {fechaHoraDeReserva(a.fecha)}
                      </div>
                    </div>
                    {ruta && (
                      <button type="button" className="btn sm" disabled={ocupado} onClick={() => abrir(a.id, a.leido, ruta)}>
                        <ArrowUpRight className="i14" />
                        Abrir
                      </button>
                    )}
                    {!a.leido && (
                      <button type="button" className="btn sm ghost" disabled={ocupado} onClick={() => marcar(a.id)}>
                        Marcar como leído
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          {data.total > data.limite && (
            <Paginador
              pagina={data.pagina}
              limite={data.limite}
              total={data.total}
              disabled={ocupado}
              onCambiar={(p) => {
                const siguiente = new URLSearchParams(params);
                if (p > 1) siguiente.set('p', String(p));
                else siguiente.delete('p');
                setParams(siguiente, { replace: true });
              }}
            />
          )}
        </>
      )}
    </>
  );
};
