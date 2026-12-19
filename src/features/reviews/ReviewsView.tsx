import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Estrellas } from '@/components/ui/Estrellas';
import { Badge } from '@/components/ui/Badge';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { SelectFiltro } from '@/components/ui/TarjetaFiltros';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { useFiltrosUrl } from '@/hooks/useFiltrosUrl';
import { useListaServidor } from '@/features/admin/hooks';
import { reviewRepository } from '@/repositories';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { getErrorMessage } from '@/lib/api';
import { useAuthStore, useSoloLectura } from '@/store/authStore';
import { fechaLarga } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import type { ReviewItem, ReviewSummary } from '@/types';

/** Chip → calificaciones que se piden (BE-012). «1–2 estrellas» pide las dos. */
const CALIFICACIONES: Record<string, number[] | undefined> = { '': undefined, '5': [5], '4': [4], '3': [3], '12': [1, 2] };
const CHIPS: Array<[string, string]> = [
  ['', 'Todas'],
  ['5', '5 estrellas'],
  ['4', '4 estrellas'],
  ['3', '3 estrellas'],
  ['12', '1–2 estrellas'],
];
const ORDEN: Array<[string, string]> = [
  ['', 'Más recientes'],
  ['mejor', 'Mejor calificación'],
  ['peor', 'Menor calificación'],
];
const POR_DEFECTO = { calificacion: '', orden: '', pagina: '1' };

