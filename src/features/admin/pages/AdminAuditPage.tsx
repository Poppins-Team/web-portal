import React, { useState } from 'react';
import { adminAuditRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useListaServidor, useParamsUrl } from '../hooks';
import { EstadoLista, estiloCampo } from '../components/Lista';
import { FiltroActivo, FiltroSelect, SelectorOrden } from '../components/Filtros';
import { formatDateTime } from '@/utils/format';
import { MarcaResaltada } from '../components/Detalle';
import { etiquetaAccion } from '../components/acciones';

/**
 * A10 · Bitácora de auditoría (/admin/auditoria). Visible solo para el nivel `superadmin`.
 * Filtros del servidor en la URL: desde, hasta, administrador, acción, entidad (con su id cuando se
 * llega desde un detalle) y orden; paginación de 25.
 */
const ENTIDADES = [
  ['empresa', 'Empresa'],
  ['zona_empresa', 'Zona de empresa'],
  ['servicio_empresa', 'Servicio de empresa'],
  ['empresa_servicio_adicional', 'Adicional de empresa'],
  ['cupo', 'Cupo'],
  ['reserva', 'Reserva'],
  ['pago', 'Pago'],
  ['ticket_soporte', 'Ticket'],
  ['resena', 'Reseña'],
  ['incidencia', 'Incidencia'],
  ['verificacion_personal', 'Verificación de personal'],
  ['categoria_servicio', 'Categoría'],
  ['servicio_adicional', 'Servicio adicional'],
  ['sector', 'Sector'],
  ['usuario', 'Cuenta de hogar'],
  ['direccion', 'Dirección de hogar'],
  ['telefono_usuario', 'Teléfono de hogar'],
  ['metodo_pago', 'Método de pago'],
  ['responsable_empresa', 'Responsable'],
  ['personal', 'Personal'],
  ['administrador', 'Administrador'],
  ['parametro', 'Configuración'],
].map(([valor, etiqueta]) => ({ valor, etiqueta }));
export const AdminAuditPage: React.FC = () => {
  const url = useParamsUrl();
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const idAdministrador = url.get('idAdministrador');
  const accion = url.get('accion');
  const entidad = url.get('entidad');
  const idEntidad = url.get('idEntidad');
  const direccion = url.get('direccion');
  const [accionInput, setAccionInput] = useState(accion);
  const [adminInput, setAdminInput] = useState(idAdministrador);

  const lista = useListaServidor(
    () =>
      adminAuditRepo.list({
        desde: desde || undefined,
        hasta: hasta || undefined,
        idAdministrador: idAdministrador || undefined,
        accion: accion || undefined,
        entidad,
        idEntidad,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [desde, hasta, idAdministrador, accion, entidad, idEntidad, direccion, url.pagina].join('|')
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
        <FiltroSelect etiqueta="Entidad" valor={entidad} opciones={ENTIDADES} onCambiar={(v) => url.set({ entidad: v, idEntidad: undefined })} todos="Todas" />
        {idEntidad && <FiltroActivo etiqueta="Quitar filtro del registro" onQuitar={() => url.set({ idEntidad: undefined })} />}
        <SelectorOrden opciones={[{ valor: 'fechaCreacion', etiqueta: 'Fecha' }]} orden="" direccion={direccion} onCambiar={(c) => url.set({ direccion: c.direccion })} />
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <td style={{ fontSize: 11.5 }}>{formatDateTime(e.date)}</td>
                    <td>
                      <b>{e.adminName}</b>
                    </td>
                    <td>
                      <b>{etiquetaAccion(e.action)}</b>
                      <MarcaResaltada accion={e.action} />
                      <div className="proto-muted" style={{ fontFamily: 'monospace', fontSize: 11 }}>
                        {e.action}
                      </div>
                    </td>
                    <td>
                      {e.entity}
                      {e.entityId ? ` · ${e.entityId}` : ''}
                    </td>
                    <td style={{ fontSize: 11.5 }}>
                      {e.before ? `${e.before} → ` : ''}
                      <b>{e.after ?? '—'}</b>
                    </td>
                    <td style={{ fontSize: 11.5 }}>{e.reason ?? '—'}</td>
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
