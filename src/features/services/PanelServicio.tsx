import React, { useState } from 'react';
import { Info, Sparkles } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { esCancelado } from '@/repositories';
import type { CatalogService } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { useRepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { horas } from './formato';

const LIMITES = RESTRICCIONES['PUT /empresa/servicios/{id}'].campos;
const DURACION_MIN: number = LIMITES.duracionMinutos.minimo;
const DURACION_MAX: number = LIMITES.duracionMinutos.maximo;
const PRECIO_MAX_RD: number = LIMITES.precioCentavos.maximo / 100;
export const DESCRIPCION_MAX: number = LIMITES.descripcion.maxLargo;

interface PanelServicioProps {
  servicio: CatalogService;
  /** En el backoffice el motivo va en el mismo panel (Y4). */
  enBackoffice: boolean;
  onClose: () => void;
  /** Se guardó: la pantalla vuelve a pedir los servicios. */
  onGuardado: () => void | Promise<void>;
}

/** M05-P02 · «Editar {servicio}» y «Ofrecer {servicio}»: precio sin ITBIS, duración y descripción propia (`PUT /empresa/servicios/{id}`). */
export const PanelServicio: React.FC<PanelServicioProps> = ({ servicio, enBackoffice, onClose, onGuardado }) => {
  const { catalogo } = useRepositoriosEmpresa();
  const [precio, setPrecio] = useState(servicio.price === null ? '' : String(servicio.price));
  const [minutos, setMinutos] = useState(servicio.durationMinutes === null ? '' : String(servicio.durationMinutes));
  const [descripcion, setDescripcion] = useState(servicio.ownDescription ?? '');
  const [error, setError] = useState<{ campo: 'precio' | 'dur' | null; mensaje: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const referenciaPrecio = servicio.referencePrice === null ? '—' : dineroRD(servicio.referencePrice);
  const referenciaDuracion = servicio.referenceMinutes === null ? '—' : horas(servicio.referenceMinutes);

  const guardar = async (motivo: string): Promise<boolean> => {
    const precioValor = Number(precio);
    const minutosValor = Number(minutos);
    if (!Number.isFinite(precioValor) || precioValor < 0 || precioValor > PRECIO_MAX_RD) {
      setError({ campo: 'precio', mensaje: `Escribe un precio válido en RD$ (de 0 a ${dineroRD(PRECIO_MAX_RD)}).` });
      return false;
    }
    if (!Number.isInteger(minutosValor) || minutosValor < DURACION_MIN || minutosValor > DURACION_MAX) {
      setError({ campo: 'dur', mensaje: `La duración debe ser de ${DURACION_MIN} a ${DURACION_MAX} minutos.` });
      return false;
    }
    setError(null);
    setGuardando(true);
    try {
      await catalogo.save(
        servicio.id,
        { price: precioValor, durationMinutes: minutosValor, ownDescription: descripcion.trim() || null },
        enBackoffice ? motivo : undefined
      );
      showToast(`Guardamos ${servicio.name}.`, 'success');
      await onGuardado();
      return true;
    } catch (err) {
      if (esCancelado(err)) return false;
      setError({ campo: null, mensaje: getErrorMessage(err, 'No se pudo guardar el servicio.') });
      return false;
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={servicio.offered ? `Editar ${servicio.name}` : `Ofrecer ${servicio.name}`}
      description="Precio sin ITBIS: los hogares ven el total con ITBIS al reservar"
      icon={<Sparkles />}
      confirmLabel={servicio.offered ? 'Guardar' : 'Ofrecer servicio'}
      onConfirm={guardar}
      motivo={enBackoffice}
      isLoading={guardando}
    >
      <div className="sumbox" style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <span>
          Referencia de Poppins: <b>{referenciaPrecio}</b> · {referenciaDuracion}
        </span>
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="srv-precio">Precio base (RD$, sin ITBIS)</label>
          <input
            id="srv-precio"
            className={cn('inp', error?.campo === 'precio' && 'err')}
            name="precio"
            type="number"
            min={0}
            step={50}
            required
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="srv-dur">
            Duración <span className="hint">minutos, mínimo {DURACION_MIN}</span>
          </label>
          <input
            id="srv-dur"
            className={cn('inp', error?.campo === 'dur' && 'err')}
            name="dur"
            type="number"
            min={DURACION_MIN}
            max={DURACION_MAX}
            step={15}
            required
            value={minutos}
            onChange={(e) => setMinutos(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="srv-desc">
          Tu descripción del servicio <span className="hint">opcional</span>
        </label>
        <textarea
          id="srv-desc"
          className="inp"
          name="desc"
          maxLength={DESCRIPCION_MAX}
          placeholder={servicio.description ?? 'Qué incluye tu servicio'}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        <span className="help">Si la dejas vacía, los hogares ven la descripción del catálogo.</span>
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Las reservas ya hechas conservan su precio.</span>
      </p>
      <FormError message={error?.mensaje} />
    </Drawer>
  );
};