const Resumen: React.FC<{ resumen: ReviewSummary }> = ({ resumen }) => {
  const { average, total, byStars } = resumen;
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <div className="cb" style={{ padding: '18px 20px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ fontSize: 38, fontWeight: 700, color: 'var(--wine)', lineHeight: 1 }}>{total > 0 ? average.toFixed(1) : '—'}</div>
        <div>
          <Estrellas valor={total > 0 ? average : 0} />
          <div className="muted" style={{ fontSize: 12, marginTop: 3 }}>
            Calificación de la empresa · {total} {total === 1 ? 'reseña' : 'reseñas'}
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 240, maxWidth: 420, padding: '8px 10px' }}>
          {([5, 4, 3, 2, 1] as const).map((n) => (
            <div key={n} style={{ display: 'grid', gridTemplateColumns: '74px 1fr 22px', gap: 8, alignItems: 'center', fontSize: 11.5, margin: '3px 0' }}>
              <span style={{ whiteSpace: 'nowrap' }}>
                {n} {n === 1 ? 'estrella' : 'estrellas'}
              </span>
              <div className="bar">
                <span style={{ width: `${total > 0 ? (byStars[n] / total) * 100 : 0}%` }} />
              </div>
              <span className="muted">{byStars[n]}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/** M12-P01 · Reportar. El motivo es obligatorio; sus límites son los del contrato. */
const DialogoReportar: React.FC<{ resena: ReviewItem; onCerrar: () => void; onHecho: () => void }> = ({ resena, onCerrar, onHecho }) => {
  const limites = RESTRICCIONES['POST /empresa/resenas/{id}/reportar'].campos.motivo;
  const [motivo, setMotivo] = useState('');
  const [invalido, setInvalido] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const id = React.useId();

  const reportar = async () => {
    const texto = motivo.trim();
    if (texto.length < limites.minLargo) {
      setInvalido(true);
      return;
    }
    try {
      setEnviando(true);
      await reviewRepository.report(resena.id, texto);
      showToast('Reportamos la reseña.', 'success');
      onHecho();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo reportar la reseña.'), 'error');
      setEnviando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<Flag />}
      title={`Reportar la reseña de ${resena.bookingCode}`}
      description="Poppins revisa el reporte; la reseña sigue visible y contando mientras tanto."
      confirmLabel="Reportar"
      isLoading={enviando}
      onConfirm={() => void reportar()}
      onCancel={onCerrar}
    >
      <div className="field">
        <label htmlFor={id}>
          Motivo <span className="req">*</span>
        </label>
        <textarea
          id={id}
          className={cn('inp', invalido && 'err')}
          aria-invalid={invalido}
          maxLength={limites.maxLargo}
          placeholder="Ej.: El comentario no corresponde al servicio que hicimos."
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value);
            setInvalido(false);
          }}
        />
      </div>
    </ConfirmDialog>
  );
};

/**
 * M12-V02 · Reseñas de la empresa. Resumen (BE-012: promedio, total y distribución de las no ocultas), chips por estrellas con el
 * `total` real de cada filtro, orden y página del servidor, todo en la URL. El contrato no trae autor ni servicio.
 */
export const ReviewsView: React.FC = () => {
  const soloLectura = useSoloLectura();
  const idEmpresa = useAuthStore((s) => s.user?.empresa?.idEmpresa);
  const { filtros, fijar } = useFiltrosUrl(POR_DEFECTO);
  const calificacion = filtros.calificacion in CALIFICACIONES ? filtros.calificacion : '';
  const orden = filtros.orden === 'mejor' || filtros.orden === 'peor' ? filtros.orden : '';
  const pagina = Math.max(1, Number(filtros.pagina) || 1);
  const [reportando, setReportando] = useState<ReviewItem | null>(null);

  const lista = useListaServidor<ReviewItem, Awaited<ReturnType<typeof reviewRepository.list>>>(
    () =>
      reviewRepository.list({
        calificacion: CALIFICACIONES[calificacion],
        orden: orden ? 'calificacion' : undefined,
        direccion: orden === 'mejor' ? 'desc' : orden === 'peor' ? 'asc' : undefined,
        pagina,
        limite: TAMANO_PAGINA,
      }),
    [calificacion, orden, pagina].join('|')
  );

  const { contadores } = useContadoresEstado({
    estados: CHIPS.map(([valor]) => valor),
    clave: `empresa-resenas|${idEmpresa}`,
    consultar: async (chip) => (await reviewRepository.list({ calificacion: CALIFICACIONES[chip], pagina: 1, limite: 1 })).total,
  });

  const data = lista.data;

  if (lista.loading && !data) return <EsqueletoPagina tipo="tabla" />;

  return (
    <>
      <PageHead titulo="Reseñas" subtitulo="Reseñas de tus servicios" />

      {data && !lista.error && <Resumen resumen={data.summary} />}

      <div className="toolbar">
        <FiltrosEstado
          opciones={CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }))}
          valor={calificacion}
          onCambiar={(v) => fijar({ calificacion: v })}
        />
        <span className="sp" />
        <SelectFiltro valor={orden} opciones={ORDEN} etiquetaAria="Ordenar reseñas" onCambiar={(v) => fijar({ orden: v })} />
      </div>

      <section className="card">
        {lista.error || !data ? (
          <ErrorState message={getErrorMessage(lista.error, 'No fue posible cargar las reseñas.')} onRetry={() => void lista.recargar()} />
        ) : data.items.length === 0 ? (
          <EmptyState title={!calificacion && data.total === 0 ? 'Aún no tienes reseñas' : 'Sin reseñas con este filtro'} description="" />
        ) : (
          <>
            {data.items.map((r) => (
              <div key={r.id} className="review">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <Estrellas valor={r.rating} />
                    <Link to={`/empresa/reservas/${r.bookingId}`} className="mono" style={{ fontWeight: 700, color: 'inherit' }}>
                      {r.bookingCode}
                    </Link>
                    <span className="muted" style={{ fontSize: 11.5 }}>
                      {fechaLarga(r.date)}
                    </span>
                    {r.status === 'reportada' && <Badge tono="warn">Reportada</Badge>}
                    {r.status === 'oculta' && <Badge tono="neu">Oculta</Badge>}
                  </div>
                  {r.status === 'visible' && !soloLectura && (
                    <button type="button" className="btn sm" onClick={() => setReportando(r)}>
                      <Flag className="i14" />
                      Reportar
                    </button>
                  )}
                </div>
                <p style={{ margin: '8px 0 0' }}>{r.comment ? r.comment : <span className="faint">Sin comentario.</span>}</p>
                {r.tags.length > 0 && (
                  <div className="chips" style={{ marginTop: 8 }}>
                    {r.tags.map((t) => (
                      <span key={t} className="chip">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {data.total > data.limit && (
              <Paginador pagina={data.page} limite={data.limit} total={data.total} unidad="reseñas" onCambiar={(p) => fijar({ pagina: String(p) })} />
            )}
          </>
        )}
      </section>

      {reportando && (
        <DialogoReportar
          resena={reportando}
          onCerrar={() => setReportando(null)}
          onHecho={() => {
            setReportando(null);
            void lista.recargar();
          }}
        />
      )}
    </>
  );
};

export default ReviewsView;
