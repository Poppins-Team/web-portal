import React, { useState } from 'react';
import { adminAuditRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useListaServidor, useParamsUrl } from '../hooks';
import { EstadoLista, estiloCampo } from '../components/Lista';
import { formatDateTime } from '@/utils/format';

/**
 * A10 · Bitácora de auditoría (/admin/auditoria). Visible solo para el nivel `superadmin`.
 * Filtros del servidor: desde, hasta, identificador del administrador y acción; paginación de 25.
 */
export const AdminAuditPage: React.FC = () => {
  const url = useParamsUrl();
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const idAdministrador = url.get('idAdministrador');
  const accion = url.get('accion');
  const [accionInput, setAccionInput] = useState(accion);
  const [adminInput, setAdminInput] = useState(idAdministrador);

  const lista = useListaServidor(
    () =>
      adminAuditRepo.list({
        desde: desde || undefined,
        hasta: hasta || undefined,
        idAdministrador: idAdministrador || undefined,
        accion: accion || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${desde}|${hasta}|${idAdministrador}|${accion}|${url.pagina}`
  );

  return (
    <div className="proto-pane">
      <form
        className="filterbar"
        style={{ alignItems: 'center' }}
        onSubmit={(e) => {
          e.preventDefault();
          url.set({ accion: accionInput.trim() || undefined, idAdministrador: adminInput.trim() || undefined });
        }}
      >
        <span className="proto-muted">Registro de auditoría{lista.data ? ` (${lista.data.total} eventos)` : ''}</span>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          Desde
          <input type="date" value={desde} onChange={(e) => url.set({ desde: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
        </label>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Hasta
          <input type="date" value={hasta} onChange={(e) => url.set({ hasta: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
        </label>
        <input
          placeholder="Acción (ej. certificar_empresa)"
          value={accionInput}
          onChange={(e) => setAccionInput(e.target.value)}
          aria-label="Filtrar por acción"
          style={{ ...estiloCampo, width: 210 }}
        />
        <input
          placeholder="ID del administrador"
          value={adminInput}
          onChange={(e) => setAdminInput(e.target.value)}
          aria-label="Filtrar por administrador"
          style={{ ...estiloCampo, width: 200 }}
        />
        <button type="submit" className="tbtn pri">
          Filtrar
        </button>
      </form>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudo cargar la bitácora."
          vacio="No hay eventos con estos filtros."
          onPagina={url.setPagina}
        >
          {(items) => (
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Administrador</th>
                  <th>Acción</th>
                  <th>Entidad</th>
                  <th>Anterior → Nuevo</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <td style={{ fontSize: 11.5 }}>{formatDateTime(e.date)}</td>
                    <td>
                      <b>{e.adminName}</b>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{e.action}</td>
                    <td>
                      {e.entity}
                      {e.entityId ? ` · ${e.entityId}` : ''}
                    </td>
                    <td style={{ fontSize: 11.5 }}>
                      {e.before ? `${e.before} → ` : ''}
                      <b>{e.after ?? '—'}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </EstadoLista>
      </div>
    </div>
  );
};

export default AdminAuditPage;
