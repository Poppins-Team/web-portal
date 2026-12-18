import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, Eye } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { BotonLimpiar, CampoFiltro, FechaFiltro, SelectFiltro, TarjetaFiltros } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Avatar, Resaltado } from '@/components/ui/Persona';
import { Estrellas } from '@/components/ui/Estrellas';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador } from '@/components/ui/Paginador';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { ESTADO_EMPRESA } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { showToast } from '@/utils/toast';
import { fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { adminCompanyRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AdminCompany, CertificationStatus } from '../types';
import { colorEmpresa, AVISO_CORREO_RESPONSABLE } from '../empresas/comun';
import { PanelNuevaEmpresa } from '../empresas/PanelNuevaEmpresa';

const ESTADOS: CertificationStatus[] = ['pendiente', 'certificada', 'suspendida'];
const CHIPS: Array<[string, string]> = [
  ['pendiente', 'Pendientes'],
  ['certificada', 'Certificadas'],
  ['suspendida', 'Suspendidas'],
];

const ORDEN: Array<[string, string]> = [
  ['', 'Fecha de alta'],
  ['nombreComercial', 'Nombre comercial'],
  ['calificacion', 'Calificación'],
];

/**
 * M08-V01 · Empresas (`/admin/empresas`). Estado, búsqueda `q` (nombre, razón social, RNC o correo), alta desde, orden y página van al servidor y
 * quedan en la URL; el número de cada chip es el `total` real con los demás filtros. La columna «Personal» sale de `totalPersonal` (BE-002). «Nueva
 * empresa» (`manage_companies`) abre el alta asistida. El perfil es una página (`/admin/empresas/:id`); `?id=` del panel de antes lleva a ella.
 * La columna «Comisión» sale de `tasaComision` (BE-018): el porcentaje propio o «General» cuando es `null`.
 */
export const AdminCompaniesPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const navigate = useNavigate();

  const estado = url.get('estado') as '' | CertificationStatus;
  const q = url.get('q');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const [creando, setCreando] = useState(false);

  const pedir = (e: '' | CertificationStatus, pagina: number, limite: number) =>
    adminCompanyRepo.list({
      estado: e || undefined,
      q,
      desde,
      hasta,
      orden: (orden || undefined) as 'nombreComercial' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const filtrosClave = [q, desde, hasta, orden, direccion].join('|');
  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), [estado, filtrosClave, url.pagina].join('|'), true);

  const { contadores } = useContadoresEstado({
    estados: ['', ...ESTADOS],
    clave: `admin-empresas|${filtrosClave}`,
    consultar: async (e) => (await pedir(e as '' | CertificationStatus, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: contadores[''] ?? null },
    ...CHIPS.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];

  // Los cuatro números de arriba y el subtítulo cuentan todas las empresas, sin los filtros de la pantalla.
  const totales = useConsulta(async () => {
    const [todas, ...porEstado] = await Promise.all([undefined, ...ESTADOS].map((e) => adminCompanyRepo.list({ estado: e, pagina: 1, limite: 1 })));
    return { todas: todas.total, porEstado: porEstado.map((p) => p.total) };
  });

  // El panel lateral de antes (`?id=`) pasó a la página del perfil.
  if (url.abierto) return <Navigate to={`/admin/empresas/${url.abierto}`} replace />;

  const hayFiltros = Boolean(estado || q || desde || hasta || orden);
  const limpiar = () => url.set({ estado: undefined, q: undefined, desde: undefined, hasta: undefined, orden: undefined, direccion: undefined });

  const columnas: ColumnaTabla<AdminCompany>[] = [
    {
      clave: 'empresa',
      titulo: 'Empresa',
      sinEtiqueta: true,
      celda: (c) => (
        <div className="person">
          <Avatar nombre={c.name} color={colorEmpresa(c.id)} redondeo={9} />
          <div>
            <div className="n">
              <Resaltado texto={c.name} buscado={q} />
            </div>
            <div className="e">
              <Resaltado texto={c.legalName} buscado={q} />
            </div>
          </div>
        </div>
      ),
    },
    { clave: 'rnc', titulo: 'RNC', celda: (c) => <span className="mono"><Resaltado texto={c.rnc} buscado={q} /></span> },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (c) => (
        <>
          <Badge tono={ESTADO_EMPRESA[c.status][1]}>{ESTADO_EMPRESA[c.status][0]}</Badge>
          {c.pendingVerification && (
            <>
              {' '}
              <Badge tono="info" sinPunto>
                Documentos por revisar
              </Badge>
            </>
          )}
        </>
      ),
    },
    {
      clave: 'calificacion',
      titulo: 'Calificación',
      celda: (c) =>
        c.totalReviews > 0 ? (
          <>
            <Estrellas valor={c.rating} /> <span className="muted">{c.rating.toFixed(1)} ({c.totalReviews})</span>
          </>
        ) : (
          <span className="faint">Sin reseñas</span>
        ),
    },
    { clave: 'comision', titulo: 'Comisión', celda: (c) => (c.commissionRate === null ? 'General' : `${c.commissionRate}%`) },
    { clave: 'personal', titulo: 'Personal', num: true, celda: (c) => c.staffCount },
    { clave: 'alta', titulo: 'Alta', celda: (c) => fechaLarga(fechaSD(c.createdAt)) },
    {
      clave: 'acciones',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (c) => (
        <Link className="btn sm" to={`/admin/empresas/${c.id}`}>
          <Eye className="i14" />
          Ver perfil
        </Link>
      ),
    },
  ];

  const totalGeneral = totales.dato?.todas;
  const items = lista.data?.items ?? [];

  return (
    <>
      <PageHead titulo="Empresas" subtitulo={totalGeneral === undefined ? undefined : `${totalGeneral} ${totalGeneral === 1 ? 'empresa registrada' : 'empresas registradas'}`}>
        {puede('manage_companies') && (
          <button type="button" className="btn pri" onClick={() => setCreando(true)}>
            <Building2 className="i14" />
            Nueva empresa
          </button>
        )}
      </PageHead>

      {totales.dato && (
        <Conteos
          items={[
            { valor: totales.dato.todas, etiqueta: 'Empresas', tono: 'wine' },
            { valor: totales.dato.porEstado[1], etiqueta: 'Certificadas', tono: 'ok' },
            { valor: totales.dato.porEstado[0], etiqueta: 'Pendientes', tono: 'warn' },
            { valor: totales.dato.porEstado[2], etiqueta: 'Suspendidas', tono: 'bad' },
          ]}
        />
      )}

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Buscar" ancho2>
              <Buscador valor={q} onBuscar={(texto) => url.set({ q: texto })} etiqueta="Buscar empresas" minimo={2} placeholder="Nombre, razón social, RNC o correo…" ocupado={lista.loading && Boolean(q)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Alta desde">
              <FechaFiltro valor={desde} etiquetaAria="Alta desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Orden">
              <SelectFiltro
                valor={orden}
                etiquetaAria="Orden"
                opciones={ORDEN}
                onCambiar={(v) => url.set({ orden: v, direccion: v === 'nombreComercial' ? 'asc' : v === 'calificacion' ? 'desc' : undefined })}
              />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ estado: v })} />
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={8} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las empresas.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No hay empresas con este estado"
            description={hayFiltros ? 'Cambia el filtro o borra la búsqueda.' : 'Cuando se registre una empresa, aparecerá aquí.'}
          />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(c) => c.id} alAbrir={(c) => navigate(`/admin/empresas/${c.id}`)} />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="empresas" onCambiar={url.setPagina} />
          </>
        )}
      </section>

      {creando && (
        <PanelNuevaEmpresa
          alCerrar={() => setCreando(false)}
          alCrear={(empresa, correoEnviado) => {
            setCreando(false);
            if (correoEnviado) showToast(`Creamos ${empresa.nombre}. Queda pendiente hasta que suba sus documentos y la certifiques.`, 'success');
            else showToast(`Creamos ${empresa.nombre}. ${AVISO_CORREO_RESPONSABLE}.`, 'warning');
            navigate(`/admin/empresas/${empresa.idEmpresa}`);
          }}
        />
      )}
    </>
  );
};

export default AdminCompaniesPage;
