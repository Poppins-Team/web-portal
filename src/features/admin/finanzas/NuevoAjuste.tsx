import React, { useEffect, useState } from 'react';
import { adminAdjustmentRepo, adminBookingRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdjustmentKind, AdminAdjustment, AdminBookingRow } from '../types';
import { PanelDetalle } from '../components/Detalle';
import { estiloCampo } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { BuscarDestinatario, type Encontrado } from '../soporte/BuscarDestinatario';
import { formatCurrencyRD, formatDateTime } from '@/utils/format';
import { EFECTO_AJUSTE, TIPO_AJUSTE } from './comun';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

/** Tope del contrato: de 1 a 100.000.000 centavos. */
const MONTO_MAX_RD = 1_000_000;

/**
 * "Nuevo ajuste" (Y7.4, BACKEND-3 G8, `finance_adjustments`): un cargo o un abono a una empresa, con una reserva opcional
 * de esa empresa. Entra en la próxima liquidación que incluya pagos de la empresa. El motivo del diálogo es el del
 * ajuste: queda en él y en la bitácora.
 */
export const NuevoAjuste: React.FC<{ onCreado: (ajuste: AdminAdjustment) => void }> = ({ onCreado }) => {
  const puede = usePuede();
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<AdjustmentKind | ''>('');
  const [empresa, setEmpresa] = useState<Encontrado | null>(null);
  const [reservas, setReservas] = useState<AdminBookingRow[] | null>(null);
  const [idReserva, setIdReserva] = useState('');
  const [monto, setMonto] = useState('');
  const verReservas = puede('view_bookings');

  useEffect(() => {
    setReservas(null);
    setIdReserva('');
    if (!empresa || !verReservas) return;
    let vigente = true;
    adminBookingRepo
      .list({ idEmpresa: empresa.id, orden: 'fechaHora', direccion: 'desc', limite: 20 })
      .then((r) => vigente && setReservas(r.items))
      .catch(() => vigente && setReservas([]));
    return () => {
      vigente = false;
    };
  }, [empresa, verReservas]);

  if (!puede('finance_adjustments')) return null;

  const montoRD = Number(monto);
  const montoValido = monto.trim() !== '' && Number.isFinite(montoRD) && montoRD >= 0.01 && montoRD <= MONTO_MAX_RD;

  const validar = (): string | null => {
    if (!tipo) return 'Escoge si es un cargo o un abono.';
    if (!empresa) return 'Escoge la empresa.';
    if (!montoValido) return `El monto va de RD$ 0.01 a ${formatCurrencyRD(MONTO_MAX_RD)}.`;
    return null;
  };

  const reserva = reservas?.find((r) => r.id === idReserva) ?? null;
  const consecuencias = [
    tipo && empresa && montoValido
      ? tipo === 'cargo'
        ? `Se le descuentan ${formatCurrencyRD(montoRD)} a ${empresa.nombre} en su próxima liquidación.`
        : `Se le suman ${formatCurrencyRD(montoRD)} a ${empresa.nombre} en su próxima liquidación.`
      : 'El ajuste entra en la próxima liquidación de la empresa.',
    'Entra cuando se liquiden pagos de esa empresa; mientras tanto se puede anular.',
    ...(reserva ? [`Queda ligado a la reserva ${reserva.code}.`] : []),
    'El motivo queda en el ajuste y en la bitácora.',
  ];

  return (
    <>
      <button
        type="button"
        className="tbtn pri"
        onClick={() => {
          setTipo('');
          setEmpresa(null);
          setMonto('');
          setAbierto(true);
        }}
      >
        + Nuevo ajuste
      </button>
      <PanelDetalle abierto={abierto} onCerrar={() => setAbierto(false)} titulo="Nuevo ajuste" descripcion="Cargo o abono a una empresa">
        <form aria-label="Datos del ajuste" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tipo</legend>
            {(['cargo', 'abono'] as AdjustmentKind[]).map((t) => (
              <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                <input type="radio" name="ajuste-tipo" checked={tipo === t} onChange={() => setTipo(t)} />
                <span>
                  <b>{TIPO_AJUSTE[t]}</b> <span className="proto-muted">· {EFECTO_AJUSTE[t]}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <BuscarDestinatario tipo="empresa" valor={empresa} onEscoger={setEmpresa} />

          {empresa && verReservas && (
            <label style={etiqueta}>
              Reserva (opcional)
              <select value={idReserva} onChange={(e) => setIdReserva(e.target.value)} style={estiloCampo} disabled={reservas === null}>
                <option value="">{reservas === null ? 'Cargando reservas…' : 'Sin reserva'}</option>
                {reservas?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} · {r.category} · {formatDateTime(r.dateTime)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label style={etiqueta}>
            Monto (RD$)
            <input type="number" min={0.01} step={0.01} max={MONTO_MAX_RD} value={monto} onChange={(e) => setMonto(e.target.value)} style={estiloCampo} />
          </label>

          <div style={{ display: 'flex', gap: 8 }}>
            <AccionAdministrativa
              capacidad="finance_adjustments"
              etiqueta="Crear ajuste"
              titulo={tipo && empresa ? `${TIPO_AJUSTE[tipo]} a ${empresa.nombre}` : 'Nuevo ajuste'}
              consecuencias={consecuencias}
              validar={validar}
              ejecutar={(motivo) =>
                adminAdjustmentRepo.create(
                  { companyId: empresa!.id, bookingId: idReserva || undefined, kind: tipo as AdjustmentKind, amountRD: montoRD },
                  motivo
                )
              }
              exito={(a) => `${TIPO_AJUSTE[(a as AdminAdjustment).kind]} creado.`}
              onHecho={(a) => {
                setAbierto(false);
                onCreado(a as AdminAdjustment);
              }}
            />
            <button type="button" className="tbtn" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      </PanelDetalle>
    </>
  );
};
