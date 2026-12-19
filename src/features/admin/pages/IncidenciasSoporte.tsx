import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, Plus, RotateCcw, ScanSearch } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Paginador } from '@/components/ui/Paginador';
import { Persona } from '@/components/ui/Persona';
import { Tabla } from '@/components/ui/Tabla';
import { SelectFiltro } from '@/components/ui/TarjetaFiltros';
import type { TonoInsignia } from '@/components/ui/estadosInsignia';
import { fechaHoraSD } from '@/utils/formato';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { usePuede } from '../capacidades';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { FiltroActivo } from '../components/Filtros';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import { adminIncidentRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { TIPO_INCIDENCIA } from '../soporte/comun';
import { RegistrarIncidencia } from '../soporte/RegistrarIncidencia';
import type { AdminIncident, IncidentStatus, IncidentType } from '../types';

const ESTADO: Record<IncidentStatus, [string, TonoInsignia]> = {
  abierta: ['Abierta', 'warn'],
  en_revision: ['En revisión', 'tang'],
  resuelta: ['Resuelta', 'ok'],
};

const CHIPS: Array<['' | IncidentStatus, string]> = [
  ['', 'Todas'],
  ['abierta', 'Abiertas'],
  ['en_revision', 'En revisión'],
  ['resuelta', 'Resueltas'],
];

const TIPOS: Array<[string, string]> = [['', 'Cualquier tipo'], ...Object.entries(TIPO_INCIDENCIA)];

interface Cambio {
  estado: IncidentStatus;
  etiqueta: string;
  icono: React.ReactNode;
  efecto: string;
}

const REVISAR: Cambio = { estado: 'en_revision', etiqueta: 'Pasar a revisión', icono: <ScanSearch className="i14" />, efecto: 'Queda en revisión hasta que la resuelvas.' };
const RESOLVER: Cambio = { estado: 'resuelta', etiqueta: 'Marcar resuelta', icono: <BadgeCheck className="i14" />, efecto: 'Se guarda la fecha de resolución.' };
const REABRIR: Cambio = { estado: 'abierta', etiqueta: 'Reabrir', icono: <RotateCcw className="i14" />, efecto: 'Vuelve a abierta y se borra la fecha de resolución.' };

/** La acción de la fila: el paso siguiente de cada estado. El panel ofrece además los otros cambios. */
const PRINCIPAL: Record<IncidentStatus, Cambio> = { abierta: REVISAR, en_revision: RESOLVER, resuelta: REABRIR };
const EN_PANEL: Record<IncidentStatus, Cambio[]> = {
  abierta: [REVISAR, RESOLVER],
  en_revision: [RESOLVER, { ...REABRIR, etiqueta: 'Volver a abierta' }],
  resuelta: [REABRIR, { ...REVISAR, etiqueta: 'Reabrir en revisión' }],
};

/**
 * M13-V04 · Incidencias del personal en Soporte: `GET /admin/incidencias` con filtros del servidor en la URL y cambio de
 * estado con `PATCH /admin/incidencias/{id}`. La API no tiene un detalle de incidencia: el panel usa la fila de la página.
 */
export const IncidenciasSoporte: React.FC<{ alCambiar?: () => void }> = ({ alCambiar }) => {
  const puede = usePuede();
  const navigate = useNavigate();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | IncidentStatus;
  const tipo = url.get('tipo') as '' | IncidentType;
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const direccion = url.get('direccion');
  const [pendiente, setPendiente] = useState<{ incidencia: AdminIncident; cambio: Cambio } | null>(null);
  const [registrando, setRegistrando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const cancelar = useCallback(() => setPendiente(null), []);

  const pedir = (e: '' | IncidentStatus, pagina: number, limite: number) =>
    adminIncidentRepo.list({
      estado: e || undefined,
      tipo: tipo || undefined,
      idEmpresa,
      desde,
      hasta,
      orden: 'fechaCreacion',
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const clave = [tipo, idEmpresa, desde, hasta].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, clave, direccion, url.pagina].join('|'), true);
  const { contadores, recargar } = useContadoresEstado({
    estados: CHIPS.map(([valor]) => valor),
    clave: `admin-incidencias|${clave}`,
    consultar: async (e) => (await pedir(e as '' | IncidentStatus, 1, 1)).total,
  });

  const abierta = lista.data?.items.find((i) => i.id === url.abierto);
  const gestiona = puede('support_operations');

  const refrescar = async () => {
    recargar();
    alCambiar?.();
    await lista.recargar();
  };

  const confirmar = async () => {
    if (!pendiente) return;
    const { incidencia, cambio } = pendiente;
    setOcupado(true);
    try {
      await adminIncidentRepo.setStatus(incidencia.id, cambio.estado);
      showToast(`Incidencia de ${incidencia.bookingCode}: ${ESTADO[cambio.estado][0].toLowerCase()}.`, 'success');
      setPendiente(null);
      await refrescar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el estado de la incidencia.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  /** El botón de la fila no abre el panel. */
  const boton = (i: AdminIncident) => {
    const cambio = PRINCIPAL[i.status];
    return (
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <button type="button" className={cambio.estado === 'resuelta' ? 'btn sm pri' : 'btn sm'} onClick={() => setPendiente({ incidencia: i, cambio })}>
          {cambio.icono}
          {cambio.etiqueta}
        </button>
      </span>
    );
  };

  return (
    <>
      <div className="toolbar">
        <FiltrosEstado
          opciones={CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }))}
          valor={estado}
          onCambiar={(v) => url.set({ estado: v || undefined })}
        />
        <SelectFiltro valor={tipo} etiquetaAria="Tipo de incidencia" opciones={TIPOS} onCambiar={(v) => url.set({ tipo: v })} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
        <span className="sp" />
        {gestiona && (
          <button type="button" className="btn pri" onClick={() => setRegistrando(true)}>
            <Plus className="i14" />
            Registrar incidencia
          </button>
        )}
      </div>

      {lista.loading && !lista.data ? (
        <TarjetaTablaEsqueleto filas={6} />
      ) : lista.error || !lista.data ? (
        <section className="card">
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las incidencias.')} onRetry={() => void lista.recargar()} />
        </section>
      ) : (
        <section className="card" aria-label="Incidencias">
          {lista.data.items.length === 0 ? (
            <EmptyState title="Sin incidencias con estos filtros" description="" />
          ) : (
            <Tabla<AdminIncident>
              filas={lista.data.items}
              idFila={(i) => i.id}
              alAbrir={(i) => url.abrir(i.id)}
              columnas={[
                { clave: 'reserva', titulo: 'Reserva', celda: (i) => <b className="mono">{i.bookingCode}</b> },
                { clave: 'tipo', titulo: 'Tipo', celda: (i) => TIPO_INCIDENCIA[i.type] },
                { clave: 'personal', titulo: 'Personal', celda: (i) => <Persona nombre={i.staffName} subtitulo={i.companyName} color="#CE4257" /> },
                { clave: 'descripcion', titulo: 'Descripción', envolver: true, celda: (i) => <span className="muted">{i.description ?? 'Sin descripción.'}</span> },
                { clave: 'estado', titulo: 'Estado', celda: (i) => <Badge tono={ESTADO[i.status][1]}>{ESTADO[i.status][0]}</Badge> },
                { clave: 'reportada', titulo: 'Reportada', celda: (i) => fechaHoraSD(i.createdAt) },
                ...(gestiona ? [{ clave: 'accion', titulo: '', sinEtiqueta: true, celda: boton }] : []),
              ]}
            />
          )}
          {lista.data.total > lista.data.limit && (
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="incidencias" onCambiar={url.setPagina} />
          )}
        </section>
      )}

      <PanelDetalle
        abierto={Boolean(url.abierto)}
        onCerrar={url.cerrar}
        titulo={abierta ? `Incidencia de la reserva ${abierta.bookingCode}` : 'Incidencia'}
        descripcion="Detalle de la incidencia"
      >
        {!abierta ? (
          <div className="muted">Esta incidencia no está en la página actual de la lista.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'start', justifyContent: 'space-between' }}>
              <div>
                <b>{TIPO_INCIDENCIA[abierta.type]}</b>
                <div className="muted" style={{ fontSize: 12 }}>
                  {abierta.companyName} · Reportada por {abierta.staffName} · {fechaHoraSD(abierta.createdAt)}
                </div>
              </div>
              <Badge tono={ESTADO[abierta.status][1]}>{ESTADO[abierta.status][0]}</Badge>
            </div>
            <div style={{ fontSize: 13 }}>{abierta.description ?? 'Sin descripción.'}</div>
            {abierta.resolvedAt && <div className="muted">Resuelta el {fechaHoraSD(abierta.resolvedAt)}</div>}
            {puede('view_bookings') && (
              <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(`/admin/reservas/${abierta.bookingId}`)}>
                Ver la reserva
              </button>
            )}
            <EspacioAcciones>
              {gestiona && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {EN_PANEL[abierta.status].map((c) => (
                    <button key={c.estado} type="button" className="btn" onClick={() => setPendiente({ incidencia: abierta, cambio: c })}>
                      {c.icono}
                      {c.etiqueta}
                    </button>
                  ))}
                </div>
              )}
            </EspacioAcciones>
            <HistorialBitacora entidad="incidencia" idEntidad={abierta.id} />
          </div>
        )}
      </PanelDetalle>

      {pendiente && (
        <ConfirmDialog
          isOpen
          icon={pendiente.cambio.icono}
          title={`${pendiente.cambio.etiqueta} · ${pendiente.incidencia.bookingCode}`}
          description={pendiente.cambio.efecto}
          confirmLabel={pendiente.cambio.etiqueta}
          isLoading={ocupado}
          onConfirm={() => void confirmar()}
          onCancel={cancelar}
        />
      )}
      {registrando && <RegistrarIncidencia onCerrar={() => setRegistrando(false)} onRegistrada={() => void refrescar()} />}
    </>
  );
};
