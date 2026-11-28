import React, { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { showToast } from '@/utils/toast';
import { PERMISSION_MATRIX_ROWS } from '../permissions';
import { adminStorage } from '../services';

/**
 * A12 · Configuración general (/admin/configuracion)
 * Acceso exclusivo Superadmin. Muestra parámetros aprobados, matriz de roles,
 * estado de política de reembolso y restablecimiento confirmado de datos demo.
 */
export const AdminConfigPage: React.FC = () => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleConfirmReset = () => {
    adminStorage.resetDemo();
    setConfirmOpen(false);
    showToast('Fixtures de demostración restablecidos al estado inicial.', 'success');
    window.location.reload();
  };

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="proto-grid2b">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Parámetros de demostración</div>
            <span className="proto-badge b-ok">Solo Superadmin</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
            <div className="vitem" style={{ marginBottom: 0 }}>
              <div className="info">
                <div className="nm">Roles administrativos</div>
                <div className="proto-muted">3 perfiles definidos: Soporte, Supervisor y Superadmin</div>
              </div>
              <span className="proto-badge b-ok">3 activos</span>
            </div>

            <div className="vitem" style={{ marginBottom: 0 }}>
              <div className="info">
                <div className="nm">Categorías MVP</div>
                <div className="proto-muted">Express · Limpieza profunda · Mudanza</div>
              </div>
              <span className="proto-badge b-ok">3 habilitadas</span>
            </div>

            <div className="vitem" style={{ marginBottom: 0 }}>
              <div className="info">
                <div className="nm">Política de reembolso</div>
                <div className="proto-muted">
                  Sin plazos ni porcentajes definidos todavía; trámites solo en modo simulación.
                </div>
              </div>
              <span className="proto-badge b-warn">Pendiente de aprobación</span>
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Restablecer datos de demo</div>
            <span className="proto-badge b-tang">Acción con confirmación</span>
          </div>
          <p className="proto-muted" style={{ lineHeight: 1.6, marginBottom: '16px' }}>
            Restaura todos los registros almacenados localmente (empresas, verificaciones,
            tickets, reseñas, auditoría y reservas del portal empresarial) a los fixtures
            originales de demostración. No afecta sistemas externos.
          </p>
          <button className="tbtn dg" onClick={() => setConfirmOpen(true)}>
            🔄 Restablecer escenario de demostración
          </button>
        </div>
      </div>

      {/* Matriz de permisos administrativos */}
      <div className="proto-card" style={{ padding: '14px 12px 8px', overflowX: 'auto' }}>
        <div className="cardhead" style={{ padding: '0 8px' }}>
          <div className="t">Matriz de permisos administrativos (RBAC demo)</div>
          <span className="proto-muted">Secretos de pago nunca se exponen a ningún rol</span>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Operación / módulo</th>
              <th>Soporte</th>
              <th>Supervisor</th>
              <th>Superadmin</th>
            </tr>
          </thead>
          <tbody>
            {PERMISSION_MATRIX_ROWS.map((row) => (
              <tr key={row.operation}>
                <td style={{ fontWeight: 600 }}>{row.operation}</td>
                <td>{row.soporte}</td>
                <td>{row.supervisor}</td>
                <td>
                  <b>{row.superadmin}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="¿Restablecer datos de demostración?"
        description="Se restaurarán los fixtures iniciales en localStorage para el backoffice y el portal empresarial."
        confirmLabel="Sí, restablecer"
        cancelLabel="Cancelar"
        variant="danger"
      />
    </div>
  );
};

export default AdminConfigPage;
