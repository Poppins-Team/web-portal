import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Info, UserPlus } from 'lucide-react';
import type { CompanyZone, Staff, StaffAvailability, StaffVerificationStatus } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { useRefresco } from '@/hooks/useRefresco';
import { normalizar } from '@/utils/formato';
import { fechaDeReserva } from '@/features/reservas/formato';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaPersonal } from '@/features/company-profile/repositoriosEmpresa';
import { PageHead } from '@/components/ui/PageHead';
import { Conteos } from '@/components/ui/Mosaicos';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { SelectFiltro } from '@/components/ui/TarjetaFiltros';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { Resaltado } from '@/components/ui/Persona';
import { DISPONIBILIDAD, VERIFICACION, zonaTexto } from './comun';
import { PersonaConFoto } from './PiezasPersonal';
import { PersonalEmbebido } from './PersonalEmbebido';

const ESTADOS: Array<[StaffVerificationStatus | '', string]> = [
  ['', 'Todos'],
  ['aprobada', 'Aprobadas'],
  ['pendiente', 'Pendientes'],
  ['rechazada', 'Rechazadas'],
];

const OPCIONES_DISPONIBILIDAD: Array<[string, string]> = [
  ['', 'Cualquier disponibilidad'],
  ...(Object.entries(DISPONIBILIDAD) as Array<[StaffAvailability, string]>),
];

const esEstado = (v: string | null): v is StaffVerificationStatus => ESTADOS.some(([valor]) => valor !== '' && valor === v);
const esDisponibilidad = (v: string | null): v is StaffAvailability => v !== null && v in DISPONIBILIDAD;

/**
 * M06-V01 · Personal de la empresa. `GET /empresa/personal` trae toda la lista (no se pagina), así que la búsqueda
 * («Nombre, correo o zona…», con espera de 300 ms), el estado de verificación y la disponibilidad se filtran en el
 * navegador y viven en la URL (`q`, `estado`, `disp`). Cada fila lleva a `/empresa/personal/:id`.
 *
 * Dentro del backoffice (`GestionEmpresa`) se sigue usando la pantalla de paneles de Y5 (`PersonalEmbebido`).
 */
export const StaffListView: React.FC = () => (useEnBackoffice() ? <PersonalEmbebido /> : <ListaPersonal />);

