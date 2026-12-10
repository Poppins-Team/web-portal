import React, { useCallback, useEffect, useState } from 'react';
import { adminSectorRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdminSector } from '../types';
import { EstadoLista, mensajeError } from '../components/Lista';
import { CampoBusqueda, FiltroSelect } from '../components/Filtros';
import { PanelDetalle, EspacioAcciones, HistorialBitacora } from '../components/Detalle';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { FormularioEntidad, type CampoFormulario } from '../gestion/FormularioEntidad';
import { BotonNuevo } from '../gestion/BotonNuevo';
import { usePuede } from '../capacidades';
import { sectorRepository } from '@/repositories';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateShort } from '@/utils/format';
import { showToast } from '@/utils/toast';
import type { Peticion } from '@/lib/api/tipos';

const CAMPOS: CampoFormulario[] = [
  { nombre: 'nombre', etiqueta: 'Nombre del sector', placeholder: 'Naco' },
  { nombre: 'provincia', etiqueta: 'Provincia', placeholder: 'Distrito Nacional', ayuda: 'Escríbela igual que en los demás sectores de esa provincia.' },
];

const NOMBRE_REPETIDO = { sector_name_taken: { campo: 'nombre', mensaje: 'Ya hay un sector con ese nombre en esa provincia.' } };

/** Detalle del sector abierto: datos, edición, desactivar o reactivar, eliminar e historial. */
function DetalleSector({ id, onCambio, onBorrado }: { id: string; onCambio: () => void; onBorrado: () => void }) {
  const [sector, setSector] = useState<AdminSector | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [editando, setEditando] = useState(false);
  const [intento, setIntento] = useState(0);
  const puede = usePuede();

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setSector(await adminSectorRepo.get(id));
    } catch (err) {
      setError(err);
    }
  }, [id]);

  useEffect(() => {
    setSector(null);
    setEditando(false);
    void cargar();
  }, [cargar, intento]);

  const despues = () => {
    void cargar();
    onCambio();
  };

  if (error) return <ErrorState message={mensajeError(error, 'No se pudo cargar el sector.')} onRetry={() => setIntento((n) => n + 1)} />;
  if (!sector) return <LoadingSkeleton rows={3} />;

  return (
    <>
      {editando ? (
        <FormularioEntidad
          titulo={`Editar ${sector.name}`}
          operacion="PATCH /admin/sectores/{id}"
          modo="editar"
          campos={CAMPOS}
          valoresIniciales={{ nombre: sector.name, provincia: sector.province }}
          erroresPorCodigo={NOMBRE_REPETIDO}
          enviar={(cuerpo) => adminSectorRepo.update(sector.id, cuerpo as Peticion<'/admin/sectores/{id}', 'patch'>)}
          onHecho={() => {
            setEditando(false);
            showToast('Guardamos el sector.', 'success');
            despues();
          }}
          onCancelar={() => setEditando(false)}
        />
      ) : (
        <dl className="proto-dl" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', fontSize: 12.5, margin: 0 }}>
          <dt className="proto-muted">Nombre</dt>
          <dd style={{ margin: 0 }}>{sector.name}</dd>
          <dt className="proto-muted">Provincia</dt>
          <dd style={{ margin: 0 }}>{sector.province}</dd>
          <dt className="proto-muted">Estado</dt>
          <dd style={{ margin: 0 }}>{sector.active ? 'Activo' : 'Desactivado'}</dd>
          <dt className="proto-muted">Creado</dt>
          <dd style={{ margin: 0 }}>{formatDateShort(sector.createdAt)}</dd>
        </dl>
      )}

      <EspacioAcciones>
        {!editando && puede('manage_sectors') && (
          <button type="button" className="tbtn" onClick={() => setEditando(true)}>
            Editar
          </button>
        )}
        {sector.active ? (
          <AccionAdministrativa
            capacidad="manage_sectors"
            etiqueta="Desactivar"
            titulo={`Desactivar ${sector.name}`}
            consecuencias={[
              'El sector deja de salir en la lista que ven las empresas, el registro y la app.',
              'Las zonas y direcciones que ya lo usan no cambian.',
            ]}
            ejecutar={(motivo) => adminSectorRepo.update(sector.id, { activo: false, motivo })}
            exito="Sector desactivado."
            onHecho={despues}
          />
        ) : (
          <AccionAdministrativa
            capacidad="manage_sectors"
            etiqueta="Reactivar"
            titulo={`Reactivar ${sector.name}`}
            consecuencias={['El sector vuelve a salir en la lista que ven las empresas, el registro y la app.']}
            ejecutar={(motivo) => adminSectorRepo.update(sector.id, { activo: true, motivo })}
            exito="Sector reactivado."
            onHecho={despues}
          />
        )}
        <AccionAdministrativa
          capacidad="manage_sectors"
          etiqueta="Eliminar"
          peligrosa
          titulo={`Eliminar ${sector.name}`}
          consecuencias={['El sector se borra del catálogo. Solo se puede si ninguna zona ni dirección lo usa.']}
          ejecutar={(motivo) => adminSectorRepo.remove(sector.id, motivo)}
          exito="Sector eliminado."
          onHecho={onBorrado}
          siTieneHistorial={
            sector.active
              ? {
                  etiqueta: 'Desactivar en su lugar',
                  ejecutar: (motivo) => adminSectorRepo.update(sector.id, { activo: false, motivo }),
                  exito: 'Sector desactivado.',
                }
              : undefined
          }
        />
      </EspacioAcciones>

      <HistorialBitacora entidad="sector" idEntidad={sector.id} />
    </>
  );
}

