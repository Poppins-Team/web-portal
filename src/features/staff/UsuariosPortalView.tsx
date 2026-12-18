import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, UserPlus } from 'lucide-react';
import type { CompanyManager } from '@/types';
import { esCancelado } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { useAuthStore } from '@/store/authStore';
import { useRefresco } from '@/hooks/useRefresco';
import { normalizar } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { fechaDeReserva } from '@/features/reservas/formato';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { PageHead } from '@/components/ui/PageHead';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, FormError } from '@/components/ui/ErrorState';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { Avatar, Resaltado } from '@/components/ui/Persona';
import type { TonoInsignia } from '@/components/ui/estadosInsignia';
import { PATRON_CLAVE, PATRON_CORREO } from './comun';
import { UsuariosEmbebido } from './UsuariosEmbebido';

const ESTADO: Record<CompanyManager['status'], readonly [string, TonoInsignia]> = {
  activo: ['Activo', 'ok'],
  invitado: ['Invitado', 'info'],
  suspendido: ['Suspendido', 'bad'],
};

const ESTADOS: Array<[CompanyManager['status'] | '', string]> = [
  ['', 'Todos'],
  ['activo', 'Activos'],
  ['invitado', 'Invitados'],
  ['suspendido', 'Suspendidos'],
];

const esEstado = (v: string | null): v is CompanyManager['status'] => v !== null && v in ESTADO;

/**
 * M06-V02 · Usuarios del portal: los responsables que entran al portal a nombre de la empresa
 * (`GET /empresa/responsables`) y el panel «Invitar responsable» (`POST /empresa/responsables`, M06-P01). La cuenta
 * invitada se activa la primera vez que entra con la contraseña inicial. Búsqueda y estado viven en la URL (`q`, `estado`).
 *
 * Dentro del backoffice (`GestionEmpresa`) se sigue usando la pantalla de Y4 (`UsuariosEmbebido`): allí se invita sin
 * contraseña y con motivo, y se pueden editar los datos.
 */
export const UsuariosPortalView: React.FC = () => (useEnBackoffice() ? <UsuariosEmbebido /> : <ListaUsuarios />);

const ListaUsuarios: React.FC = () => {
  const { responsables } = useRepositoriosEmpresa();
  const soloLectura = useSoloLecturaEmpresa();
  const nombreEmpresa = useAuthStore((s) => s.user?.empresa?.nombreComercial);
  const [params, setParams] = useSearchParams();
  const [lista, setLista] = useState<CompanyManager[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invitando, setInvitando] = useState(false);

  const q = params.get('q') ?? '';
  const estado = esEstado(params.get('estado')) ? (params.get('estado') as CompanyManager['status']) : '';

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
        setLista(await responsables.list());
      } catch (err) {
        if (!silencioso) setError(getErrorMessage(err, 'No se pudieron cargar los usuarios del portal.'));
      }
    },
    [responsables]
  );
  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar(true));

  const visibles = useMemo(() => {
    const buscado = normalizar(q);
    return (lista ?? []).filter(
      (r) => (!estado || r.status === estado) && (!buscado || normalizar(`${r.firstName} ${r.lastName} ${r.email}`).includes(buscado))
    );
  }, [lista, q, estado]);

  if (error && !lista) {
    return (
      <>
        <PageHead titulo="Usuarios del portal" />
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
    contador: valor === '' ? lista.length : lista.filter((r) => r.status === valor).length,
  }));

  const columnas: ColumnaTabla<CompanyManager>[] = [
    {
      clave: 'nombre',
      titulo: 'Nombre',
      sinEtiqueta: true,
      celda: (r) => (
        <div className="person">
          <Avatar nombre={`${r.firstName} ${r.lastName}`} color="#720026" />
          <div style={{ minWidth: 0 }}>
            <div className="n">
              <Resaltado texto={`${r.firstName} ${r.lastName}`} buscado={q} />
            </div>
            <div className="e">{r.phone ?? 'Sin teléfono'}</div>
          </div>
        </div>
      ),
    },
    {
      clave: 'correo',
      titulo: 'Correo',
      celda: (r) => <Resaltado texto={r.email} buscado={q} />,
    },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (r) => <Badge tono={ESTADO[r.status][1]}>{ESTADO[r.status][0]}</Badge>,
    },
    {
      clave: 'invitado',
      titulo: 'Invitado',
      celda: (r) => fechaDeReserva(r.invitedAt),
    },
    {
      clave: 'activo',
      titulo: 'Activo desde',
      celda: (r) => (r.activatedAt ? fechaDeReserva(r.activatedAt) : <span className="faint">Pendiente</span>),
    },
  ];

  return (
    <>
      <PageHead
        titulo="Usuarios del portal"
        subtitulo={
          nombreEmpresa
            ? `Responsables que entran a este portal en nombre de ${nombreEmpresa}`
            : 'Responsables que entran a este portal en nombre de la empresa'
        }
      >
        {!soloLectura && (
          <button type="button" className="btn pri" data-act="invite" onClick={() => setInvitando(true)}>
            <UserPlus className="i14" />
            Invitar responsable
          </button>
        )}
      </PageHead>

      <div className="toolbar">
        <Buscador valor={q} onBuscar={(texto) => fijar({ q: texto })} etiqueta="Buscar responsables" placeholder="Nombre o correo…" />
        <FiltrosEstado opciones={opcionesEstado} valor={estado} onCambiar={(v) => fijar({ estado: v })} />
      </div>

      <section className="card">
        {visibles.length === 0 ? (
          <EmptyState title="Sin resultados" description="Borra la búsqueda." />
        ) : (
          <Tabla columnas={columnas} filas={visibles} idFila={(r) => r.id} />
        )}
      </section>

      {invitando && (
        <PanelInvitar
          alCerrar={() => setInvitando(false)}
          alInvitar={(nuevo) => {
            showToast(`Invitamos a ${nuevo.firstName} ${nuevo.lastName}.`, 'success');
            void cargar(true);
          }}
        />
      )}
    </>
  );
};

