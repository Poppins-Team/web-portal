import React, { useCallback, useEffect, useState } from 'react';
import { CirclePlus, Pencil, Plus, Sparkles, X } from 'lucide-react';
import { esCancelado } from '@/repositories';
import type { CatalogService, CompanyAddon } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AdicionalesEmpresa } from './AdicionalesEmpresa';
import { EsqueletoServicios } from './EsqueletoServicios';
import { PanelServicio } from './PanelServicio';
import { SolicitarCategoria } from './SolicitarCategoria';
import { horas, precioReferencia } from './formato';

/** Etiqueta y tono del estado de una categoría en la empresa (`est` del prototipo). */
function estadoOferta(s: CatalogService): { texto: string; tono: 'neu' | 'warn' | 'ok' } {
  if (s.retired) return { texto: 'Retirada del catálogo', tono: 'neu' };
  if (!s.offered) return { texto: 'No ofrecido', tono: 'neu' };
  if (s.paused) return { texto: 'Pausado', tono: 'warn' };
  return { texto: 'Ofrecido', tono: 'ok' };
}

/** La referencia de Poppins de la tarjeta (BE-005): «Referencia de Poppins: RD$4,200.00 · 4 h». */
const LineaReferencia: React.FC<{ s: CatalogService }> = ({ s }) => {
  const ref = precioReferencia(s.referencePrice, s.referenceMinutes);
  return (
    <div className="muted" style={{ fontSize: '11.5px', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      Referencia de Poppins: <b style={{ color: 'var(--ink)' }}>{ref.precio}</b> · {ref.duracion}
    </div>
  );
};

/** El texto del catálogo cierra con punto en la tarjeta de un servicio que todavía no se ofrece. */
const conPunto = (texto: string) => (/[.!?…]$/.test(texto.trim()) ? texto : `${texto}.`);

/**
 * M05-V03 · Servicios de la empresa: una tarjeta por categoría del catálogo con su estado en la empresa (ofrecida,
 * pausada o no ofrecida), el precio y la duración que fija la empresa, la referencia de Poppins (BE-005) y una descripción
 * propia de la oferta. Una categoría retirada del catálogo que la empresa todavía ofrece sale como «Retirada del catálogo»:
 * no se puede editar ni pausar, solo dejar de ofrecer. Debajo van los servicios adicionales; «Solicitar una categoría»
 * abre un ticket `solicitud_categoria`.
 *
 * Y4: la misma pantalla sirve al backoffice (`/admin/empresas/{id}/servicios`): el panel lleva el motivo y la cabecera
 * de la página no se repite; pedir una categoría es solo del portal.
 */
export const ServicesCatalogView: React.FC = () => {
  const { catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const soloLectura = useSoloLecturaEmpresa();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [adicionales, setAdicionales] = useState<CompanyAddon[]>([]);
  const [cargandoAdicionales, setCargandoAdicionales] = useState(true);
  const [errorAdicionales, setErrorAdicionales] = useState<string | null>(null);
  const [editing, setEditing] = useState<CatalogService | null>(null);
  const [toRemove, setToRemove] = useState<CatalogService | null>(null);
  const [removing, setRemoving] = useState(false);
  const [pausing, setPausing] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const fetchServices = useCallback(async () => {
    try {
      setError(null);
      setServices(await catalogRepository.list());
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el catálogo.'));
    } finally {
      setLoading(false);
    }
  }, [catalogRepository]);

  const fetchAdicionales = useCallback(async () => {
    try {
      setErrorAdicionales(null);
      setAdicionales(await catalogRepository.listAddons());
    } catch (err) {
      setErrorAdicionales(getErrorMessage(err, 'No fue posible cargar los servicios adicionales.'));
    } finally {
      setCargandoAdicionales(false);
    }
  }, [catalogRepository]);

  useEffect(() => {
    void fetchServices();
    void fetchAdicionales();
  }, [fetchServices, fetchAdicionales]);

  const reintentar = () => {
    setLoading(true);
    void fetchServices();
  };

  const reintentarAdicionales = () => {
    setCargandoAdicionales(true);
    void fetchAdicionales();
  };

  const togglePause = async (s: CatalogService) => {
    setPausing(s.id);
    try {
      await catalogRepository.save(s.id, { paused: !s.paused });
      showToast(s.paused ? `${s.name} vuelve a estar visible.` : `${s.name} queda pausado.`, 'success');
      await fetchServices();
    } catch (err) {
      if (esCancelado(err)) return;
      showToast('No se pudo cambiar la pausa.', 'error', getErrorMessage(err));
    } finally {
      setPausing(null);
    }
  };

  const handleRemove = async (servicio: CatalogService | null = toRemove) => {
    if (!servicio) return;
    setRemoving(true);
    try {
      await catalogRepository.stopOffering(servicio.id, servicio.name);
      showToast('Dejaste de ofrecer el servicio.', 'warning');
      setToRemove(null);
      await fetchServices();
    } catch (err) {
      if (esCancelado(err)) return;
      // 409 de la API (p. ej. reservas activas): se muestra su mensaje.
      showToast('No se pudo dejar de ofrecer el servicio.', 'error', getErrorMessage(err));
      setToRemove(null);
    } finally {
      setRemoving(false);
    }
  };

  const cabecera = !enBackoffice && (
    <PageHead titulo="Servicios" subtitulo="Lo que ofreces a los hogares, con tu precio y duración">
      {!soloLectura && (
        <button type="button" className="btn" onClick={() => setRequesting(true)}>
          <CirclePlus className="i14" />
          Solicitar una categoría
        </button>
      )}
    </PageHead>
  );

  if (loading && services.length === 0) return <EsqueletoServicios sinCabecera={enBackoffice} />;
  if (error) {
    return (
      <>
        {cabecera}
        <ErrorState message={error} onRetry={reintentar} />
      </>
    );
  }

  const ofrecidos = services.filter((s) => s.offered && !s.paused && !s.retired).length;
  const pausados = services.filter((s) => s.offered && s.paused && !s.retired).length;
  const noOfrecidos = services.filter((s) => !s.offered).length;
  const adicionalesOfrecidos = errorAdicionales || cargandoAdicionales ? '—' : adicionales.filter((a) => a.offered).length;

  return (
    <>
      {cabecera}
      <Conteos
        items={[
          { valor: ofrecidos, etiqueta: 'Servicios ofrecidos', tono: 'ok' },
          { valor: pausados, etiqueta: 'Pausados', tono: 'warn' },
          { valor: noOfrecidos, etiqueta: 'No ofrecidos', tono: 'neu' },
          { valor: adicionalesOfrecidos, etiqueta: 'Adicionales ofrecidos', tono: 'tang' },
        ]}
      />

      {services.length === 0 ? (
        <EmptyState title="Sin servicios" description="El catálogo todavía no tiene servicios." />
      ) : (
        <div className="grid3">
          {services.map((s) => {
            const estado = estadoOferta(s);
            return (
              <section key={s.id} className="ecard">
                <div className="eh">
                  <span className="ico">
                    <Sparkles />
                  </span>
                  <h3>{s.name}</h3>
                  <span className="r">
                    <Badge tono={estado.tono}>{estado.texto}</Badge>
                  </span>
                </div>
                <div className="eb">
                  {s.offered ? (
                    <>
                      <div className="frow">
                        <div>
                          <div className="muted" style={{ fontSize: '11.5px' }}>
                            Precio base (sin ITBIS)
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 700 }}>{s.price === null ? '—' : dineroRD(s.price)}</div>
                        </div>
                        <div>
                          <div className="muted" style={{ fontSize: '11.5px' }}>
                            Duración
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 700 }}>{s.durationMinutes === null ? '—' : horas(s.durationMinutes)}</div>
                        </div>
                      </div>
                      <LineaReferencia s={s} />
                      <div>
                        <div className="muted" style={{ fontSize: '11.5px', marginBottom: 3 }}>
                          Tu descripción
                        </div>
                        <div>{s.ownDescription || s.description || '—'}</div>
                      </div>
                      {!s.retired && (
                        <label className="switch">
                          <input
                            type="checkbox"
                            role="switch"
                            aria-label={`Pausado: ${s.name}`}
                            checked={s.paused}
                            disabled={soloLectura || pausing === s.id}
                            onChange={() => void togglePause(s)}
                          />
                          Pausado: no aparece a los hogares por ahora
                        </label>
                      )}
                      {!soloLectura && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {!s.retired && (
                            <button type="button" className="btn sm" onClick={() => setEditing(s)} aria-label={`Editar precio y duración: ${s.name}`}>
                              <Pencil className="i14" />
                              Editar precio y duración
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn sm dg"
                            onClick={() => (enBackoffice ? void handleRemove(s) : setToRemove(s))}
                            aria-label={`Dejar de ofrecer: ${s.name}`}
                          >
                            <X className="i14" />
                            Dejar de ofrecer
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {s.description && (
                        <p className="muted" style={{ margin: 0 }}>
                          {conPunto(s.description)}
                        </p>
                      )}
                      <LineaReferencia s={s} />
                      {!soloLectura && (
                        <div>
                          <button type="button" className="btn sm pri" onClick={() => setEditing(s)} aria-label={`Ofrecer este servicio: ${s.name}`}>
                            <Plus className="i14" />
                            Ofrecer este servicio
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <AdicionalesEmpresa
          adicionales={adicionales}
          cargando={cargandoAdicionales}
          error={errorAdicionales}
          soloLectura={soloLectura}
          onReintentar={reintentarAdicionales}
          onCambio={fetchAdicionales}
        />
      </div>

      {editing && (
        <PanelServicio servicio={editing} enBackoffice={enBackoffice} onClose={() => setEditing(null)} onGuardado={fetchServices} />
      )}

      <ConfirmDialog
        isOpen={toRemove !== null}
        onCancel={() => setToRemove(null)}
        onConfirm={() => void handleRemove()}
        title="¿Dejar de ofrecer este servicio?"
        description={`${toRemove?.name ?? ''} deja de aparecer a los hogares. Las reservas ya hechas se mantienen.${
          toRemove?.retired ? ' Como ya no está en el catálogo de Poppins, no podrás volver a ofrecerlo.' : ''
        }`}
        confirmLabel="Sí, dejar de ofrecer"
        variant="danger"
        isLoading={removing}
      />

      {!enBackoffice && <SolicitarCategoria isOpen={requesting} onClose={() => setRequesting(false)} />}
    </>
  );
};

export default ServicesCatalogView;
