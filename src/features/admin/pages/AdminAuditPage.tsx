import React, { useEffect, useState } from 'react';
import { BadgeCheck, Ban, CirclePlus, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { PageHead } from '@/components/ui/PageHead';
import { Paginador } from '@/components/ui/Paginador';
import { Tabla } from '@/components/ui/Tabla';
import { BotonLimpiar, CampoFiltro, FechaFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { fechaSD, horaSD } from '@/utils/dates';
import { fechaCorta, fechaHoraSD, hora12 } from '@/utils/formato';
import { ACCIONES_BITACORA, nombreAccion } from '../components/acciones';
import { MarcaResaltada } from '../components/Detalle';
import { DiffBitacora } from '../components/DiffBitacora';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import { adminAuditRepo, adminUserRepo, TAMANO_PAGINA_ADMIN } from '../services';
import type { AuditEvent } from '../types';

const ENTIDADES: Array<[string, string]> = [
  ['empresa', 'Empresa'],
  ['zona_empresa', 'Zona de empresa'],
  ['servicio_empresa', 'Servicio de empresa'],
  ['empresa_servicio_adicional', 'Adicional de empresa'],
  ['cupo', 'Cupo'],
  ['reserva', 'Reserva'],
  ['pago', 'Pago'],
  ['ajuste_financiero', 'Ajuste'],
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
  ['notificacion', 'Aviso'],
  ['parametro', 'Configuración'],
];
const nombreEntidad = (entidad: string): string => ENTIDADES.find(([v]) => v === entidad)?.[1] ?? nombreAccion(entidad);

/** Un valor que llega por la URL y no está en la lista se agrega, para que el select lo muestre. */
const conElegido = (opciones: Array<[string, string]>, valor: string, etiqueta: string): Array<[string, string]> =>
  !valor || opciones.some(([v]) => v === valor) ? opciones : [...opciones, [valor, etiqueta]];

const ACCIONES: Array<[string, string]> = ACCIONES_BITACORA.map((a): [string, string] => [a, nombreAccion(a)]).sort((a, b) =>
  a[1].localeCompare(b[1], 'es')
);

/** Lo que «Limpiar filtros» quita; `direccion` solo llega por la URL. */
const FILTROS = ['entidad', 'accion', 'idAdministrador', 'desde', 'hasta', 'idEntidad', 'direccion'];

/** La API solo acepta un identificador completo en `idEntidad`. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tipo de acción según su nombre: la insignia de la columna «Acción». */
function TipoAccion({ accion }: { accion: string }) {
  const [etiqueta, tono, Icono] = /crear/.test(accion)
    ? (['Creación', 'ok', CirclePlus] as const)
    : /suspender|rechazar|anular/.test(accion)
      ? (['Restricción', 'bad', Ban] as const)
      : /certificar|aprobar/.test(accion)
        ? (['Aprobación', 'ok', BadgeCheck] as const)
        : (['Modificación', 'info', Pencil] as const);
  return (
    <Badge tono={tono} sinPunto>
      <Icono className="i14" />
      {etiqueta}
    </Badge>
  );
}

/**
 * M14-V01 · Auditoría (/admin/auditoria), solo para quien tiene `view_audit_log`. Los filtros los aplica el
 * servidor y quedan en la URL; las fechas son días de Santo Domingo.
 */
export const AdminAuditPage: React.FC = () => {
  const url = useParamsUrl();
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const idAdministrador = url.get('idAdministrador');
  const accion = url.get('accion');
  const entidad = url.get('entidad');
  const idEntidad = url.get('idEntidad');
  const direccion = url.get('direccion');

  const [registro, setRegistro] = useState(idEntidad);
  useEffect(() => setRegistro(idEntidad), [idEntidad]);
  const escribirRegistro = (valor: string) => {
    setRegistro(valor);
    const limpio = valor.trim();
    if (!limpio || UUID.test(limpio)) url.set({ idEntidad: limpio || undefined });
  };
  const registroIncompleto = registro.trim() !== '' && !UUID.test(registro.trim());

  // Una sola página de cuentas de administrador (el máximo del contrato); si falla, el filtro queda en «Todos».
  const [admins, setAdmins] = useState<Array<[string, string]>>([]);
  useEffect(() => {
    let vigente = true;
    adminUserRepo
      .list({ rol: 'administrador', pagina: 1, limite: 50 })
      .then((res) => vigente && setAdmins(res.items.map((c): [string, string] => [c.id, c.name])))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);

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
  const nombreDelElegido = lista.data?.items.find((e) => e.adminId === idAdministrador)?.adminName ?? idAdministrador;

  return (
    <>
      <PageHead titulo="Auditoría" subtitulo="Historial completo de los cambios hechos por administradores" />

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Entidad">
              <SelectFiltro
                valor={entidad}
                etiquetaAria="Entidad"
                opciones={conElegido([['', 'Todas'], ...ENTIDADES], entidad, nombreEntidad(entidad))}
                onCambiar={(v) => url.set({ entidad: v })}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Acción">
              <SelectFiltro
                valor={accion}
                etiquetaAria="Acción"
                opciones={conElegido([['', 'Todas'], ...ACCIONES], accion, nombreAccion(accion))}
                onCambiar={(v) => url.set({ accion: v })}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Administrador">
              <SelectFiltro
                valor={idAdministrador}
                etiquetaAria="Administrador"
                opciones={conElegido([['', 'Todos'], ...admins], idAdministrador, nombreDelElegido)}
                onCambiar={(v) => url.set({ idAdministrador: v })}
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor={desde} etiquetaAria="Desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Hasta">
              <FechaFiltro valor={hasta} etiquetaAria="Hasta" onCambiar={(v) => url.set({ hasta: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="ID de registro">
              <input
                className="inp"
                value={registro}
                onChange={(e) => escribirRegistro(e.target.value)}
                placeholder="Identificador"
                aria-label="ID de registro"
                aria-invalid={registroIncompleto}
              />
              {registroIncompleto && <span className="hint">Escribe el identificador completo.</span>}
            </CampoFiltro>
            <div className="field" style={{ flex: '0 0 auto' }}>
              <BotonLimpiar
                onClick={() => {
                  setRegistro('');
                  url.set(Object.fromEntries(FILTROS.map((f) => [f, undefined])));
                }}
              />
            </div>
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={6} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudo cargar la bitácora.')} onRetry={() => void lista.recargar()} />
        ) : lista.data.items.length === 0 ? (
          <EmptyState title="Sin eventos con estos filtros" description="Amplía el rango de fechas o limpia los filtros." />
        ) : (
          <>
            <Tabla<AuditEvent>
              className="bitacora"
              filas={lista.data.items}
              idFila={(e) => e.id}
              columnas={[
                {
                  clave: 'fecha',
                  titulo: 'Fecha',
                  celda: (e) => (
                    <span style={{ whiteSpace: 'nowrap' }} title={fechaHoraSD(e.date)}>
                      {fechaCorta(fechaSD(e.date))}, {hora12(horaSD(e.date))}
                    </span>
                  ),
                },
                { clave: 'admin', titulo: 'Administrador', celda: (e) => e.adminName },
                {
                  clave: 'accion',
                  titulo: 'Acción',
                  celda: (e) => (
                    <>
                      <TipoAccion accion={e.action} />
                      <MarcaResaltada accion={e.action} />
                      <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>
                        {nombreAccion(e.action)}
                      </div>
                    </>
                  ),
                },
                { clave: 'entidad', titulo: 'Entidad', celda: (e) => nombreEntidad(e.entity) },
                {
                  clave: 'registro',
                  titulo: 'Registro',
                  celda: (e) => (
                    <>
                      <b>{e.label ?? '—'}</b>
                      <br />
                      <span className="mono muted" style={{ display: 'inline-block', width: '18ch', whiteSpace: 'normal', wordBreak: 'break-all', fontSize: 11 }}>
                        {e.entityId ?? '—'}
                      </span>
                    </>
                  ),
                },
                { clave: 'cambio', titulo: 'Antes y después', envolver: true, celda: (e) => <DiffBitacora antes={e.before} despues={e.after} /> },
                { clave: 'motivo', titulo: 'Motivo', envolver: true, celda: (e) => e.reason ?? <span className="faint">—</span> },
              ]}
            />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="eventos" onCambiar={url.setPagina} />
          </>
        )}
      </section>
    </>
  );
};

export default AdminAuditPage;
