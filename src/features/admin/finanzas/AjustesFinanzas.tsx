import React, { useState } from 'react';
import { adminAdjustmentRepo, TAMANO_PAGINA_ADMIN } from '../services';
import type { AdjustmentKind, AdminAdjustment, SettlementResult, SettlementStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { EstadoLista } from '../components/Lista';
import { FiltroActivo, FiltroSelect, RangoFechas } from '../components/Filtros';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { formatCurrencyRD, formatDateShort, formatDateTime } from '@/utils/format';
import { fechaSD } from '@/utils/dates';
import { EFECTO_AJUSTE, TIPO_AJUSTE } from './comun';
import { NuevoAjuste } from './NuevoAjuste';
import { LiquidarSoloAjustes } from './LiquidarSoloAjustes';
import { ResultadoLiquidacion } from './LiquidarPagos';

const AnularAjuste: React.FC<{ ajuste: AdminAdjustment; onHecho: () => void }> = ({ ajuste, onHecho }) => (
  <AccionAdministrativa
    capacidad="finance_adjustments"
    etiqueta="Anular"
    titulo={`Anular el ${TIPO_AJUSTE[ajuste.kind].toLowerCase()} de ${formatCurrencyRD(ajuste.amountRD)} a ${ajuste.companyName}`}
    peligrosa
    consecuencias={[
      `El ${TIPO_AJUSTE[ajuste.kind].toLowerCase()} deja de contar: no entra en la próxima liquidación de ${ajuste.companyName}.`,
      'El ajuste se queda en la lista, marcado como anulado; la bitácora guarda el motivo.',
      'No se puede deshacer: si hace falta, crea otro ajuste.',
    ]}
    ejecutar={(motivo) => adminAdjustmentRepo.void(ajuste.id, motivo)}
    exito="Ajuste anulado."
    onHecho={onHecho}
  />
);

/**
 * Finanzas → Ajustes (Y7.4, BACKEND-3 G8, `finance_adjustments`): cargos y abonos a empresas, con filtros del servidor
 * en la URL. "Anular" solo sale en uno por liquidar y sin anular; uno liquidado se corrige con otro ajuste.
 * "Liquidar solo ajustes" (G9) liquida los de las empresas escogidas sin pagos.
 */
export const AjustesFinanzas: React.FC = () => {
  const url = useParamsUrl();
  const tipo = url.get('tipo') as '' | AdjustmentKind;
  const estadoLiquidacion = url.get('estadoLiquidacion') as '' | SettlementStatus;
  const anulado = url.get('anulado') as '' | 'true' | 'false';
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');

  const lista = useListaServidor(
    () =>
      adminAdjustmentRepo.list({
        tipo: tipo || undefined,
        estadoLiquidacion: estadoLiquidacion || undefined,
        anulado: anulado || undefined,
        idEmpresa,
        desde,
        hasta,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    ['ajustes', tipo, estadoLiquidacion, anulado, idEmpresa, desde, hasta, url.pagina].join('|')
  );
  const recargar = () => void lista.recargar();
  const [liquidacion, setLiquidacion] = useState<{ resultado: SettlementResult; nombres: Record<string, string> } | null>(null);

  return (
    <>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <FiltroSelect
          etiqueta="Tipo"
          valor={tipo}
          opciones={[
            { valor: 'cargo', etiqueta: 'Cargos' },
            { valor: 'abono', etiqueta: 'Abonos' },
          ]}
          onCambiar={(v) => url.set({ tipo: v })}
        />
        <FiltroSelect
          etiqueta="Liquidación"
          valor={estadoLiquidacion}
          opciones={[
            { valor: 'por_liquidar', etiqueta: 'Por liquidar' },
            { valor: 'liquidada', etiqueta: 'Liquidada' },
          ]}
          onCambiar={(v) => url.set({ estadoLiquidacion: v })}
          todos="Todas"
        />
        <FiltroSelect
          etiqueta="Anulados"
          valor={anulado}
          opciones={[
            { valor: 'false', etiqueta: 'Sin anular' },
            { valor: 'true', etiqueta: 'Anulados' },
          ]}
          onCambiar={(v) => url.set({ anulado: v })}
        />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <LiquidarSoloAjustes
            onHecho={(resultado, nombres) => {
              setLiquidacion({ resultado, nombres });
              recargar();
            }}
          />
          <NuevoAjuste onCreado={recargar} />
        </div>
      </div>

      {liquidacion && (
        <ResultadoLiquidacion resultado={liquidacion.resultado} nombres={liquidacion.nombres} onCerrar={() => setLiquidacion(null)} />
      )}

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <p className="proto-muted" style={{ fontSize: 11.5, margin: '0 0 6px' }}>
          Un cargo {EFECTO_AJUSTE.cargo}; un abono {EFECTO_AJUSTE.abono}. Entran en la próxima liquidación con pagos de esa empresa.
        </p>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudieron cargar los ajustes."
          vacio="No hay ajustes con estos filtros."
          onPagina={url.setPagina}
        >
          {(items) => (
            <table className="proto-table" aria-label="Ajustes">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Empresa</th>
                  <th>Reserva</th>
                  <th>Tipo</th>
                  <th>Monto</th>
                  <th>Motivo</th>
                  <th>Liquidación</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} style={{ opacity: a.voided ? 0.6 : 1 }}>
                    <td>{formatDateShort(fechaSD(a.createdAt))}</td>
                    <td>
                      <button type="button" onClick={() => url.set({ idEmpresa: a.companyId })} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontWeight: 600 }}>
                        {a.companyName}
                      </button>
                    </td>
                    <td style={{ fontFamily: 'monospace' }}>{a.bookingCode ?? '—'}</td>
                    <td>
                      <span className={`proto-badge ${a.kind === 'cargo' ? 'b-wine' : 'b-ok'}`}>{TIPO_AJUSTE[a.kind]}</span>
                    </td>
                    <td>
                      <b>
                        {a.kind === 'cargo' ? '− ' : '+ '}
                        {formatCurrencyRD(a.amountRD)}
                      </b>
                    </td>
                    <td style={{ maxWidth: 260 }}>{a.reason}</td>
                    <td>
                      {a.voided ? (
                        <span className="proto-badge b-warn">Anulado</span>
                      ) : a.settlement === 'liquidada' ? (
                        `Liquidada${a.settledAt ? ` el ${formatDateTime(a.settledAt)}` : ''}`
                      ) : (
                        'Por liquidar'
                      )}
                    </td>
                    <td>{!a.voided && a.settlement === 'por_liquidar' && <AnularAjuste ajuste={a} onHecho={recargar} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </EstadoLista>
      </div>
    </>
  );
};
