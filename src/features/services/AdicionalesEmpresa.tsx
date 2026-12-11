import React, { useCallback, useEffect, useState } from 'react';
import { AVISO_PRECIO_RESERVAS, esCancelado } from '@/repositories';
import { useEnBackoffice, useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import type { CompanyAddon } from '@/types';
import { formatCurrencyRD } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

/**
 * Servicios adicionales de la empresa: los del catálogo (`/catalogo/servicios-adicionales`) con su
 * precio y su pausa en la empresa (`/empresa/servicios-adicionales`). Ofrecer y editar el precio van
 * por `PUT …/{id}`, la pausa por `PUT` con `activo` y quitarlo por `DELETE`.
 *
 * Y4: en el backoffice usa `/admin/empresas/{id}/servicios-adicionales` y el diálogo del motivo (que también confirma).
 */
export const AdicionalesEmpresa: React.FC<{ soloLectura: boolean }> = ({ soloLectura }) => {
  const { addToast } = useUIStore();
  const { catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const [adicionales, setAdicionales] = useState<CompanyAddon[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<CompanyAddon | null>(null);
  const [precio, setPrecio] = useState('');
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [pausando, setPausando] = useState<string | null>(null);
  const [aQuitar, setAQuitar] = useState<CompanyAddon | null>(null);
  const [quitando, setQuitando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);
      setAdicionales(await catalogRepository.listAddons());
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar los servicios adicionales.'));
    } finally {
      setCargando(false);
    }
  }, [catalogRepository]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const abrir = (a: CompanyAddon) => {
    setEditando(a);
    setPrecio(a.price === null ? '' : String(a.price));
    setErrorForm(null);
  };

  const guardar = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editando) return;
    const valor = Number(precio);
    if (precio.trim() === '' || !Number.isFinite(valor) || valor < 0) {
      setErrorForm('Escribe un precio válido en RD$.');
      return;
    }
    setGuardando(true);
    setErrorForm(null);
    try {
      await catalogRepository.saveAddon(editando.id, { price: valor }, editando.name);
      addToast({
        title: editando.offered ? 'Precio actualizado' : 'Adicional ofrecido',
        description: `"${editando.name}" quedó en tu catálogo. Las reservas existentes conservan su precio.`,
        type: 'success',
      });
      setEditando(null);
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      setErrorForm(getErrorMessage(err, 'No se pudo guardar el adicional.'));
    } finally {
      setGuardando(false);
    }
  };

  const cambiarPausa = async (a: CompanyAddon) => {
    setPausando(a.id);
    try {
      await catalogRepository.saveAddon(a.id, { paused: !a.paused }, a.name);
      addToast({
        title: a.paused ? 'Adicional reanudado' : 'Adicional pausado',
        description: a.paused
          ? `Los hogares vuelven a ver "${a.name}".`
          : `"${a.name}" no se podrá agregar a reservas nuevas hasta que lo reanudes.`,
        type: 'success',
      });
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      addToast({ title: 'No se pudo cambiar la pausa', description: getErrorMessage(err), type: 'error' });
    } finally {
      setPausando(null);
    }
  };

  const quitar = async (adicional: CompanyAddon | null = aQuitar) => {
    if (!adicional) return;
    setQuitando(true);
    try {
      await catalogRepository.removeAddon(adicional.id, adicional.name);
      addToast({ title: 'Adicional quitado', description: `Ya no se ofrece "${adicional.name}".`, type: 'success' });
      setAQuitar(null);
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      addToast({ title: 'No se pudo quitar el adicional', description: getErrorMessage(err), type: 'error' });
      setAQuitar(null);
    } finally {
      setQuitando(false);
    }
  };

  return (
    <section aria-label="Servicios adicionales" style={{ marginTop: 22 }}>
      <div className="cardhead" style={{ marginBottom: 8 }}>
        <div className="t">Servicios adicionales</div>
        <span className="proto-muted" style={{ fontSize: 12 }}>
          Extras que el hogar puede sumar a una reserva. Tú fijas el precio de cada uno.
        </span>
      </div>
      {cargando && adicionales.length === 0 ? (
        <LoadingSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={cargar} />
      ) : (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Adicional</th>
                <th>Estado</th>
                <th>Precio</th>
                <th>Pausado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {adicionales.length === 0 && (
                <tr>
                  <td colSpan={5} className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                    El catálogo todavía no tiene servicios adicionales.
                  </td>
                </tr>
              )}
              {adicionales.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b style={{ color: 'var(--wine)', fontSize: 13 }}>{a.name}</b>
                  </td>
                  <td>
                    {!a.offered ? (
                      <span className="proto-badge b-gray">No ofrecido</span>
                    ) : a.paused ? (
                      <span className="proto-badge b-warn">Pausado</span>
                    ) : (
                      <span className="proto-badge b-ok">Ofrecido</span>
                    )}
                  </td>
                  <td>{a.price === null ? '—' : formatCurrencyRD(a.price)}</td>
                  <td>
                    {a.offered ? (
                      <input
                        type="checkbox"
                        role="switch"
                        aria-label={`Pausado: ${a.name}`}
                        checked={a.paused}
                        disabled={soloLectura || pausando === a.id}
                        onChange={() => void cambiarPausa(a)}
                      />
                    ) : (
                      '—'
                    )}
                  </td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    {!soloLectura && (
                      <button className={`tbtn ${a.offered ? '' : 'pri'}`} onClick={() => abrir(a)} aria-label={`${a.offered ? 'Editar precio' : 'Ofrecer'}: ${a.name}`}>
                        {a.offered ? 'Editar precio' : 'Ofrecer'}
                      </button>
                    )}
                    {!soloLectura && a.offered && (
                      <button className="tbtn dg" onClick={() => (enBackoffice ? void quitar(a) : setAQuitar(a))} aria-label={`Quitar: ${a.name}`}>
                        Quitar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        isOpen={editando !== null}
        onClose={() => setEditando(null)}
        title={editando?.offered ? `Precio de ${editando.name}` : `Ofrecer: ${editando?.name ?? ''}`}
        description={AVISO_PRECIO_RESERVAS}
        footer={
          <>
            <button className="tbtn" onClick={() => setEditando(null)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={() => void guardar()} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {errorForm && (
            <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, fontSize: 12 }}>
              {errorForm}
            </div>
          )}
          <div>
            <label htmlFor="adc-precio" style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
              Precio del adicional (RD$, sin ITBIS)
            </label>
            <input
              id="adc-precio"
              type="number"
              min={0}
              step="0.01"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', font: 'inherit', fontSize: 12.5 }}
            />
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        isOpen={aQuitar !== null}
        onCancel={() => setAQuitar(null)}
        onConfirm={() => void quitar()}
        title="¿Quitar este adicional?"
        description={`"${aQuitar?.name ?? ''}" dejará de aparecer para los hogares. Las reservas que ya lo incluyen no cambian.`}
        confirmLabel="Sí, quitar"
        cancelLabel="Volver"
        variant="danger"
        isLoading={quitando}
      />
    </section>
  );
};
