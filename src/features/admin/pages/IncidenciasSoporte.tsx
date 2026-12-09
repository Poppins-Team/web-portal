import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminIncidentRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminIncident, IncidentStatus, IncidentType } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista } from '../components/Lista';
import { FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const ESTADO_ETIQUETA: Record<IncidentStatus, string> = {
  abierta: 'Abierta',
  en_revision: 'En revisión',
  resuelta: 'Resuelta',
};
const ESTADO_INSIGNIA: Record<IncidentStatus, string> = { abierta: 'b-warn', en_revision: 'b-tang', resuelta: 'b-ok' };

const TIPO_ETIQUETA: Record<IncidentType, string> = {
  acceso_denegado: 'Acceso denegado',
  cliente_ausente: 'Cliente ausente',
  condiciones_inseguras: 'Condiciones inseguras',
  dano_material: 'Daño material',
  otro: 'Otro',
};

const ESTADOS: { valor: '' | IncidentStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'abierta', etiqueta: 'Abiertas' },
  { valor: 'en_revision', etiqueta: 'En revisión' },
  { valor: 'resuelta', etiqueta: 'Resueltas' },
];

const TIPOS = (Object.keys(TIPO_ETIQUETA) as IncidentType[]).map((t) => ({ valor: t, etiqueta: TIPO_ETIQUETA[t] }));

/** Cambios de estado que se ofrecen desde cada estado. */
const SIGUIENTES: Record<IncidentStatus, { estado: IncidentStatus; etiqueta: string }[]> = {
  abierta: [
    { estado: 'en_revision', etiqueta: 'Pasar a revisión' },
    { estado: 'resuelta', etiqueta: 'Marcar resuelta' },
  ],
  en_revision: [
    { estado: 'resuelta', etiqueta: 'Marcar resuelta' },
    { estado: 'abierta', etiqueta: 'Volver a abierta' },
  ],
  resuelta: [{ estado: 'en_revision', etiqueta: 'Reabrir en revisión' }],
};

/**
 * X3 (WEB-014) · Incidencias del personal en Soporte: `GET /admin/incidencias` con filtros del servidor
 * en la URL y cambio de estado con `PATCH /admin/incidencias/{id}`. La API no tiene un detalle de
 * incidencia: el panel usa la fila de la página actual.
 */
export const IncidenciasSoporte: React.FC = () => {
  const puede = usePuede();
  const navigate = useNavigate();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | IncidentStatus;
  const tipo = url.get('tipo') as '' | IncidentType;
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const direccion = url.get('direccion');
  const [ocupado, setOcupado] = useState(false);

  const lista = useListaServidor(
    () =>
      adminIncidentRepo.list({
        estado: estado || undefined,
        tipo: tipo || undefined,
        idEmpresa,
        desde,
        hasta,
        orden: 'fechaCreacion',
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [estado, tipo, idEmpresa, desde, hasta, direccion, url.pagina].join('|'),
    true
  );

  const abierta: AdminIncident | undefined = lista.data?.items.find((i) => i.id === url.abierto);
  const canManage = puede('support_operations');

  const cambiarEstado = async (incidencia: AdminIncident, nuevo: IncidentStatus) => {
    setOcupado(true);
    try {
      await adminIncidentRepo.setStatus(incidencia.id, nuevo);
      showToast(`Incidencia de la reserva ${incidencia.bookingCode}: ${ESTADO_ETIQUETA[nuevo].toLowerCase()}.`, 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el estado de la incidencia.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ESTADOS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
        <FiltroSelect etiqueta="Tipo de incidencia" valor={tipo} opciones={TIPOS} onCambiar={(v) => url.set({ tipo: v })} />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden
          opciones={[{ valor: 'fechaCreacion', etiqueta: 'Fecha del reporte' }]}
          orden="fechaCreacion"
          direccion={direccion}
          onCambiar={(c) => url.set({ direccion: c.direccion })}
        />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
      </div>

      <div className="proto-card">
        <div className="cardhead">
          <div className="t">Incidencias {lista.data ? `(${lista.data.total})` : ''}</div>
        </div>
        <EstadoLista
          data={lista.data}
          loading={lista.loading}
          error={lista.error}
          onRetry={lista.recargar}
          fallback="No se pudieron cargar las incidencias."
          vacio="No hay incidencias con estos filtros."
          onPagina={url.setPagina}
        >
          {(items) =>
            items.map((i) => (
              <div
                key={i.id}
                className="vitem"
                data-testid="incidencia"
                onClick={() => url.abrir(i.id)}
                style={{ cursor: 'pointer', background: url.abierto === i.id ? '#fdf6f2' : '#fff' }}
              >
                <div className="info">
                  <div className="nm">
                    {i.bookingCode} · {TIPO_ETIQUETA[i.type]}
                  </div>
                  <div className="proto-muted">
                    {i.companyName} · {i.staffName} · {formatDateTime(i.createdAt)}
                  </div>
                </div>
                <span className={`proto-badge ${ESTADO_INSIGNIA[i.status]}`}>{ESTADO_ETIQUETA[i.status]}</span>
              </div>
            ))
          }
        </EstadoLista>
      </div>

      <PanelDetalle
        abierto={Boolean(url.abierto)}
        onCerrar={url.cerrar}
        titulo={abierta ? `Incidencia de la reserva ${abierta.bookingCode}` : 'Incidencia'}
        descripcion="Detalle de la incidencia"
      >
        {!abierta ? (
          <div className="proto-muted">Esta incidencia no está en la página actual de la lista.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="cardhead" style={{ marginBottom: 0 }}>
              <div>
                <div className="t">{TIPO_ETIQUETA[abierta.type]}</div>
                <div className="proto-muted">
                  {abierta.companyName} · Reportada por {abierta.staffName} · {formatDateTime(abierta.createdAt)}
                </div>
              </div>
              <span className={`proto-badge ${ESTADO_INSIGNIA[abierta.status]}`}>{ESTADO_ETIQUETA[abierta.status]}</span>
            </div>
            <div style={{ fontSize: 13 }}>{abierta.description ?? 'Sin descripción.'}</div>
            {abierta.resolvedAt && <div className="proto-muted">Resuelta el {formatDateTime(abierta.resolvedAt)}</div>}
            {puede('view_bookings') && (
              <button className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(`/admin/reservas?id=${abierta.bookingId}`)}>
                Ver la reserva →
              </button>
            )}
            <EspacioAcciones>
              {canManage && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {SIGUIENTES[abierta.status].map((s) => (
                    <button
                      key={s.estado}
                      className={`tbtn ${s.estado === 'resuelta' ? 'pri' : ''}`}
                      disabled={ocupado}
                      onClick={() => cambiarEstado(abierta, s.estado)}
                    >
                      {s.etiqueta}
                    </button>
                  ))}
                </div>
              )}
            </EspacioAcciones>
            <HistorialBitacora entidad="incidencia" idEntidad={abierta.id} />
          </div>
        )}
      </PanelDetalle>
    </>
  );
};
