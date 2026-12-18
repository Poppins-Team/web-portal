import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { esCancelado } from '@/repositories';
import type { CompanyManager } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { formatDateDO } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { ACCOUNT_TEXTS, validatePasswordRules } from '@/features/account/passwordUtils';
import { useEnBackoffice, useRepositoriosEmpresa, useSoloLecturaEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';
import { errorMotivo } from '@/features/admin/gestion/motivo';
import { FormularioEntidad, type CampoFormulario } from '@/features/admin/gestion/FormularioEntidad';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import type { Peticion } from '@/lib/api/tipos';

const ESTADO: Record<CompanyManager['status'], { texto: string; clase: string }> = {
  invitado: { texto: 'Invitado', clase: 'b-warn' },
  activo: { texto: 'Activo', clase: 'b-ok' },
  suspendido: { texto: 'Suspendido', clase: 'b-gray' },
};

const campo: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 10,
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: 12.5,
};
const etiqueta: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

const CAMPOS_EDITAR: CampoFormulario[] = [
  { nombre: 'nombres', etiqueta: 'Nombres' },
  { nombre: 'apellidos', etiqueta: 'Apellidos' },
  {
    nombre: 'telefono',
    etiqueta: 'Teléfono (opcional)',
    placeholder: '809-555-0101',
    ayuda: 'Déjalo vacío para borrarlo.',
  },
];

/**
 * Usuarios del portal dentro del backoffice (`GestionEmpresa`, M08 lo rediseñará). En el portal, `UsuariosPortalView` (M06-V02)
 * usa las páginas nuevas; esta pantalla de X5 (DEC-10) y Y4 se conserva tal cual para el administrador: los responsables de la empresa (`GET /empresa/responsables`) y la
 * invitación de uno nuevo (`POST /empresa/responsables`). La cuenta invitada se activa al entrar por
 * primera vez con la contraseña inicial.
 *
 * Y4: la misma pantalla sirve al backoffice (`/admin/empresas/{id}/responsables`). Allí se invita sin contraseña (Auth
 * le envía el correo para fijarla; si `correoEnviado` es `false`, se avisa), con motivo, y se editan nombres, apellidos
 * y teléfono con `PATCH /admin/responsables/{id}`. Suspender, reactivar y borrar siguen en Usuarios.
 */