const ListaPersonal: React.FC = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { personal, empresa } = useRepositoriosEmpresa();
  const soloLectura = useSoloLecturaPersonal();

  const [lista, setLista] = useState<Staff[] | null>(null);
  const [zonas, setZonas] = useState<CompanyZone[]>([]);
  const [error, setError] = useState<string | null>(null);

  const q = params.get('q') ?? '';
  const estado = esEstado(params.get('estado')) ? (params.get('estado') as StaffVerificationStatus) : '';
  const disp = esDisponibilidad(params.get('disp')) ? (params.get('disp') as StaffAvailability) : '';

  const fijar = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(params);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    setParams(siguiente, { replace: true });
  };

  const cargar = useCallback(
    async (silencioso = false) => {
      try {
        setError(null);
        setLista(await personal.list());
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No fue posible cargar el personal.'));
      }
      // La provincia solo adorna el nombre de la zona: si no llega, la lista sigue con el nombre solo.
      try {
        setZonas(await empresa.listZones());
      } catch {
        setZonas([]);
      }
    },
    [personal, empresa]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  const zonaDe = useCallback(
    (p: Staff): string => {
      const z = zonas.find((x) => x.id === p.zoneId);
      return z ? zonaTexto(z) : p.zone;
    },
    [zonas]
  );

  const visibles = useMemo(() => {
    const buscado = normalizar(q);
    return (lista ?? []).filter(
      (p) =>
        (!estado || p.status === estado) &&
        (!disp || p.availability === disp) &&
        (!buscado || normalizar(`${p.firstName} ${p.lastName} ${p.email} ${zonaDe(p)}`).includes(buscado))
    );
  }, [lista, q, estado, disp, zonaDe]);

  if (error && !lista) {
    return (
      <>
        <PageHead titulo="Personal" />
        <section className="card">
          <ErrorState message={error} onRetry={() => void cargar()} />
        </section>
      </>
    );
  }
  if (!lista) return <EsqueletoPagina tipo="tabla" />;

  const opcionesEstado: OpcionEstado[] = ESTADOS.map(([valor, etiqueta]) => ({
    valor,
    etiqueta,
    contador: valor === '' ? lista.length : lista.filter((p) => p.status === valor).length,
  }));

  const columnas: ColumnaTabla<Staff>[] = [
    {
      clave: 'persona',
      titulo: 'Trabajadora / Especialista',
      sinEtiqueta: true,
      celda: (p) => <PersonaConFoto nombre={p.name} correo={p.email} fotoUrl={p.photoUrl} resaltar={q} />,
    },
    {
      clave: 'zona',
      titulo: 'Zona',
      celda: (p) => <Resaltado texto={zonaDe(p)} buscado={q} />,
    },
    {
      clave: 'verificacion',
      titulo: 'Verificación',
      celda: (p) => <Badge tono={VERIFICACION[p.status][1]}>{VERIFICACION[p.status][0]}</Badge>,
    },
    {
      clave: 'disponibilidad',
      titulo: 'Disponibilidad',
      celda: (p) => (
        <>
          {DISPONIBILIDAD[p.availability]}
          {p.accountStatus === 'suspendida' && (
            <>
              {' '}
              <Badge tono="bad" sinPunto>
                Suspendida
              </Badge>
            </>
          )}
        </>
      ),
    },
    {
      clave: 'alta',
      titulo: 'Alta',
      celda: (p) => fechaDeReserva(p.createdAt),
    },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (p) => (
        <Link className="btn sm" to={`/empresa/personal/${p.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Ver ficha
        </Link>
      ),
    },
  ];

  const disponibles = lista.filter((p) => p.availability === 'disponible' && p.assignable).length;
  const hayFiltros = Boolean(q || estado || disp);

  return (
    <>
      <PageHead titulo="Personal" subtitulo={`${lista.length} ${lista.length === 1 ? 'persona registrada' : 'personas registradas'}`}>
        {!soloLectura && (
          <Link className="btn pri" to="/empresa/personal/nuevo">
            <UserPlus className="i14" />
            Agregar personal
          </Link>
        )}
      </PageHead>

      <Conteos
        items={[
          {
            valor: lista.length,
            etiqueta: 'Personal registrado',
            tono: 'wine',
          },
          {
            valor: lista.filter((p) => p.status === 'aprobada').length,
            etiqueta: 'Aprobadas',
            tono: 'ok',
          },
          {
            valor: lista.filter((p) => p.status === 'pendiente').length,
            etiqueta: 'En revisión',
            tono: 'warn',
          },
          {
            valor: disponibles,
            etiqueta: 'Disponibles para asignar',
            tono: 'info',
          },
        ]}
      />

      <div className="toolbar">
        <Buscador valor={q} onBuscar={(texto) => fijar({ q: texto })} etiqueta="Buscar personal" placeholder="Nombre, correo o zona…" />
        <FiltrosEstado opciones={opcionesEstado} valor={estado} onCambiar={(v) => fijar({ estado: v })} />
        <span className="sp" />
        <SelectFiltro valor={disp} etiquetaAria="Disponibilidad" opciones={OPCIONES_DISPONIBILIDAD} onCambiar={(v) => fijar({ disp: v })} />
      </div>

      <section className="card">
        {visibles.length === 0 ? (
          lista.length === 0 && !hayFiltros ? (
            <EmptyState title="Aún no hay personal registrado" description="Agrega a la primera persona para poder asignarle reservas." />
          ) : (
            <EmptyState title="No encontramos a nadie" description="Revisa el nombre o cambia el filtro." />
          )
        ) : (
          <Tabla columnas={columnas} filas={visibles} idFila={(p) => p.id} alAbrir={(p) => navigate(`/empresa/personal/${p.id}`)} />
        )}
      </section>

      <p className="note" style={{ marginTop: 12 }}>
        <Info />
        Solo el personal con verificación Aprobada aparece como sugerido para las reservas.
      </p>
    </>
  );
};

export default StaffListView;
