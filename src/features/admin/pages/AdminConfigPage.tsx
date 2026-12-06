import React, { useCallback, useEffect, useState } from 'react';
import { adminConfigRepo } from '../services';
import type { AdminConfigParams } from '../types';
import { PERMISSION_MATRIX_ROWS } from '../permissions';
import { estiloCampo, mensajeError } from '../components/Lista';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

interface CampoNumeroProps {
  etiqueta: string;
  valor: number | null;
  min?: number;
  max?: number;
  step?: number;
  opcional?: boolean;
  onCambiar: (valor: number | null) => void;
}

const CampoNumero: React.FC<CampoNumeroProps> = ({ etiqueta, valor, min = 0, max, step = 1, opcional, onCambiar }) => (
  <label style={{ fontSize: 12, fontWeight: 600 }}>
    {etiqueta}
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={valor ?? ''}
      required={!opcional}
      onChange={(e) => onCambiar(e.target.value === '' ? null : Number(e.target.value))}
      style={{ ...estiloCampo, marginTop: 4 }}
    />
  </label>
);

/**
 * A12 · Configuración global (/admin/configuracion). Solo `superadmin`. Los valores se leen de
 * `GET /admin/configuracion`; si la consulta falla se muestra el error (no se rellenan valores).
 */
export const AdminConfigPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AdminConfigParams | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setForm(await adminConfigRepo.get());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const { updatedAt: _omitido, ...parametros } = form;
      void _omitido;
      setForm(await adminConfigRepo.update(parametros));
      showToast('Configuración global guardada correctamente.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar la configuración.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !form) return <LoadingSkeleton rows={5} />;
  if (error || !form) return <ErrorState message={mensajeError(error, 'No se pudo cargar la configuración.')} onRetry={load} />;

  const num = (valor: number | null, porDefecto = 0) => valor ?? porDefecto;

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="proto-card">
        <div className="cardhead">
          <div className="t">Parámetros globales de la plataforma</div>
          <span className="proto-badge b-wine">Solo Superadmin</span>
        </div>
        {form.updatedAt && (
          <div className="proto-muted" style={{ marginBottom: 10 }}>
            Última actualización: {formatDateTime(form.updatedAt)}
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <CampoNumero
              etiqueta="Comisión general (%)"
              valor={form.comisionPorDefecto}
              max={100}
              step={0.5}
              onCambiar={(v) => setForm({ ...form, comisionPorDefecto: num(v) })}
            />
            <CampoNumero etiqueta="ITBIS (%)" valor={form.itbis} max={100} step={0.5} onCambiar={(v) => setForm({ ...form, itbis: num(v) })} />
            <CampoNumero
              etiqueta="Penalidad por cancelar una reserva confirmada (%)"
              valor={form.penalidadConfirmada}
              max={100}
              onCambiar={(v) => setForm({ ...form, penalidadConfirmada: num(v) })}
            />
            <CampoNumero
              etiqueta="Penalidad por cancelar con el personal en camino (%)"
              valor={form.penalidadEnCamino}
              max={100}
              onCambiar={(v) => setForm({ ...form, penalidadEnCamino: num(v) })}
            />
            <CampoNumero
              etiqueta="Tolerancia de puntualidad (minutos)"
              valor={form.toleranciaPuntualidadMinutos}
              max={120}
              onCambiar={(v) => setForm({ ...form, toleranciaPuntualidadMinutos: num(v) })}
            />
          </div>

          <div style={{ paddingTop: 8, borderTop: '1px solid var(--line)' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--wine)', marginBottom: 8 }}>
              SLA de soporte (horas por prioridad; vacío = sin SLA)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {(['alta', 'media', 'baja'] as const).map((prioridad) => (
                <CampoNumero
                  key={prioridad}
                  etiqueta={`Prioridad ${prioridad} (h)`}
                  valor={form.slaHoras[prioridad]}
                  min={1}
                  opcional
                  onCambiar={(v) => setForm({ ...form, slaHoras: { ...form.slaHoras, [prioridad]: v } })}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="tbtn pri" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar configuración'}
            </button>
          </div>
        </form>
      </div>

      <div className="proto-card" style={{ padding: '12px 14px', overflowX: 'auto' }}>
        <div className="cardhead">
          <div className="t">Matriz de permisos por nivel administrativo</div>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Operación</th>
              <th>Soporte</th>
              <th>Operaciones</th>
              <th>Finanzas</th>
              <th>Superadmin</th>
            </tr>
          </thead>
          <tbody>
            {PERMISSION_MATRIX_ROWS.map((row) => (
              <tr key={row.operation}>
                <td>
                  <b>{row.operation}</b>
                </td>
                <td>{row.soporte}</td>
                <td>{row.operaciones}</td>
                <td>{row.finanzas}</td>
                <td>{row.superadmin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminConfigPage;
