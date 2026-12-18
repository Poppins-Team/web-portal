import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Flag } from 'lucide-react';
import type { Booking, BookingStatus, Page } from '@/types';
import { bookingRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { useRefresco } from '@/hooks/useRefresco';
import { dineroRD } from '@/utils/formato';
import { fechaDeReserva, horaDeReserva } from '@/features/reservas/formato';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { ESTADO_RESERVA } from '@/components/ui/estadosInsignia';
import { Resaltado } from '@/components/ui/Persona';

const ESTADOS: Array<[BookingStatus | '', string]> = [
  ['', 'Todas'],
  ['confirmada', 'Confirmadas'],
  ['completada', 'Completadas'],
  ['cancelada', 'Canceladas'],
];

const esEstado = (v: string | null): v is BookingStatus => ESTADOS.some(([valor]) => valor !== '' && valor === v);

const pedir = (staffId: string, estado: BookingStatus | '', q: string, pagina: number, limite: number) =>
  bookingRepository.list({
    staffId,
    status: estado || 'todas',
    q,
    pagina,
    limite,
  });

/**
 * M06-V05 · Reservas de una persona del personal (`GET /empresa/reservas?idPersonal=`). Estado, búsqueda por código y
 * página viven en la URL (`estado`, `q`, `pagina`) y los filtra y pagina la API; el número de cada chip es el `total`
 * real con `limite=1`.
 */
export const PerfilReservas: React.FC<{ idPersonal: string }> = ({ idPersonal }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const estado: BookingStatus | '' = esEstado(params.get('estado')) ? (params.get('estado') as BookingStatus) : '';
  const q = params.get('q') ?? '';
  const pagina = Math.max(1, Number(params.get('pagina')) || 1);

  const fijar = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(params);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    if (!('pagina' in cambios)) siguiente.delete('pagina');
    setParams(siguiente, { replace: true });
  };

  const [resultado, setResultado] = useState<Page<Booking> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setResultado(null);
        setError(null);
        setResultado(await pedir(idPersonal, estado, q, pagina, TAMANO_PAGINA));
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No fue posible cargar las reservas.'));
      }
    },
    [idPersonal, estado, q, pagina]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  const { contadores } = useContadoresEstado({
    estados: ESTADOS.map(([valor]) => valor),
    clave: `personal-reservas|${idPersonal}|${q}`,
    consultar: async (e) => (await pedir(idPersonal, e as BookingStatus | '', q, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = ESTADOS.map(([valor, etiqueta]) => ({
    valor,
    etiqueta,
    contador: contadores[valor] ?? null,
  }));

  const columnas: ColumnaTabla<Booking>[] = [
    {
      clave: 'reserva',
      titulo: 'Reserva',
      celda: (b) => (
        <>
          <b className="mono">
            <Resaltado texto={b.code} buscado={q} />
          </b>
          {b.requiresReview && (
            <>
              {' '}
              <Badge tono="bad" sinPunto title={b.reviewReason ?? undefined}>
                <Flag className="i14" />
                Revisar
              </Badge>
            </>
          )}
        </>
      ),
    },
    { clave: 'servicio', titulo: 'Servicio', celda: (b) => b.serviceName },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      celda: (b) => (
        <>
          {fechaDeReserva(b.startsAt)} <span className="muted">· {horaDeReserva(b.startsAt)}</span>
        </>
      ),
    },
    { clave: 'zona', titulo: 'Zona', celda: (b) => b.zone },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (b) => <Badge tono={ESTADO_RESERVA[b.status][1]}>{ESTADO_RESERVA[b.status][0]}</Badge>,
    },
    {
      clave: 'monto',
      titulo: 'Monto',
      num: true,
      celda: (b) => <b>{dineroRD(b.totalAmount)}</b>,
    },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (b) => (
        <Link className="btn sm" to={`/empresa/reservas/${b.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Ver
        </Link>
      ),
    },
  ];

  return (
    <section className="card">
      <div className="ch" style={{ flexWrap: 'wrap', gap: 10 }}>
        <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => fijar({ estado: v })} />
        <div className="r" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Buscador valor={q} onBuscar={(texto) => fijar({ q: texto })} etiqueta="Buscar reservas" placeholder="Código de la reserva…" />
        </div>
      </div>
      <div className="cb flush">
        {error && !resultado ? (
          <ErrorState message={error} onRetry={() => void cargar()} />
        ) : !resultado ? (
          <TarjetaTablaEsqueleto filas={5} />
        ) : resultado.items.length === 0 ? (
          <EmptyState
            title={estado || q ? 'No encontramos reservas' : 'Aún no tiene reservas'}
            description={estado || q ? 'Cambia el filtro o borra la búsqueda.' : 'Cuando se le asigne una reserva, aparece aquí.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={resultado.items} idFila={(b) => b.id} alAbrir={(b) => navigate(`/empresa/reservas/${b.id}`)} />
            <Paginador
              pagina={pagina}
              limite={TAMANO_PAGINA}
              total={resultado.total}
              unidad="reservas"
              onCambiar={(p) => fijar({ pagina: p > 1 ? String(p) : null })}
            />
          </>
        )}
      </div>
    </section>
  );
};
