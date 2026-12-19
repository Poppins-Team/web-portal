import React, { useEffect, useState } from 'react';
import { Scale, SlidersHorizontal } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { adminAdjustmentRepo, adminBookingRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdjustmentKind, AdminBookingRow } from '../types';
import { useEmpresas } from './useEmpresas';

/** Tope del contrato: de 1 a 100.000.000 centavos. */
const MONTO_MIN_RD = 0.01;
const MONTO_MAX_RD = 1_000_000;

const TIPOS: Array<[AdjustmentKind, string, string]> = [
  ['cargo', 'Cargo', 'Se descuenta del neto de la empresa'],
  ['abono', 'Abono', 'Se suma al neto de la empresa'],
];

/**
 * M10-P03 · Panel lateral «Nuevo ajuste» (M10-A06, `POST /admin/ajustes`, `finance_adjustments`): un cargo o un abono a una empresa, con una
 * reserva opcional de esa empresa. Entra en la próxima liquidación que incluya pagos de la empresa. El motivo del panel (5 a 500
 * caracteres) es el del ajuste: queda en él y en la bitácora.
 */
export const PanelNuevoAjuste: React.FC<{ alCerrar: () => void; alCrear: () => void }> = ({ alCerrar, alCrear }) => {
  const puede = usePuede();
  const empresas = useEmpresas();
  const [empresa, setEmpresa] = useState('');
  const [reservas, setReservas] = useState<AdminBookingRow[] | null>(null);
  const [reserva, setReserva] = useState('');
  const [tipo, setTipo] = useState<AdjustmentKind>('cargo');
  const [monto, setMonto] = useState('');
  const [montoMalo, setMontoMalo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const verReservas = puede('view_bookings');

  // Las reservas son las completadas de la empresa escogida (`GET /admin/reservas`).
  useEffect(() => {
    setReservas(null);
    setReserva('');
    if (!empresa || !verReservas) return;
    let vigente = true;
    adminBookingRepo
      .list({ idEmpresa: empresa, estado: 'completada', orden: 'fechaHora', direccion: 'desc', pagina: 1, limite: 50 })
      .then((r) => vigente && setReservas(r.items))
      .catch(() => vigente && setReservas([]));
    return () => {
      vigente = false;
    };
  }, [empresa, verReservas]);

  const nombreEmpresa = empresas.opciones.find(([id]) => id === empresa)?.[1] ?? '';

  const confirmar = async (motivo: string): Promise<boolean> => {
    const valor = Number(monto);
    const malo = !(monto.trim() !== '' && Number.isFinite(valor) && valor >= MONTO_MIN_RD && valor <= MONTO_MAX_RD);
    setMontoMalo(malo);
    if (malo) return false;
    setEnviando(true);
    setError(null);
    try {
      await adminAdjustmentRepo.create({ companyId: empresa, bookingId: reserva || undefined, kind: tipo, amountRD: valor }, motivo);
      showToast('Creamos el ajuste.', 'success');
      alCrear();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear el ajuste.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Nuevo ajuste"
      description="Entra en la siguiente liquidación de la empresa"
      icon={<SlidersHorizontal />}
      confirmLabel="Crear ajuste"
      motivo="Ej.: Diferencia de comisión cobrada al 18 % en vez de 15 %."
      isLoading={enviando}
      onConfirm={confirmar}
    >
      <div className="field">
        <label htmlFor="aj-empresa">Empresa</label>
        <select id="aj-empresa" className="inp" name="emp" required value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
          <option value="">{empresas.cargando && empresas.opciones.length === 0 ? 'Cargando empresas…' : 'Escoge la empresa'}</option>
          {empresas.opciones.map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </select>
      </div>
      {verReservas && (
        <div className="field">
          <label htmlFor="aj-reserva">
            Reserva <span className="hint">opcional</span>
          </label>
          <select id="aj-reserva" className="inp" name="res" value={reserva} onChange={(e) => setReserva(e.target.value)} disabled={Boolean(empresa) && reservas === null}>
            <option value="">Sin reserva</option>
            {(reservas ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} · {nombreEmpresa || r.companyName}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="dsec">
        <Scale className="i14" />
        Tipo y monto
      </div>
      <div className="pickl">
        {TIPOS.map(([valor, etiqueta, ayuda]) => (
          <label key={valor} className={cn('ck', tipo === valor && 'on')}>
            <input type="radio" name="tipo" value={valor} checked={tipo === valor} onChange={() => setTipo(valor)} />
            <span>
              <span className="t">{etiqueta}</span>
              <br />
              <span className="s">{ayuda}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="field">
        <label htmlFor="aj-monto">Monto (RD$)</label>
        <input
          id="aj-monto"
          className={cn('inp', montoMalo && 'err')}
          name="monto"
          type="number"
          min={MONTO_MIN_RD}
          max={MONTO_MAX_RD}
          step="0.01"
          value={monto}
          onChange={(e) => {
            setMonto(e.target.value);
            setMontoMalo(false);
          }}
        />
        {montoMalo && <div className="ferr">El monto va de {dineroRD(MONTO_MIN_RD)} a {dineroRD(MONTO_MAX_RD)}.</div>}
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
