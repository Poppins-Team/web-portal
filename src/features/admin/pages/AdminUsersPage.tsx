import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, HousePlus, Pause, Play, Trash2, UserPlus } from 'lucide-react';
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
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { showToast } from '@/utils/toast';
import { fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { adminUserRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { NIVEL_ETIQUETA } from '../niveles';
import { FiltroActivo } from '../components/Filtros';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { AccountRole, AccountStatus, AdminRole, UserAccount } from '../types';
import { useAccionesCuenta } from '../usuarios/AccionesCuenta';
import { PanelNuevoAdmin, PanelNuevoHogar } from '../usuarios/PanelesCuenta';
import { ESTADO_CUENTA, esRol, ROL_CHIP, ROL_COLOR, ROL_ETIQUETA, ROL_TONO, ROLES } from '../usuarios/comun';
import { AVISO_CORREO_NO_ENVIADO } from '../hogares/comun';

const ESTADOS: Array<[string, string]> = [
  ['', 'Cualquier estado'],
  ['activa', 'Activas'],
  ['suspendida', 'Suspendidas'],
  ['invitada', 'Invitadas'],
];

const NIVELES: Array<[string, string]> = [['', 'Cualquier nivel'], ...(Object.keys(NIVEL_ETIQUETA) as AdminRole[]).map((n): [string, string] => [n, NIVEL_ETIQUETA[n]])];

const ORDEN: Array<[string, string]> = [
  ['', 'Más recientes primero'],
  ['nombre', 'Nombre (A–Z)'],
];

/**
 * M07-V01 · Usuarios (`/admin/usuarios`): las cuentas de los cuatro roles, con los filtros del servidor en la URL (rol, estado, nivel, empresa,
 * alta desde, búsqueda `q` y orden). El número de cada chip es el `total` real con los demás filtros. Cada fila lleva «Ver» (el perfil es una
 * página: `/admin/usuarios/:rol/:id`), «Suspender o Reactivar» (`manage_accounts`) y «Eliminar» (`manage_accounts`, como en el backend: superadmin y operaciones; las cuentas de administrador solo las elimina el superadmin). «Nuevo hogar»
 * (`manage_households`) y «Nuevo administrador» (`manage_admins`) abren sus paneles. `?id=rol.id` (el panel lateral de antes) lleva al perfil.
 */
export const AdminUsersPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const navigate = useNavigate();

  const rolUrl = url.get('rol');
  const rol: '' | AccountRole = esRol(rolUrl) ? rolUrl : '';
  const estado = url.get('estado') as '' | AccountStatus;
  const q = url.get('q');
  const nivel = url.get('nivel') as '' | AdminRole;
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');

  const [nuevoHogar, setNuevoHogar] = useState(false);
  const [nuevoAdmin, setNuevoAdmin] = useState(false);

  const pedir = (r: '' | AccountRole, pagina: number, limite: number) =>
    adminUserRepo.list({
      rol: r || undefined,
      estado: estado || undefined,
      q,
      nivel: nivel || undefined,
      idEmpresa,
      desde,
      hasta,
      orden: (orden || undefined) as 'nombre' | undefined,
      direccion: (direccion || undefined) as 'asc' | undefined,
      pagina,
      limite,
    });

  const filtrosClave = [estado, q, nivel, idEmpresa, desde, hasta].join('|');
  const lista = useListaServidor(() => pedir(rol, url.pagina, TAMANO_PAGINA_ADMIN), [rol, filtrosClave, orden, direccion, url.pagina].join('|'), true);

  const { contadores } = useContadoresEstado({
    estados: ['', ...ROLES],
    clave: `admin-usuarios|${filtrosClave}`,
    consultar: async (r) => (await pedir(r as '' | AccountRole, 1, 1)).total,
  });
  const opcionesRol: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todos', contador: contadores[''] ?? null },
    ...ROLES.map((r) => ({ valor: r, etiqueta: ROL_CHIP[r], contador: contadores[r] ?? null })),
  ];

  // Los cuatro números de arriba y el subtítulo cuentan todas las cuentas, sin los filtros de la pantalla.
  const totales = useConsulta(async () => {
    const [todas, ...porRol] = await Promise.all([undefined, ...ROLES].map((r) => adminUserRepo.list({ rol: r, pagina: 1, limite: 1 })));
    return { todas: todas.total, porRol: porRol.map((p) => p.total) };
  });

  const acciones = useAccionesCuenta(() => void lista.recargar());

  // El panel lateral de antes (`?id=rol.id`) pasó a la página del perfil.
  if (url.abierto) {
    const [r, id] = url.abierto.split('.');
    if (esRol(r) && id) return <Navigate to={`/admin/usuarios/${r}/${id}`} replace />;
  }

  const hayFiltros = Boolean(rol || estado || q || nivel || idEmpresa || desde || hasta || orden);
  const limpiar = () => url.set({ rol: undefined, estado: undefined, q: undefined, nivel: undefined, idEmpresa: undefined, desde: undefined, hasta: undefined, orden: undefined, direccion: undefined });

  const puedeSuspender = puede('manage_accounts');
  const puedeEliminar = puede('manage_accounts');
  const puedeSobreAdmins = puede('manage_admins');

  const columnas: ColumnaTabla<UserAccount>[] = [
    {
      clave: 'cuenta',
      titulo: 'Cuenta',
      sinEtiqueta: true,
      celda: (c) => (
        <div className="person">
          <Avatar nombre={c.name} color={ROL_COLOR[c.role]} />
          <div style={{ minWidth: 0 }}>
            <div className="n">
              <Resaltado texto={c.name} buscado={q} />
            </div>
            <div className="e">
              <Resaltado texto={c.email} buscado={q} />
            </div>
          </div>
        </div>
      ),
    },
    { clave: 'rol', titulo: 'Rol', celda: (c) => <Badge tono={ROL_TONO[c.role]} sinPunto>{ROL_ETIQUETA[c.role]}</Badge> },
    {
      clave: 'nivel',
      titulo: 'Nivel / Empresa',
      celda: (c) =>
        c.adminLevel ? (
          NIVEL_ETIQUETA[c.adminLevel]
        ) : c.companyName ? (
          <Resaltado texto={c.companyName} buscado={q} />
        ) : (
          <span className="faint">—</span>
        ),
    },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (c) => (c.status ? <Badge tono={ESTADO_CUENTA[c.status][1]}>{ESTADO_CUENTA[c.status][0]}</Badge> : <span className="faint">—</span>),
    },
    { clave: 'alta', titulo: 'Alta', celda: (c) => fechaLarga(fechaSD(c.createdAt)) },
    {
      clave: 'acciones',
      titulo: 'Acciones',
      num: true,
      celda: (c) => {
        const esAdmin = c.role === 'administrador';
        const suspendida = c.status === 'suspendida';
        const esSuper = esAdmin && c.adminLevel === 'superadmin';
        return (
          <div className="rowacts">
            <Link className="btn sm" to={`/admin/usuarios/${c.role}/${c.id}`}>
              <Eye className="i14" />
              Ver
            </Link>
            {puedeSuspender && (
              <button
                type="button"
                className="btn sm"
                disabled={esAdmin}
                title={esAdmin ? 'Las cuentas de administrador no se suspenden: cambia su nivel o elimínala.' : undefined}
                onClick={() => acciones.pedirSuspension(c)}
              >
                {suspendida ? <Play className="i14" /> : <Pause className="i14" />}
                {suspendida ? 'Reactivar' : 'Suspender'}
              </button>
            )}
            {puedeEliminar && (!esAdmin || puedeSobreAdmins) && (
              <button
                type="button"
                className="btn sm dg"
                disabled={esSuper}
                title={esSuper ? 'El superadministrador no se puede eliminar.' : undefined}
                onClick={() => acciones.pedirEliminar(c)}
              >
                <Trash2 className="i14" />
                Eliminar
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const totalGeneral = totales.dato?.todas;
  const subtitulo = totalGeneral === undefined ? undefined : `${totalGeneral} cuentas de hogares, responsables, personal y administradores`;
  const items = lista.data?.items ?? [];

  return (
    <>
      <PageHead titulo="Usuarios" subtitulo={subtitulo}>
        {puede('manage_households') && (
          <button type="button" className="btn" onClick={() => setNuevoHogar(true)}>
            <HousePlus className="i14" />
            Nuevo hogar
          </button>
        )}
        {puede('manage_admins') && (
          <button type="button" className="btn pri" onClick={() => setNuevoAdmin(true)}>
            <UserPlus className="i14" />
            Nuevo administrador
          </button>
        )}
      </PageHead>

      {totales.dato && (
        <Conteos
          items={[
            { valor: totales.dato.porRol[0], etiqueta: 'Hogares', tono: 'tang' },
            { valor: totales.dato.porRol[1], etiqueta: 'Responsables', tono: 'wine' },
            { valor: totales.dato.porRol[2], etiqueta: 'Personal', tono: 'bad' },
            { valor: totales.dato.porRol[3], etiqueta: 'Administradores', tono: 'neu' },
          ]}
        />
      )}

      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Buscar" ancho2>
              <Buscador valor={q} onBuscar={(texto) => url.set({ q: texto })} etiqueta="Buscar cuentas" placeholder="Nombre, correo o empresa…" ocupado={lista.loading && Boolean(q)} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Estado">
              <SelectFiltro valor={estado} etiquetaAria="Estado" opciones={ESTADOS} onCambiar={(v) => url.set({ estado: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Nivel">
              <SelectFiltro valor={nivel} etiquetaAria="Nivel" opciones={NIVELES} onCambiar={(v) => url.set({ nivel: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Alta desde">
              <FechaFiltro valor={desde} etiquetaAria="Alta desde" onCambiar={(v) => url.set({ desde: v })} />
            </CampoFiltro>
            <CampoFiltro etiqueta="Orden">
              <SelectFiltro valor={orden} etiquetaAria="Orden" opciones={ORDEN} onCambiar={(v) => url.set({ orden: v, direccion: v ? 'asc' : undefined })} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado opciones={opcionesRol} valor={rol} onCambiar={(v) => url.set({ rol: v })} />
            {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
            <span className="sp" />
            <BotonLimpiar onClick={limpiar} />
          </>
        }
      />

      <section className="card">
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={8} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar las cuentas.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState title="No hay cuentas con estos filtros" description={hayFiltros ? 'Cambia el rol o el estado, o borra la búsqueda.' : 'Cuando se registre una cuenta, aparecerá aquí.'} />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(c) => `${c.role}-${c.id}`} />
            <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="cuentas" onCambiar={url.setPagina} />
          </>
        )}
      </section>

      {nuevoHogar && (
        <PanelNuevoHogar
          alCerrar={() => setNuevoHogar(false)}
          alCrear={(cuenta, correoEnviado) => {
            setNuevoHogar(false);
            if (correoEnviado) showToast(`Creamos la cuenta de ${cuenta.name}. Le llegó el correo para crear su contraseña.`, 'success');
            else showToast(`Creamos la cuenta de ${cuenta.name}. ${AVISO_CORREO_NO_ENVIADO}.`, 'warning');
            navigate(`/admin/usuarios/hogar/${cuenta.id}`);
          }}
        />
      )}
      {nuevoAdmin && (
        <PanelNuevoAdmin
          alCerrar={() => setNuevoAdmin(false)}
          alCrear={(cuenta) => {
            setNuevoAdmin(false);
            showToast(`Creamos a ${cuenta.name} con nivel ${cuenta.adminLevel ? NIVEL_ETIQUETA[cuenta.adminLevel] : ''}.`, 'success');
            void lista.recargar();
          }}
        />
      )}
      {acciones.dialogos}
    </>
  );
};

export default AdminUsersPage;