export const UsuariosEmbebido: React.FC = () => {
  const { responsables } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const soloLectura = useSoloLecturaEmpresa();
  const [motivo, setMotivo] = useState('');
  const [errorDelMotivo, setErrorDelMotivo] = useState<string | null>(null);
  const [sinCorreo, setSinCorreo] = useState(false);
  const [editando, setEditando] = useState<CompanyManager | null>(null);
  const versionVigente = useAuthStore((s) => s.user?.versionPoliticaVigente) ?? VERSION_POLITICA;
  const [lista, setLista] = useState<CompanyManager[] | null>(null);
  const [error, setError] = useState<unknown>(null);

  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorInvitacion, setErrorInvitacion] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setLista(await responsables.list());
    } catch (err) {
      setError(err);
    }
  }, [responsables]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const invitar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorInvitacion(null);
    if (!nombres.trim() || !apellidos.trim()) return setErrorInvitacion('Escribe nombres y apellidos.');
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(correo.trim())) return setErrorInvitacion('Escribe un correo válido.');
    if (!enBackoffice) {
      const reglas = validatePasswordRules(contrasena, contrasena);
      if (!reglas.hasMinLength || !reglas.hasLettersAndNumbers) return setErrorInvitacion(ACCOUNT_TEXTS.weakPassword);
    }
    if (!acepto) return setErrorInvitacion('Confirma que la persona aceptó la política de privacidad.');
    const problema = enBackoffice ? errorMotivo(motivo) : null;
    setErrorDelMotivo(problema);
    if (problema) return;
    setEnviando(true);
    setSinCorreo(false);
    try {
      const { responsable: nuevo, correoEnviado } = await responsables.invite(
        {
          firstName: nombres,
          lastName: apellidos,
          email: correo,
          password: enBackoffice ? undefined : contrasena,
          policyVersion: versionVigente,
        },
        enBackoffice ? motivo.trim() : undefined
      );
      showToast(
        enBackoffice
          ? `Invitamos a ${nuevo.firstName} ${nuevo.lastName}.`
          : `Invitamos a ${nuevo.firstName} ${nuevo.lastName}. Entra al portal con su correo y la contraseña inicial.`,
        'success'
      );
      setSinCorreo(correoEnviado === false);
      setNombres('');
      setApellidos('');
      setCorreo('');
      setContrasena('');
      setAcepto(false);
      setMotivo('');
      await cargar();
    } catch (err) {
      if (esCancelado(err)) return;
      setErrorInvitacion(getErrorMessage(err, 'No se pudo invitar a la persona.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      className="proto-pane"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        maxWidth: 860,
      }}
    >
      <div className="proto-card">
        <div className="cardhead">
          <div className="t">Usuarios del portal {lista ? `(${lista.length})` : ''}</div>
        </div>
        {error ? (
          <ErrorState message={getErrorMessage(error, 'No se pudieron cargar los usuarios del portal.')} onRetry={cargar} />
        ) : !lista ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <table className="proto-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Estado</th>
                <th>Invitado</th>
                <th>Activo desde</th>
                {enBackoffice && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.id} data-testid="responsable">
                  <td>
                    {r.firstName} {r.lastName}
                  </td>
                  <td>{r.email}</td>
                  <td>
                    <span className={`proto-badge ${ESTADO[r.status].clase}`}>{ESTADO[r.status].texto}</span>
                  </td>
                  <td>{formatDateDO(r.invitedAt)}</td>
                  <td>{r.activatedAt ? formatDateDO(r.activatedAt) : '—'}</td>
                  {enBackoffice && (
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {!soloLectura && (
                        <button type="button" className="tbtn" onClick={() => setEditando(r)} aria-label={`Editar: ${r.firstName} ${r.lastName}`}>
                          Editar
                        </button>
                      )}
                      <Link className="tbtn" to={`/admin/usuarios?id=responsable.${r.id}`}>
                        Cuenta
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <section className="proto-card" aria-label="Editar responsable">
          <FormularioEntidad
            key={editando.id}
            titulo={`Editar a ${editando.firstName} ${editando.lastName}`}
            operacion="PATCH /admin/responsables/{id}"
            modo="editar"
            campos={CAMPOS_EDITAR}
            valoresIniciales={{
              nombres: editando.firstName,
              apellidos: editando.lastName,
              telefono: editando.phone ?? '',
            }}
            enviar={(cuerpo) => responsables.update(editando.id, cuerpo as Peticion<'/admin/responsables/{id}', 'patch'>)}
            onHecho={() => {
              showToast('Guardamos los datos del responsable.', 'success');
              setEditando(null);
              void cargar();
            }}
            onCancelar={() => setEditando(null)}
          />
        </section>
      )}

      {sinCorreo && (
        <p
          role="alert"
          style={{
            margin: 0,
            padding: '8px 10px',
            borderRadius: 8,
            background: '#fff4e5',
            color: '#8a4b00',
            fontSize: 12.5,
          }}
        >
          {AVISO_CORREO_NO_ENVIADO}
        </p>
      )}

      {!soloLectura && (
        <section className="proto-card" aria-label="Invitar responsable">
          <div
            className="cardhead"
            style={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 2,
            }}
          >
            <h2 className="t" style={{ margin: 0 }}>
              Invitar a otra persona
            </h2>
            <div className="proto-muted">
              {enBackoffice
                ? 'Tendrá el mismo acceso que los demás responsables. Le llega un correo para fijar su contraseña.'
                : 'Tendrá el mismo acceso que tú al portal de la empresa.'}
            </div>
          </div>
          <form onSubmit={invitar} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
              }}
            >
              <label style={etiqueta}>
                Nombres
                <input style={campo} value={nombres} maxLength={100} onChange={(e) => setNombres(e.target.value)} />
              </label>
              <label style={etiqueta}>
                Apellidos
                <input style={campo} value={apellidos} maxLength={100} onChange={(e) => setApellidos(e.target.value)} />
              </label>
            </div>
            <label style={etiqueta}>
              Correo
              <input style={campo} type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
            </label>
            {!enBackoffice && (
              <>
                <label style={etiqueta}>
                  Contraseña inicial
                  <input
                    style={campo}
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                  />
                </label>
                <div className="proto-muted">Al menos 8 caracteres, con letras y números. Compártela por un medio seguro.</div>
              </>
            )}
            <label
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                fontSize: 12.5,
              }}
            >
              <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
              La persona aceptó la política de privacidad de Poppins (versión {versionVigente}).
            </label>
            {enBackoffice && <CampoMotivo id="invitar-motivo" valor={motivo} onCambiar={setMotivo} error={errorDelMotivo} />}
            {errorInvitacion && (
              <div role="alert" style={{ color: '#a8071a', fontSize: 12.5 }}>
                {errorInvitacion}
              </div>
            )}
            <button type="submit" className="tbtn pri" style={{ alignSelf: 'flex-start' }} disabled={enviando}>
              {enviando ? 'Invitando…' : 'Invitar'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
