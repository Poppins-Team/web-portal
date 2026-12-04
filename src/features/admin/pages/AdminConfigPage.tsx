import React, { useEffect, useState } from 'react';
import { adminConfigRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { AdminConfigParams } from '../types';
import { PERMISSION_MATRIX_ROWS } from '../permissions';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

/**
 * A12 · Configuración general (/admin/configuracion)
 * Parámetros reales editables exclusivamente por `superadmin` contra GET/PATCH /api/v1/admin/configuracion.
 */
export const AdminConfigPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AdminConfigParams>({
    comisionPorDefecto: 15,
    itbis: 18,
    penalidadConfirmada: 15,
    penalidadEnCamino: 30,
    toleranciaPuntualidadMinutos: 15,
    slaHoras: { alta: 4, media: 12, baja: 24 },
  });

  useEffect(() => {
    if (!actor) return;
    setLoading(true);
    adminConfigRepo
      .get(actor)
      .then(setForm)
      .catch((err) => showToast(getErrorMessage(err, 'No se pudo cargar la configuración.'), 'error'))
      .finally(() => setLoading(false));
  }, [actor]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    setSaving(true);
    try {
      const updated = await adminConfigRepo.update(actor, form);
      setForm(updated);
      showToast('Configuración global guardada correctamente.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar la configuración.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="proto-card">
        <div className="cardhead">
          <div className="t">Parámetros globales de la plataforma</div>
          <span className="proto-badge b-wine">Solo Superadmin</span>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>
              Comisión por defecto (% sobre subtotal, provisional)
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={form.comisionPorDefecto}
                onChange={(e) => setForm({ ...form, comisionPorDefecto: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            </label>

            <label style={{ fontSize: 12, fontWeight: 600 }}>
              ITBIS (%)
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={form.itbis}
                onChange={(e) => setForm({ ...form, itbis: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            </label>

            <label style={{ fontSize: 12, fontWeight: 600 }}>
              Penalidad cancelación confirmada (%)
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={form.penalidadConfirmada}
                onChange={(e) => setForm({ ...form, penalidadConfirmada: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            </label>

            <label style={{ fontSize: 12, fontWeight: 600 }}>
              Penalidad cancelación en camino (%)
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={form.penalidadEnCamino}
                onChange={(e) => setForm({ ...form, penalidadEnCamino: Number(e.target.value) })}
                style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            </label>

            <label style={{ fontSize: 12, fontWeight: 600 }}>
              Tolerancia de puntualidad (minutos)
              <input
                type="number"
                min={0}
                max={120}
                step={1}
                value={form.toleranciaPuntualidadMinutos}
                onChange={(e) =>
                  setForm({ ...form, toleranciaPuntualidadMinutos: Number(e.target.value) })
                }
                style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            </label>
          </div>

          <div style={{ paddingTop: 8, borderTop: '1px solid var(--line)' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--wine)', marginBottom: 8 }}>
              SLA de soporte (horas por prioridad)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Prioridad Alta (h)
                <input
                  type="number"
                  min={1}
                  value={form.slaHoras.alta ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      slaHoras: { ...form.slaHoras, alta: e.target.value ? Number(e.target.value) : null },
                    })
                  }
                  style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Prioridad Media (h)
                <input
                  type="number"
                  min={1}
                  value={form.slaHoras.media ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      slaHoras: { ...form.slaHoras, media: e.target.value ? Number(e.target.value) : null },
                    })
                  }
                  style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Prioridad Baja (h)
                <input
                  type="number"
                  min={1}
                  value={form.slaHoras.baja ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      slaHoras: { ...form.slaHoras, baja: e.target.value ? Number(e.target.value) : null },
                    })
                  }
                  style={{ width: '100%', marginTop: 4, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)' }}
                />
              </label>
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
                <td><b>{row.operation}</b></td>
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
