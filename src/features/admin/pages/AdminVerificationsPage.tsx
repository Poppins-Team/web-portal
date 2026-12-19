import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, ScanSearch } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { BotonLimpiar, CampoFiltro, FechaFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Avatar, Resaltado } from '@/components/ui/Persona';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { VERIFICACION } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { fechaDeReserva, fechaHoraDeReserva } from '@/features/reservas/formato';
import { adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { mensajeError } from '../components/Lista';
import { FiltroActivo } from '../components/Filtros';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { VerificationRow, VerificationStatus } from '../types';
import { colorEmpresa } from '../empresas/comun';
import { COLOR_PERSONAL } from '../verificaciones/revision';

type Tipo = '' | 'personal' | 'empresa';

const ESTADOS: VerificationStatus[] = ['pendiente', 'aprobada', 'rechazada'];
const CHIPS: Array<[string, string]> = [
  ['pendiente', 'Pendientes'],
  ['aprobada', 'Aprobadas'],
  ['rechazada', 'Rechazadas'],
];
const TIPOS: Array<[string, string]> = [
  ['', 'Personal y empresas'],
  ['personal', 'Personal'],
  ['empresa', 'Empresas'],
];

/** Enlace a la revisión; el de una empresa lleva la pista para no tener que adivinar el tipo del envío. */
const rutaRevision = (v: VerificationRow): string =>
  v.kind === 'empresa' ? `/admin/verificaciones/${v.id}?tipo=empresa&empresa=${v.companyId}` : `/admin/verificaciones/${v.id}`;

/**
 * M09-V01 · Verificaciones (`/admin/verificaciones`). Estado, tipo, búsqueda `q` (nombre del personal o de la empresa), «enviada desde» y página van al
 * servidor y quedan en la URL; el número de cada chip es el `total` real con los demás filtros y los cuatro de arriba cuentan todos los envíos. La
 * columna «Documentos» sale de `documentos` (BE-003). Cada fila lleva a la revisión (`/admin/verificaciones/:id`); el panel lateral de antes (`?id=`)
 * pasó a esa página.
 */
export const AdminVerificationsPage: React.FC = () => {
  const url = useParamsUrl();
  const navigate = useNavigate();

  const estado = url.get('estado') as '' | VerificationStatus;
  const tipo = url.get('tipo') as Tipo;
  const q = url.get('q');
  const desde = url.get('desde');
  const idEmpresa = url.get('idEmpresa');
  // El diseño no trae «hasta» ni el orden, pero ya existían: se siguen respetando cuando vienen en la URL.
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const pedir = (e: '' | VerificationStatus, pagina: number, limite: number) =>
    adminVerificationRepo.list({
      tipo: tipo || undefined,
      estado: e || undefined,
      q,
      desde,
      hasta,
      idEmpresa,
      orden: (orden || undefined) as 'fechaEnvio' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const filtrosClave = [tipo, q, desde, hasta, idEmpresa, orden, direccion].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, url.pagina].join('|'), true);

  const { contadores } = useContadoresEstado({
    estados: ['', ...ESTADOS],
    clave: `admin-verificaciones|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as '' | VerificationStatus, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: contadores[''] ?? null },
    ...CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];

  // Los cuatro números de arriba cuentan todos los envíos, sin los filtros de la pantalla.
  const totales = useConsulta(async () => {
    const total = async (e: VerificationStatus, t?: 'empresa') => (await adminVerificationRepo.list({ estado: e, tipo: t, pagina: 1, limite: 1 })).total;
    const [pendientes, empresas, aprobadas, rechazadas] = await Promise.all([total('pendiente'), total('pendiente', 'empresa'), total('aprobada'), total('rechazada')]);
    return { pendientes, empresas, aprobadas, rechazadas };
  });

  // El panel lateral de antes (`?id=`) pasó a la página de revisión.
  if (url.abierto) return <Navigate to={`/admin/verificaciones/${url.abierto}`} replace />;

  const hayFiltros = Boolean(estado || tipo || q || desde || hasta || idEmpresa);
  const limpiar = () =>
    url.set({ estado: undefined, tipo: undefined, q: undefined, desde: undefined, hasta: undefined, idEmpresa: undefined, orden: undefined, direccion: undefined });

  const columnas: ColumnaTabla<VerificationRow>[] = [
    {
      clave: 'nombre',
      titulo: 'Nombre',
      sinEtiqueta: true,
      celda: (v) => (
        <div className="person">
          <Avatar nombre={v.name} color={v.kind === 'empresa' ? colorEmpresa(v.companyId) : COLOR_PERSONAL} redondeo={v.kind === 'empresa' ? 9 : undefined} />
          <div style={{ minWidth: 0 }}>
            <div className="n">
              <Resaltado texto={v.name} buscado={q} />
            </div>
            <div className="e">{v.kind === 'empresa' ? 'Empresa' : 'Personal'}</div>
          </div>
        </div>
      ),
    },
    { clave: 'empresa', titulo: 'Empresa', celda: (v) => <Resaltado texto={v.companyName} buscado={q} /> },
    { clave: 'documentos', titulo: 'Documentos', celda: (v) => `${v.documents.length} ${v.documents.length === 1 ? 'archivo' : 'archivos'}` },
    { clave: 'estado', titulo: 'Estado', celda: (v) => <Badge tono={VERIFICACION[v.status][1]}>{VERIFICACION[v.status][0]}</Badge> },
    { clave: 'enviada', titulo: 'Enviada', celda: (v) => fechaHoraDeReserva(v.submittedAt) },
    { clave: 'decidida', titulo: 'Decidida', celda: (v) => (v.decidedAt ? fechaDeReserva(v.decidedAt) : <span className="faint">—</span>) },
    {
      clave: 'acciones',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (v) => (
        <Link className={v.status === 'pendiente' ? 'btn sm pri' : 'btn sm'} to={rutaRevision(v)} onClick={(e) => e.stopPropagation()}>
          {v.status === 'pendiente' ? <ScanSearch className="i14" /> : <Eye className="i14" />}
          {v.status === 'pendiente' ? 'Revisar' : 'Ver'}
        </Link>
      ),
    },
  ];

  const items = lista.data?.items ?? [];

  return (
    <>
      <PageHead titulo="Verificaciones" subtitulo="Documentos del personal y de las empresas por revisar" />

      {totales.dato && (
        <Conteos
          items={[
            { valor: totales.dato.pendientes, etiqueta: 'Pendientes', tono: 'warn' },
            { valor: totales.dato.empresas, etiqueta: 'Empresas pendientes', tono: 'wine' },
            { valor: totales.dato.aprobadas, etiqueta: 'Aprobadas', tono: 'ok' },
            { valor: totales.dato.rechazadas, etiqueta: 'Rechazadas', tono: 'bad' },
          ]}
        />
      )}

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Buscar" ancho2>
              <Buscador valor={q} onBuscar={(texto) => url.set({ q: texto })} etiqueta="Buscar verificaciones" placeholder="Nombre del personal o empresa…" ocupado={lista.loading && Boolean(q)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Tipo">
              <SelectFiltro valor={tipo} etiquetaAria="Filtrar por tipo" opciones={TIPOS} onCambiar={(v) => url.set({ tipo: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Enviada desde">
              <FechaFiltro valor={desde} etiquetaAria="Enviada desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ estado: v })} etiquetaAria="Filtrar por estado" />
            {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
            {hasta && <FiltroActivo etiqueta="Quitar filtro «enviada hasta»" onQuitar={() => url.set({ hasta: undefined })} />}
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={8} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las verificaciones.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No hay verificaciones con estos filtros"
            description={hayFiltros ? 'Cambia el filtro o borra la búsqueda.' : 'Cuando una empresa o el personal envíen documentos, aparecerán aquí.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(v) => `${v.kind}-${v.id}`} alAbrir={(v) => navigate(rutaRevision(v))} />
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="verificaciones" onCambiar={url.setPagina} />
            )}
          </>
        )}
      </section>
    </>
  );
};

export default AdminVerificationsPage;
