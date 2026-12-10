import React, { useCallback, useEffect, useState } from 'react';
import { staffRepository } from '@/repositories';
import type { CompanyManager } from '@/types';
import { useAuthStore, useSoloLectura } from '@/store/authStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { VERSION_POLITICA } from '@/config/politica';
import { formatDateDO } from '@/utils/format';
import { showToast } from '@/utils/toast';
import { ACCOUNT_TEXTS, validatePasswordRules } from '@/features/account/passwordUtils';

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
const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

/**
 * X5 (DEC-10) · Usuarios del portal: los responsables de la empresa (`GET /empresa/responsables`) y la
 * invitación de uno nuevo (`POST /empresa/responsables`). La cuenta invitada se activa al entrar por
 * primera vez con la contraseña inicial.
 */
export const UsuariosPortalView: React.FC = () => {
  const soloLectura = useSoloLectura();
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
      setLista(await staffRepository.listManagers());
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const invitar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorInvitacion(null);
    if (!nombres.trim() || !apellidos.trim()) return setErrorInvitacion('Escribe nombres y apellidos.');
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(correo.trim())) return setErrorInvitacion('Escribe un correo válido.');
    const reglas = validatePasswordRules(contrasena, contrasena);
    if (!reglas.hasMinLength || !reglas.hasLettersAndNumbers) return setErrorInvitacion(ACCOUNT_TEXTS.weakPassword);
    if (!acepto) return setErrorInvitacion('Confirma que la persona aceptó la política de privacidad.');
    setEnviando(true);
    try {
      const nuevo = await staffRepository.inviteManager({
        firstName: nombres,
        lastName: apellidos,
        email: correo,
        password: contrasena,
        policyVersion: versionVigente,
      });
      showToast(`Invitamos a ${nuevo.firstName} ${nuevo.lastName}. Entra al portal con su correo y la contraseña inicial.`, 'success');
      setNombres('');
      setApellidos('');
      setCorreo('');
      setContrasena('');
      setAcepto(false);
      await cargar();
    } catch (err) {
      setErrorInvitacion(getErrorMessage(err, 'No se pudo invitar a la persona.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 860 }}>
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!soloLectura && (
        <section className="proto-card" aria-label="Invitar responsable">
          <div className="cardhead" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
            <h2 className="t" style={{ margin: 0 }}>
              Invitar a otra persona
            </h2>
            <div className="proto-muted">Tendrá el mismo acceso que tú al portal de la empresa.</div>
          </div>
          <form onSubmit={invitar} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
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
            <label style={etiqueta}>
              Contraseña inicial
              <input style={campo} type="password" autoComplete="new-password" maxLength={72} value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
            </label>
            <div className="proto-muted">Al menos 8 caracteres, con letras y números. Compártela por un medio seguro.</div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5 }}>
              <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
              La persona aceptó la política de privacidad de Poppins (versión {versionVigente}).
            </label>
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
