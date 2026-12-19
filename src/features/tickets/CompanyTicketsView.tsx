import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Plus, Send } from 'lucide-react';
import { bookingRepository, companyTicketRepository } from '@/repositories';
import type { CompanyTicket, Page, TicketStatus } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Buscador } from '@/components/ui/Buscador';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { PageHead } from '@/components/ui/PageHead';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { Resaltado } from '@/components/ui/Persona';
import { ESTADO_TICKET, PRIORIDAD_TICKET } from '@/components/ui/estadosInsignia';
import { PanelCrearTicket } from '@/features/reservas/PanelCrearTicket';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { useRefresco } from '@/hooks/useRefresco';
import { getErrorMessage } from '@/lib/api';
import { useSoloLectura } from '@/store/authStore';
import { cn } from '@/utils/cn';
import { fechaSD } from '@/utils/dates';
import { fechaCorta, fechaHoraSD } from '@/utils/formato';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { showToast } from '@/utils/toast';
import { MensajesTicket } from './HiloTicket';

const CHIPS: Array<['' | TicketStatus, string]> = [
  ['', 'Todos'],
  ['abierto', 'Abiertos'],
  ['en_proceso', 'En proceso'],
  ['respondido', 'Respondidos'],
  ['resuelto', 'Resueltos'],
];
const AUTORES = { hogar: 'Hogar', empresa: 'Tu empresa', soporte: 'Soporte Poppins' };

