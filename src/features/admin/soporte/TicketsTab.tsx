import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Building2, Plus, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Buscador } from '@/components/ui/Buscador';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Paginador } from '@/components/ui/Paginador';
import { Resaltado } from '@/components/ui/Persona';
import { BotonLimpiar, CampoFiltro, InterruptorFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { ESTADO_TICKET, PRIORIDAD_TICKET } from '@/components/ui/estadosInsignia';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { cn } from '@/utils/cn';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { usePuede } from '../capacidades';
import { FiltroActivo } from '../components/Filtros';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import { adminTicketRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import type { TicketKind, TicketPriority, TicketStatus } from '../types';
import { DetalleTicket } from './DetalleTicket';
import { NuevoTicket } from './NuevoTicket';
import { SlaTicket } from './SlaTicket';

const CHIPS: Array<['' | TicketStatus, string]> = [
  ['', 'Todos'],
  ['abierto', 'Abiertos'],
  ['en_proceso', 'En proceso'],
  ['respondido', 'Respondidos'],
  ['resuelto', 'Resueltos'],
];
const PRIORIDADES: Array<[string, string]> = [
  ['', 'Cualquier prioridad'],
  ['alta', 'Prioridad alta'],
  ['media', 'Prioridad media'],
  ['baja', 'Prioridad baja'],
];
const SLA: Array<[string, string]> = [
  ['', 'Cualquier SLA'],
  ['vencido', 'SLA vencido'],
  ['por_vencer', 'SLA por vencer'],
];
const TIPOS: Array<[string, string]> = [['', 'Cualquier tipo'], ...Object.entries(TICKET_TYPE_LABELS)];
const ABIERTO_POR: Array<[string, string]> = [
  ['', 'Hogar o empresa'],
  ['hogar', 'Hogar'],
  ['empresa', 'Empresa'],
];
/** Lo que «Limpiar filtros» quita; `idEmpresa`, fechas y orden solo llegan por la URL. */
const FILTROS = ['estado', 'codigo', 'prioridad', 'sla', 'tipo', 'abiertoPor', 'idAdministrador', 'idEmpresa', 'desde', 'hasta', 'orden', 'direccion'];

/**
 * M13-V01 y V02 · Tickets: filtros del servidor en la URL, lista a la izquierda y el ticket escogido (`?id=`, o el primero)
 * a la derecha. Los contadores de los chips son el `total` de cada estado con los demás filtros.
 */
export const TicketsTab: React.FC<{ alCambiar: () => void }> = ({ alCambiar }) => {
  const puede = usePuede();
  const url = useParamsUrl();
  const { search } = useLocation();
  const yo = useAdminAuthStore((s) => s.user);
  const [nuevo, setNuevo] = useState(false);

  const estado = url.get('estado') as '' | TicketStatus;
  const prioridad = url.get('prioridad') as '' | TicketPriority;
  const sla = url.get('sla') as '' | 'vencido' | 'por_vencer';
  const tipo = url.get('tipo') as '' | TicketKind;
  const abiertoPor = url.get('abiertoPor') as '' | 'hogar' | 'empresa';
  const codigo = url.get('codigo');
  const idAdministrador = url.get('idAdministrador');
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const pedir = (e: '' | TicketStatus, pagina: number, limite: number) =>
    adminTicketRepo.list({
      estado: e || undefined,
      prioridad: prioridad || undefined,
      sla: sla || undefined,
      tipo: tipo || undefined,
      abiertoPor: abiertoPor || undefined,
      codigo,
      idAdministrador,
      idEmpresa,
      desde,
      hasta,
      orden: (orden || undefined) as 'prioridad' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const clave = [prioridad, sla, tipo, abiertoPor, codigo, idAdministrador, idEmpresa, desde, hasta].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, clave, orden, direccion, url.pagina].join('|'), true);
  const { contadores, recargar } = useContadoresEstado({
    estados: CHIPS.map(([valor]) => valor),
    clave: `admin-tickets|${clave}`,
    consultar: async (e) => (await pedir(e as '' | TicketStatus, 1, 1)).total,
  });

  const items = lista.data?.items ?? [];
  const escogido = url.abierto || items[0]?.id || '';
  const cambio = () => {
    void lista.recargar();
    recargar();
    alCambiar();
  };
  const enlace = (id: string) => {
    const p = new URLSearchParams(search);
    p.set('id', id);
    return { search: `?${p.toString()}` };
  };

  return (
    <>
      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Código">
              <Buscador valor={codigo} minimo={3} onBuscar={(texto) => url.set({ codigo: texto })} etiqueta="Buscar por código de ticket" placeholder="TCK-…" ocupado={lista.loading && Boolean(codigo)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Prioridad">
              <SelectFiltro valor={prioridad} etiquetaAria="Filtrar por prioridad" opciones={PRIORIDADES} onCambiar={(v) => url.set({ prioridad: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="SLA">
              <SelectFiltro valor={sla} etiquetaAria="Filtrar por SLA" opciones={SLA} onCambiar={(v) => url.set({ sla: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Tipo">
              <SelectFiltro valor={tipo} etiquetaAria="Tipo" opciones={TIPOS} onCambiar={(v) => url.set({ tipo: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Abierto por">
              <SelectFiltro valor={abiertoPor} etiquetaAria="Abierto por" opciones={ABIERTO_POR} onCambiar={(v) => url.set({ abiertoPor: v })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado
              opciones={CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null }))}
              valor={estado}
              onCambiar={(v) => url.set({ estado: v })}
            />
            {yo && (
              <InterruptorFiltro
                activo={idAdministrador === yo.id}
                etiqueta="Asignados a mí"
                icono={<UserCheck className="i14" />}
                onCambiar={(on) => url.set({ idAdministrador: on ? yo.id : undefined })}
              />
            )}
            {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
            <span className="sp" />
            <BotonLimpiar onClick={() => url.set(Object.fromEntries(FILTROS.map((f) => [f, undefined])))} />
            {puede('support_operations') && (
              <button type="button" className="btn pri" onClick={() => setNuevo(true)}>
                <Plus className="i14" />
                Nuevo ticket
              </button>
            )}
          </>
        }
      />

      {lista.loading && !lista.data ? (
        <TarjetaTablaEsqueleto filas={6} />
      ) : lista.error || !lista.data ? (
        <section className="card">
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los tickets.')} onRetry={() => void lista.recargar()} />
        </section>
      ) : (
        <div className="md">
          <section className="card" aria-label="Tickets">
            {items.length === 0 ? (
              <EmptyState title="Sin tickets con estos filtros" description="" />
            ) : (
              items.map((t) => (
                <Link key={t.id} to={enlace(t.id)} className={cn('tk', t.id === escogido && 'on')}>
                  <div className="r1">
                    <span className="c mono">
                      <Resaltado texto={t.code} buscado={codigo} />
                    </span>
                    <Badge tono={PRIORIDAD_TICKET[t.priority][1]}>{PRIORIDAD_TICKET[t.priority][0]}</Badge>
                    <Badge tono={ESTADO_TICKET[t.status][1]}>{ESTADO_TICKET[t.status][0]}</Badge>
                  </div>
                  <div style={{ fontSize: 12.5 }}>
                    {TICKET_TYPE_LABELS[t.type]} · Abierto por {t.openedBy === 'hogar' ? 'un hogar' : 'una empresa'}
                  </div>
                  {t.company && (
                    <div className="muted" style={{ fontSize: 11.5, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Building2 className="i14" />
                      {t.company.name}
                    </div>
                  )}
                  <div>
                    <SlaTicket vence={t.slaDueAt} estado={t.status} />
                  </div>
                </Link>
              ))
            )}
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="tickets" onCambiar={url.setPagina} />
            )}
          </section>
          {escogido ? <DetalleTicket key={escogido} id={escogido} onCambio={cambio} /> : <section className="card" />}
        </div>
      )}

      {nuevo && (
        <NuevoTicket
          onCerrar={() => setNuevo(false)}
          onCreado={(t) => {
            url.abrir(t.id);
            cambio();
          }}
        />
      )}
    </>
  );
};
