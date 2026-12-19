import React, { useEffect, useState } from 'react';
import { Archive, ArchiveRestore, CircleAlert, Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { Buscador } from '@/components/ui/Buscador';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Paginador } from '@/components/ui/Paginador';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Resaltado } from '@/components/ui/Persona';
import { SelectFiltro } from '@/components/ui/TarjetaFiltros';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { ApiError, getErrorMessage } from '@/lib/api';
import { sectorRepository } from '@/repositories';
import { fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { showToast } from '@/utils/toast';
import { adminSectorRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdminSector } from '../types';
import { PanelSector } from './PanelSector';

type Accion = { tipo: 'desactivar' | 'reactivar' | 'eliminar'; sector: AdminSector };

/**
 * M15-V02 · «Sectores» (`/admin/configuracion?tab=sectores`, `manage_sectors`). Búsqueda, provincia, estado y página van al servidor y quedan en la
 * URL; los números de los chips son el `total` real con los demás filtros. «Nuevo sector» y «Editar» abren el panel (P06/P07); «Desactivar» y
 * «Reactivar» piden el motivo en un diálogo (P08); «Eliminar» pide el motivo y, si el sector está en uso (409 `has_history`), explica por qué no
 * se puede y ofrece desactivarlo con el mismo motivo (P09).
 */
export const PestanaSectores: React.FC<{ alCambiar: () => void }> = ({ alCambiar }) => {
  const url = useParamsUrl();
  const q = url.get('q');
  const provincia = url.get('provincia');
  const estado = url.get('activo');
  const [panel, setPanel] = useState<AdminSector | 'nuevo' | null>(null);
  const [accion, setAccion] = useState<Accion | null>(null);
  const [enUso, setEnUso] = useState<{ sector: AdminSector; motivo: string } | null>(null);
  const [provincias, setProvincias] = useState<string[]>([]);

  const cargarProvincias = () =>
    sectorRepository
      .buscar()
      .then((lista) => setProvincias([...new Set(lista.map((s) => s.province))].sort((a, b) => a.localeCompare(b, 'es'))))
      .catch(() => setProvincias([]));
  useEffect(() => {
    void cargarProvincias();
  }, []);

  const pedir = (activo: string, pagina: number, limite: number) =>
    adminSectorRepo.list({ q: q || undefined, provincia: provincia || undefined, activo: (activo || undefined) as 'true' | 'false' | undefined, pagina, limite });

  const filtrosClave = [q, provincia].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, url.pagina].join('|'));
  const { contadores, recargar: recargarContadores } = useContadoresEstado({
    estados: ['', 'true', 'false'],
    clave: `config-sectores|${filtrosClave}`,
    consultar: async (e) => (await pedir(e, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todos', contador: contadores[''] ?? null },
    { valor: 'true', etiqueta: 'Activos', contador: contadores['true'] ?? null },
    { valor: 'false', etiqueta: 'Desactivados', contador: contadores['false'] ?? null },
  ];

  const despues = () => {
    void lista.recargar();
    recargarContadores();
    void cargarProvincias();
    alCambiar();
  };

  const opcionesProvincia: Array<[string, string]> = [
    ['', 'Todas las provincias'],
    ...(provincia && !provincias.includes(provincia) ? [...provincias, provincia] : provincias).map((p): [string, string] => [p, p]),
  ];

  const ejecutar = async (motivo: string) => {
    if (!accion) return;
    const { tipo, sector } = accion;
    setAccion(null);
    try {
      if (tipo === 'eliminar') {
        await adminSectorRepo.remove(sector.id, motivo);
        showToast(`Eliminamos ${sector.name}.`, 'warning');
      } else {
        await adminSectorRepo.update(sector.id, { activo: tipo === 'reactivar', motivo });
        showToast(tipo === 'reactivar' ? `${sector.name} vuelve a la lista.` : `${sector.name} quedó desactivado.`, 'success');
      }
      despues();
    } catch (err) {
      if (tipo === 'eliminar' && err instanceof ApiError && err.status === 409 && err.codigo === 'has_history') {
        setEnUso({ sector, motivo });
        return;
      }
      showToast(getErrorMessage(err, 'No se pudo hacer el cambio.'), 'error');
    }
  };

  /** «Desactivarlo» del diálogo «está en uso»: usa el motivo que ya se escribió para eliminar. */
  const desactivarEnUso = async () => {
    if (!enUso) return;
    const { sector, motivo } = enUso;
    setEnUso(null);
    try {
      await adminSectorRepo.update(sector.id, { activo: false, motivo });
      showToast(`${sector.name} quedó desactivado.`, 'success');
      despues();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo desactivar el sector.'), 'error');
    }
  };

  const textoAccion = (a: Accion): string => {
    if (a.tipo === 'desactivar') return `Vas a desactivar ${a.sector.name}: sale de la lista pública, pero las zonas y direcciones que lo usan se mantienen`;
    if (a.tipo === 'reactivar') return `Vas a reactivar ${a.sector.name}`;
    return `Vas a eliminar ${a.sector.name}. Si nadie lo usa, se borra para siempre`;
  };

  const columnas: ColumnaTabla<AdminSector>[] = [
    {
      clave: 'nombre',
      titulo: 'Nombre',
      celda: (s) => (
        <b>
          <Resaltado texto={s.name} buscado={q} />
        </b>
      ),
    },
    { clave: 'provincia', titulo: 'Provincia', celda: (s) => <Resaltado texto={s.province} buscado={q} /> },
    { clave: 'estado', titulo: 'Estado', celda: (s) => (s.active ? <Badge tono="ok">Activo</Badge> : <Badge tono="neu">Desactivado</Badge>) },
    { clave: 'creado', titulo: 'Creado', celda: (s) => fechaLarga(fechaSD(s.createdAt)) },
    {
      clave: 'acciones',
      titulo: 'Acciones',
      num: true,
      celda: (s) => (
        <div className="rowacts">
          <button type="button" className="btn sm" onClick={() => setPanel(s)}>
            <Pencil className="i14" />
            Editar
          </button>
          <button type="button" className="btn sm" onClick={() => setAccion({ tipo: s.active ? 'desactivar' : 'reactivar', sector: s })}>
            {s.active ? <Archive className="i14" /> : <ArchiveRestore className="i14" />}
            {s.active ? 'Desactivar' : 'Reactivar'}
          </button>
          <button type="button" className="btn sm dg" onClick={() => setAccion({ tipo: 'eliminar', sector: s })}>
            <Trash2 className="i14" />
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  const items = lista.data?.items ?? [];
  const hayFiltros = Boolean(q || provincia || estado);

  return (
    <>
      <div className="toolbar">
        <Buscador valor={q} onBuscar={(texto) => url.set({ q: texto })} etiqueta="Buscar sectores" placeholder="Buscar sector…" ocupado={lista.loading && Boolean(q)} />
        <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ activo: v })} />
        <SelectFiltro valor={provincia} etiquetaAria="Provincia" opciones={opcionesProvincia} onCambiar={(v) => url.set({ provincia: v })} />
        <span className="sp" />
        <button type="button" className="btn pri" onClick={() => setPanel('nuevo')}>
          <Plus className="i14" />
          Nuevo sector
        </button>
      </div>

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={8} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los sectores.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState
            title={hayFiltros ? 'No encontramos sectores' : 'Aún no hay sectores'}
            description={hayFiltros ? 'Cambia el filtro o borra la búsqueda.' : 'Crea el primero para que las empresas y los hogares puedan escogerlo.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(s) => s.id} />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="sectores" onCambiar={url.setPagina} />
          </>
        )}
      </section>

      <p className="note" style={{ marginTop: 12 }}>
        <Info />
        Las empresas y los hogares solo escogen sectores de esta lista. Si un sector ya está en uso, desactívalo en lugar de eliminarlo.
      </p>

      {panel && (
        <PanelSector
          sector={panel === 'nuevo' ? null : panel}
          provincias={provincias}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            despues();
          }}
        />
      )}

      <PedirMotivo isOpen={accion !== null} accion={accion ? textoAccion(accion) : ''} onGuardar={(m) => void ejecutar(m)} onCancelar={() => setAccion(null)} />

      <ConfirmDialog
        isOpen={enUso !== null}
        icon={<CircleAlert />}
        title={`${enUso?.sector.name ?? ''} está en uso`}
        description="Hay zonas de empresas o direcciones de hogares en este sector, así que no se puede borrar. Puedes desactivarlo para que deje de aparecer en la lista."
        confirmLabel={enUso?.sector.active ? 'Desactivarlo' : 'Entendido'}
        onConfirm={() => (enUso?.sector.active ? void desactivarEnUso() : setEnUso(null))}
        onCancel={() => setEnUso(null)}
      />
    </>
  );
};
