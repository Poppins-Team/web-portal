import React, { useState } from 'react';
import { CirclePlus, Info, Pencil, Plus, X } from 'lucide-react';
import { esCancelado } from '@/repositories';
import { useEnBackoffice, useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import type { CompanyAddon } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, FormError } from '@/components/ui/ErrorState';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';

const PRECIO_MAX_RD: number = RESTRICCIONES['PUT /empresa/servicios-adicionales/{id}'].campos.precioCentavos.maximo / 100;

interface AdicionalesEmpresaProps {
  adicionales: CompanyAddon[];
  cargando: boolean;
  error: string | null;
  soloLectura: boolean;
  onReintentar: () => void;
  /** Se escribió en el servidor: la pantalla vuelve a pedir los adicionales. */
  onCambio: () => Promise<void> | void;
}

/** M05-P04 y M05-P06 · «Precio de {adicional}» y «Ofrecer {adicional}» (`PUT /empresa/servicios-adicionales/{id}`). */
const PanelPrecioAdicional: React.FC<{ adicional: CompanyAddon; onClose: () => void; onGuardado: () => Promise<void> | void }> = ({
  adicional,
  onClose,
  onGuardado,
}) => {
  const { catalogo } = useRepositoriosEmpresa();
  const [precio, setPrecio] = useState(adicional.price === null ? '' : String(adicional.price));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardar = async (): Promise<boolean> => {
    const valor = Number(precio);
    if (precio.trim() === '' || !Number.isFinite(valor) || valor < 0 || valor > PRECIO_MAX_RD) {
      setError(`Escribe un precio válido en RD$ (de 0 a ${dineroRD(PRECIO_MAX_RD)}).`);
      return false;
    }
    setError(null);
    setGuardando(true);
    try {
      await catalogo.saveAddon(adicional.id, { price: valor }, adicional.name);
      showToast(`Guardamos ${adicional.name}.`, 'success');
      await onGuardado();
      return true;
    } catch (err) {
      if (esCancelado(err)) return false;
      setError(getErrorMessage(err, 'No se pudo guardar el adicional.'));
      return false;
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={adicional.offered ? `Precio de ${adicional.name}` : `Ofrecer ${adicional.name}`}
      description="Servicio adicional que el hogar suma a la reserva"
      icon={<CirclePlus />}
      confirmLabel={adicional.offered ? 'Guardar precio' : 'Ofrecer adicional'}
      onConfirm={guardar}
      isLoading={guardando}
    >
      <div className="field">
        <label htmlFor="adc-precio">Precio (RD$, sin ITBIS)</label>
        <input
          id="adc-precio"
          className={cn('inp', error && 'err')}
          name="precio"
          type="number"
          min={0}
          step={25}
          required
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Las reservas ya hechas conservan el precio anterior.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M05-V03 · «Servicios adicionales» de la empresa: los del catálogo (`/catalogo/servicios-adicionales`) con su precio y su
 * pausa en la empresa (`/empresa/servicios-adicionales`). Ofrecer y editar el precio van por `PUT …/{id}`, la pausa por
 * `PUT` con `activo` y quitarlo por `DELETE`.
 *
 * Y4: en el backoffice usa `/admin/empresas/{id}/servicios-adicionales` y el diálogo del motivo (que también confirma).
 */
export const AdicionalesEmpresa: React.FC<AdicionalesEmpresaProps> = ({ adicionales, cargando, error, soloLectura, onReintentar, onCambio }) => {
  const { catalogo: catalogRepository } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const [editando, setEditando] = useState<CompanyAddon | null>(null);
  const [pausando, setPausando] = useState<string | null>(null);
  const [aQuitar, setAQuitar] = useState<CompanyAddon | null>(null);
  const [quitando, setQuitando] = useState(false);

  const cambiarPausa = async (a: CompanyAddon) => {
    setPausando(a.id);
    try {
      await catalogRepository.saveAddon(a.id, { paused: !a.paused }, a.name);
      showToast(a.paused ? `${a.name} vuelve a estar visible.` : `${a.name} queda pausado.`, 'success');
      await onCambio();
    } catch (err) {
      if (esCancelado(err)) return;
      showToast('No se pudo cambiar la pausa.', 'error', getErrorMessage(err));
    } finally {
      setPausando(null);
    }
  };

  const quitar = async (adicional: CompanyAddon | null = aQuitar) => {
    if (!adicional) return;
    setQuitando(true);
    try {
      await catalogRepository.removeAddon(adicional.id, adicional.name);
      showToast(`Dejaste de ofrecer ${adicional.name}.`, 'warning');
      setAQuitar(null);
      await onCambio();
    } catch (err) {
      if (esCancelado(err)) return;
      showToast('No se pudo dejar de ofrecer el adicional.', 'error', getErrorMessage(err));
      setAQuitar(null);
    } finally {
      setQuitando(false);
    }
  };

  const columnas: ColumnaTabla<CompanyAddon>[] = [
    { clave: 'nombre', titulo: 'Adicional', celda: (a) => <b>{a.name}</b> },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (a) =>
        !a.offered ? <Badge tono="neu">No ofrecido</Badge> : a.paused ? <Badge tono="warn">Pausado</Badge> : <Badge tono="ok">Ofrecido</Badge>,
    },
    {
      clave: 'precio',
      titulo: 'Precio',
      num: true,
      celda: (a) => (a.price === null ? <span className="faint">—</span> : dineroRD(a.price)),
    },
    {
      clave: 'pausado',
      titulo: 'Pausado',
      celda: (a) =>
        a.offered ? (
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              aria-label={`Pausar ${a.name}`}
              checked={a.paused}
              disabled={soloLectura || pausando === a.id}
              onChange={() => void cambiarPausa(a)}
            />
          </label>
        ) : (
          <span className="faint">—</span>
        ),
    },
    {
      clave: 'acciones',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (a) =>
        soloLectura ? null : a.offered ? (
          <div className="rowacts">
            <button type="button" className="btn sm" onClick={() => setEditando(a)} aria-label={`Editar precio: ${a.name}`}>
              <Pencil className="i14" />
              Editar precio
            </button>
            <button
              type="button"
              className="btn sm dg"
              onClick={() => (enBackoffice ? void quitar(a) : setAQuitar(a))}
              aria-label={`Quitar: ${a.name}`}
            >
              <X className="i14" />
              Quitar
            </button>
          </div>
        ) : (
          <button type="button" className="btn sm pri" onClick={() => setEditando(a)} aria-label={`Ofrecer: ${a.name}`}>
            <Plus className="i14" />
            Ofrecer
          </button>
        ),
    },
  ];

  return (
    <section className="card" aria-label="Servicios adicionales">
      <div className="ch">
        <div>
          <h3>Servicios adicionales</h3>
          <div className="d">Extras que el hogar suma a la reserva</div>
        </div>
      </div>
      <div className="cb flush">
        {cargando && adicionales.length === 0 ? (
          <div style={{ padding: 16, display: 'grid', gap: 12 }} aria-busy="true" aria-label="Cargando">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skel" style={{ height: 18 }} />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={onReintentar} />
        ) : adicionales.length === 0 ? (
          <EmptyState title="Sin adicionales" description="El catálogo todavía no tiene servicios adicionales." />
        ) : (
          <Tabla columnas={columnas} filas={adicionales} idFila={(a) => a.id} />
        )}
      </div>

      {editando && <PanelPrecioAdicional adicional={editando} onClose={() => setEditando(null)} onGuardado={onCambio} />}

      <ConfirmDialog
        isOpen={aQuitar !== null}
        onCancel={() => setAQuitar(null)}
        onConfirm={() => void quitar()}
        title={`¿Dejar de ofrecer ${aQuitar?.name ?? ''}?`}
        description="Los hogares dejan de verlo al reservar. Las reservas ya hechas lo conservan."
        confirmLabel="Dejar de ofrecer"
        variant="danger"
        isLoading={quitando}
      />
    </section>
  );
};