/** M13-V05 · El hilo del ticket escogido y la respuesta de la empresa. */
const DetalleEmpresa: React.FC<{ id: string; onCambio: () => void }> = ({ id, onCambio }) => {
  const soloLectura = useSoloLectura();
  const [ticket, setTicket] = useState<CompanyTicket | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [codigo, setCodigo] = useState<string>();
  const [respuesta, setRespuesta] = useState('');
  const [sinRespuesta, setSinRespuesta] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setTicket(await companyTicketRepository.getById(id));
    } catch (err) {
      setError(err);
    }
  }, [id]);

  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar());

  const idReserva = ticket?.bookingId;
  useEffect(() => {
    if (!idReserva) return;
    let vigente = true;
    bookingRepository
      .getById(idReserva)
      .then((r) => vigente && setCodigo(r?.code))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [idReserva]);

  if (error) {
    return (
      <section className="card">
        <ErrorDetalle error={error} entidad="Ticket" onRetry={() => void cargar()} />
      </section>
    );
  }
  if (!ticket) {
    return (
      <section className="card cb">
        <LoadingSkeleton rows={4} />
      </section>
    );
  }

  const resuelto = ticket.status === 'resuelto';

  const responder = async () => {
    if (!respuesta.trim()) {
      setSinRespuesta(true);
      showToast('Escribe la respuesta.', 'error');
      return;
    }
    setEnviando(true);
    try {
      setTicket(await companyTicketRepository.reply(ticket.id, respuesta));
      setRespuesta('');
      showToast('Respuesta enviada al equipo de soporte.', 'success');
      onCambio();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar la respuesta.'), 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="card">
      <div className="ch" style={{ flexWrap: 'wrap' }}>
        <div>
          <h3>
            <span className="mono">{ticket.code}</span> · {TICKET_TYPE_LABELS[ticket.type]}
          </h3>
          <div className="d">
            Abierto el {fechaHoraSD(ticket.createdAt)} · Prioridad asignada por el sistema: <b>{PRIORIDAD_TICKET[ticket.priority][0]}</b>
            {!resuelto && ticket.slaDueAt && ` · Respuesta antes de ${fechaHoraSD(ticket.slaDueAt)}`}
          </div>
        </div>
        <div className="r">
          <Badge tono={ESTADO_TICKET[ticket.status][1]}>{ESTADO_TICKET[ticket.status][0]}</Badge>
          {ticket.bookingId && (
            <Link className="btn sm" to={`/empresa/reservas/${ticket.bookingId}`}>
              <CalendarDays className="i14" />
              Ver reserva {codigo}
            </Link>
          )}
        </div>
      </div>
      <MensajesTicket mensajes={ticket.messages} propio="empresa" autores={AUTORES} />
      {resuelto ? (
        <div className="cb" style={{ paddingTop: 14 }}>
          <p className="note" style={{ margin: 0 }}>
            <BadgeCheck />
            <span>
              {ticket.resolution && (
                <>
                  <b>Resolución:</b> {ticket.resolution}{' '}
                </>
              )}
              Este ticket está resuelto y no admite nuevas respuestas.
            </span>
          </p>
        </div>
      ) : (
        !soloLectura && (
          <div className="cb" style={{ paddingTop: 14 }}>
            <div className="field">
              <textarea
                className={cn('inp', sinRespuesta && 'err')}
                aria-label="Responder al ticket"
                placeholder="Escribe una respuesta para el equipo de soporte…"
                maxLength={4000}
                value={respuesta}
                onChange={(e) => {
                  setRespuesta(e.target.value);
                  setSinRespuesta(false);
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
              <button type="button" className="btn pri" disabled={enviando} onClick={() => void responder()}>
                <Send className="i14" />
                Enviar respuesta
              </button>
            </div>
          </div>
        )
      )}
    </section>
  );
};

/**
 * M13-V05 · Tickets de la empresa (`/empresa/tickets`): el estado, la búsqueda (`q`) y la página los filtra el servidor
 * (BE-010) y viven en la URL; el ticket escogido es `?id=`, o el primero. La prioridad la fija el servidor.
 */
export const CompanyTicketsView: React.FC = () => {
  const soloLectura = useSoloLectura();
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const estado = (params.get('estado') ?? '') as '' | TicketStatus;
  const q = params.get('q') ?? '';
  const pagina = Math.max(1, Number(params.get('p')) || 1);
  const [data, setData] = useState<Page<CompanyTicket> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [creando, setCreando] = useState(false);

  const poner = (cambios: Record<string, string | undefined>) => {
    setParams(
      (p) => {
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor) p.set(clave, valor);
          else p.delete(clave);
        }
        return p;
      },
      { replace: true }
    );
  };

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setLoading(true);
        setError(null);
        setData(await companyTicketRepository.list({ pagina, limite: TAMANO_PAGINA, estado: estado || undefined, q }));
      } catch (err) {
        if (!silencioso) setError(err);
      } finally {
        if (!silencioso) setLoading(false);
      }
    },
    [pagina, estado, q]
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  const { contadores, recargar } = useContadoresEstado({
    estados: CHIPS.map(([valor]) => valor),
    clave: `empresa-tickets|${q}`,
    consultar: async (e) => (await companyTicketRepository.list({ pagina: 1, limite: 1, estado: (e || undefined) as TicketStatus | undefined, q })).total,
  });

  const items = data?.items ?? [];
  const escogido = params.get('id') || items[0]?.id || '';
  const cambio = () => {
    void cargar(true);
    recargar();
  };
  const enlace = (id: string) => {
    const p = new URLSearchParams(search);
    p.set('id', id);
    return { search: `?${p.toString()}` };
  };

  return (
    <>
      <PageHead titulo="Tickets" subtitulo="Conversaciones con el equipo de soporte de Poppins">
        {!soloLectura && (
          <button type="button" className="btn pri" onClick={() => setCreando(true)}>
            <Plus className="i14" />
            Nuevo ticket
          </button>
        )}
      </PageHead>

      <div className="toolbar">
        <FiltrosEstado
          opciones={CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }))}
          valor={estado}
          onCambiar={(v) => poner({ estado: v, p: undefined, id: undefined })}
        />
      </div>

      {error ? (
        <ErrorDetalle error={error} entidad="Tickets" onRetry={() => void cargar()} />
      ) : !data ? (
        <TarjetaTablaEsqueleto filas={6} />
      ) : (
        <div className="md">
          <section className="card" aria-label="Tickets">
            <div className="ch">
              <div style={{ flex: 1, minWidth: 0 }}>
                <Buscador
                  valor={q}
                  onBuscar={(texto) => poner({ q: texto, p: undefined, id: undefined })}
                  etiqueta="Buscar tickets"
                  placeholder="Código o tipo de ticket…"
                  ocupado={loading && Boolean(q)}
                />
              </div>
            </div>
            {items.length === 0 ? (
              <EmptyState title={q || estado ? 'Sin tickets con estos filtros' : 'Aún no tienes tickets de soporte'} description="" />
            ) : (
              items.map((t) => (
                <Link key={t.id} to={enlace(t.id)} className={cn('tk', t.id === escogido && 'on')}>
                  <div className="r1">
                    <span className="c mono">
                      <Resaltado texto={t.code} buscado={q} />
                    </span>
                    <Badge tono={ESTADO_TICKET[t.status][1]}>{ESTADO_TICKET[t.status][0]}</Badge>
                    <span className="d">{fechaCorta(fechaSD(t.updatedAt))}</span>
                  </div>
                  <div style={{ fontSize: 12.5 }}>{TICKET_TYPE_LABELS[t.type]}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {t.bookingId ? 'Reserva asociada' : 'Sin reserva asociada'} · Prioridad {PRIORIDAD_TICKET[t.priority][0].toLowerCase()}
                  </div>
                </Link>
              ))
            )}
            {data.total > data.limit && (
              <Paginador
                pagina={data.page}
                limite={data.limit}
                total={data.total}
                unidad="tickets"
                disabled={loading}
                onCambiar={(p) => poner({ p: p > 1 ? String(p) : undefined, id: undefined })}
              />
            )}
          </section>
          {escogido ? <DetalleEmpresa key={escogido} id={escogido} onCambio={cambio} /> : <section className="card" />}
        </div>
      )}

      {creando && (
        <PanelCrearTicket
          onClose={() => setCreando(false)}
          onCreado={(t) => {
            showToast(`Creamos ${t.code}.`, 'success');
            poner({ id: t.id, estado: undefined, q: undefined, p: undefined });
            cambio();
          }}
        />
      )}
    </>
  );
};

export default CompanyTicketsView;