/** M06-P01 · Invitar responsable. Queda invitado y se activa la primera vez que entra. */
const PanelInvitar: React.FC<{
  alCerrar: () => void;
  alInvitar: (nuevo: CompanyManager) => void;
}> = ({ alCerrar, alInvitar }) => {
  const { responsables } = useRepositoriosEmpresa();
  const versionVigente = useAuthStore((s) => s.user?.versionPoliticaVigente) ?? VERSION_POLITICA;
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invitar = async (): Promise<boolean> => {
    setError(null);
    // Diferencia con el HTML (aprobada): sin la casilla marcada no se envía nada ni se manda versionPolitica.
    if (!acepto) return false;
    setEnviando(true);
    try {
      const { responsable } = await responsables.invite({
        firstName: nombres.trim(),
        lastName: apellidos.trim(),
        email: correo.trim(),
        password: contrasena,
        policyVersion: versionVigente,
      });
      alInvitar(responsable);
      return true;
    } catch (err) {
      if (!esCancelado(err)) setError(getErrorMessage(err, 'No se pudo invitar a la persona.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Invitar responsable"
      description="Le llega un correo para entrar a este portal"
      icon={<UserPlus />}
      confirmLabel="Enviar invitación"
      isLoading={enviando}
      onConfirm={invitar}
    >
      <div className="frow">
        <div className="field">
          <label htmlFor="inv-nombres">Nombres</label>
          <input
            className="inp"
            id="inv-nombres"
            name="nombres"
            required
            maxLength={100}
            value={nombres}
            onChange={(e) => setNombres(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="inv-apellidos">Apellidos</label>
          <input
            className="inp"
            id="inv-apellidos"
            name="apellidos"
            required
            maxLength={100}
            value={apellidos}
            onChange={(e) => setApellidos(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="inv-correo">Correo</label>
        <input
          className="inp"
          id="inv-correo"
          name="correo"
          type="email"
          required
          data-pattern={PATRON_CORREO.source}
          placeholder="nombre@empresa.do"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="inv-clave">Contraseña inicial</label>
        <input
          className="inp"
          id="inv-clave"
          name="contrasena"
          type="password"
          autoComplete="new-password"
          required
          maxLength={72}
          data-pattern={PATRON_CLAVE.source}
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
        />
        <span className="help">Al menos 8 caracteres, con letras y números. Compártela por un medio seguro.</span>
      </div>
      <label className={`ck${acepto ? ' on' : ''}`}>
        <input type="checkbox" name="politica" required checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
        <span>
          <span className="t">Confirmo que el responsable invitado conoce y acepta la política de privacidad vigente</span>
        </span>
      </label>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Queda como invitado y se activa la primera vez que entra.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