/**
 * El cuerpo ya pasó por las reglas del contrato de su operación en `FormularioEntidad`.
 *
 * Backoffice → Catálogo → Sectores (ORDEN-ALAN-WEB-5 Y2, DEC-08). Lista del servidor con búsqueda, provincia y
 * estado en la URL; alta, edición, desactivar y eliminar con motivo. Pide `manage_sectors`.
 */
export const AdminSectores: React.FC = () => {
  const url = useParamsUrl();
  const q = url.get('q');
  const provincia = url.get('provincia');
  const activo = url.get('activo');
  const [creando, setCreando] = useState(false);
  const [provincias, setProvincias] = useState<string[]>([]);

  useEffect(() => {
    sectorRepository
      .buscar()
      .then((lista) => setProvincias([...new Set(lista.map((s) => s.province))].sort((a, b) => a.localeCompare(b, 'es'))))
      .catch(() => setProvincias([]));
  }, []);

  const lista = useListaServidor(
    () =>
      adminSectorRepo.list({
        q: q || undefined,
        provincia: provincia || undefined,
        activo: (activo || undefined) as 'true' | 'false' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [q, provincia, activo, url.pagina].join('|')
  );

  const opcionesProvincia = (provincia && !provincias.includes(provincia) ? [...provincias, provincia] : provincias).map((p) => ({ valor: p, etiqueta: p }));

  return (
    <>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <CampoBusqueda valor={q} onCambiar={(v) => url.set({ q: v })} placeholder="Buscar sector…" etiqueta="Buscar sectores" />
        <FiltroSelect etiqueta="Provincia" valor={provincia} todos="Todas" opciones={opcionesProvincia} onCambiar={(v) => url.set({ provincia: v })} />
        <FiltroSelect
          etiqueta="Estado"
          valor={activo}
          opciones={[
            { valor: 'true', etiqueta: 'Activos' },
            { valor: 'false', etiqueta: 'Desactivados' },
          ]}
          onCambiar={(v) => url.set({ activo: v })}
        />
        <BotonNuevo capacidad="manage_sectors" etiqueta="Nuevo sector" onClick={() => setCreando(true)} />
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudo cargar la lista de sectores."
          vacio={q || provincia || activo ? 'Ningún sector con estos filtros.' : 'Aún no hay sectores en el catálogo.'}
          onPagina={url.setPagina}
        >
          {(items) => (
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Sector</th>
                  <th>Provincia</th>
                  <th>Estado</th>
                  <th>Creado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} data-testid="sector">
                    <td>
                      <button type="button" onClick={() => url.abrir(s.id)} style={{ font: 'inherit', fontWeight: 600, background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'var(--wine)' }}>
                        {s.name}
                      </button>
                    </td>
                    <td>{s.province}</td>
                    <td>
                      <span className={`proto-badge ${s.active ? 'b-ok' : 'b-warn'}`}>{s.active ? 'Activo' : 'Desactivado'}</span>
                    </td>
                    <td style={{ fontSize: 11.5 }}>{formatDateShort(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </EstadoLista>
      </div>

      <PanelDetalle abierto={creando} onCerrar={() => setCreando(false)} titulo="Nuevo sector" descripcion="Las empresas y los hogares solo escogen sectores de esta lista.">
        {creando && (
          <FormularioEntidad
            titulo="Nuevo sector"
            operacion="POST /admin/sectores"
            modo="crear"
            campos={CAMPOS}
            valoresIniciales={{ nombre: '', provincia: provincia || '' }}
            erroresPorCodigo={NOMBRE_REPETIDO}
            etiquetaEnviar="Crear sector"
            enviar={(cuerpo) => adminSectorRepo.create(cuerpo as Peticion<'/admin/sectores', 'post'>)}
            onHecho={(nuevo) => {
              setCreando(false);
              showToast(`Creamos el sector ${nuevo.name}.`, 'success');
              void lista.recargar();
              url.abrir(nuevo.id);
            }}
            onCancelar={() => setCreando(false)}
          />
        )}
      </PanelDetalle>

      <PanelDetalle abierto={Boolean(url.abierto)} onCerrar={url.cerrar} titulo="Sector">
        {url.abierto && (
          <DetalleSector
            id={url.abierto}
            onCambio={() => void lista.recargar()}
            onBorrado={() => {
              url.cerrar();
              void lista.recargar();
            }}
          />
        )}
      </PanelDetalle>
    </>
  );
};
