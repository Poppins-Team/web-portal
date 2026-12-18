import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Info, MailPlus, Send, UserCog } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { useConsulta } from '@/hooks/useConsulta';
import { VERSION_POLITICA } from '@/config/politica';
import { getErrorMessage } from '@/lib/api';
import { ResponsablesRepository } from '@/repositories/responsablesRepository';
import type { CompanyManager } from '@/types';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { PATRON_CORREO } from '../usuarios/comun';
import { AVISO_CORREO_RESPONSABLE, PATRON_TELEFONO_EMPRESA, TONO_RESPONSABLE, destinoAdmin, type ControlSeccion, type Operacion, type PropsSeccion } from './comun';

interface Edicion {
  first: string;
  last: string;
  phone: string;
}

const base = (r: CompanyManager): Edicion => ({ first: r.firstName, last: r.lastName, phone: r.phone ?? '' });

/**
 * M08-V15 · «Responsables»: nombres y teléfono de cada responsable del portal (se guardan con «Guardar cambios») y la invitación de uno nuevo, que se
 * envía sola con su propio motivo (A21, `gs-invitar`). El correo no se cambia aquí: se cambia en Credenciales de la cuenta.
 */
export const GestionResponsables: React.FC<PropsSeccion> = ({ empresa, recargarEmpresa, registrar, alSucio }) => {
  const responsables = useConsulta(() => new ResponsablesRepository(destinoAdmin(empresa.id)).list(), true);
  const lista = responsables.dato ?? [];
  const [ediciones, setEdiciones] = useState<Record<string, Partial<Edicion>>>({});
  const [errores, setErrores] = useState(false);
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [invitacionMala, setInvitacionMala] = useState(false);
  const [pidiendo, setPidiendo] = useState(false);

  const valor = (r: CompanyManager): Edicion => ({ ...base(r), ...ediciones[r.id] });
  const cambiado = (r: CompanyManager) => {
    const e = valor(r);
    const b = base(r);
    return e.first !== b.first || e.last !== b.last || e.phone !== b.phone;
  };
  const poner = (id: string, cambios: Partial<Edicion>) => setEdiciones((p) => ({ ...p, [id]: { ...p[id], ...cambios } }));

  const sucio = lista.some(cambiado);
  useEffect(() => {
    alSucio(sucio);
  }, [sucio, alSucio]);

  const validar = (): string | null => {
    setErrores(true);
    for (const r of lista.filter(cambiado)) {
      const e = valor(r);
      if (!e.first.trim() || !e.last.trim()) return `Escribe los nombres y apellidos de ${r.firstName} ${r.lastName}.`;
      if (e.phone.trim() && !new RegExp(PATRON_TELEFONO_EMPRESA).test(e.phone.trim())) return `El teléfono de ${r.firstName} no es válido.`;
    }
    return null;
  };

  const operaciones = (motivo: string): Operacion[] => {
    const repo = new ResponsablesRepository(destinoAdmin(empresa.id, motivo));
    return lista.filter(cambiado).map((r) => {
      const e = valor(r);
      const cuerpo = { nombres: e.first.trim(), apellidos: e.last.trim(), telefono: e.phone.trim() || null, motivo };
      return { clave: `responsable:${r.id}:${JSON.stringify(cuerpo)}`, texto: `Guardar a ${r.firstName} ${r.lastName}`, ejecutar: () => repo.update(r.id, cuerpo) };
    });
  };

  const control: ControlSeccion = { validar, operaciones };
  const ref = useRef(control);
  ref.current = control;
  useEffect(() => {
    registrar(() => ref.current);
  }, [registrar]);

  const revisarInvitacion = () => {
    const mal = !nombres.trim() || !apellidos.trim() || !new RegExp(PATRON_CORREO).test(correo.trim());
    setInvitacionMala(mal);
    if (mal) {
      showToast('Escribe nombres, apellidos y un correo válido.', 'error');
      return;
    }
    setPidiendo(true);
  };

  const invitar = async (motivo: string) => {
    setPidiendo(false);
    const nombre = `${nombres.trim()} ${apellidos.trim()}`;
    try {
      const { correoEnviado } = await new ResponsablesRepository(destinoAdmin(empresa.id, motivo)).invite(
        { firstName: nombres.trim(), lastName: apellidos.trim(), email: correo.trim(), policyVersion: VERSION_POLITICA },
        motivo
      );
      showToast(correoEnviado === false ? AVISO_CORREO_RESPONSABLE : `Invitamos a ${nombre}. Le llegó el correo para crear su contraseña.`, correoEnviado === false ? 'warning' : 'success');
      setNombres('');
      setApellidos('');
      setCorreo('');
      responsables.recargar();
      recargarEmpresa();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar la invitación.'), 'error');
    }
  };

  if (responsables.error && !responsables.dato) {
    return (
      <section className="card">
        <ErrorState message={getErrorMessage(responsables.error, 'No se pudieron cargar los responsables.')} onRetry={responsables.recargar} />
      </section>
    );
  }

  return (
    <div className="grid2">
      {responsables.cargando && !responsables.dato && <TarjetaTablaEsqueleto filas={3} />}
      {lista.map((r) => {
        const e = valor(r);
        const mal = errores && cambiado(r);
        const [etiqueta, tono] = TONO_RESPONSABLE[r.status] ?? [r.status, 'neu'];
        return (
          <section className="ecard" key={r.id}>
            <div className="eh">
              <span className="ico">
                <UserCog />
              </span>
              <h3>
                {r.firstName} {r.lastName}
              </h3>
              <span className="r">
                <Badge tono={tono}>{etiqueta}</Badge>
              </span>
            </div>
            <div className="eb">
              <div className="frow">
                <div className="field">
                  <label htmlFor={`gr-nom-${r.id}`}>Nombres</label>
                  <input className={cn('inp', mal && !e.first.trim() && 'err')} id={`gr-nom-${r.id}`} maxLength={100} value={e.first} onChange={(ev) => poner(r.id, { first: ev.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`gr-ape-${r.id}`}>Apellidos</label>
                  <input className={cn('inp', mal && !e.last.trim() && 'err')} id={`gr-ape-${r.id}`} maxLength={100} value={e.last} onChange={(ev) => poner(r.id, { last: ev.target.value })} />
                </div>
              </div>
              <div className="frow">
                <div className="field">
                  <label htmlFor={`gr-tel-${r.id}`}>
                    Teléfono <span className="hint">opcional</span>
                  </label>
                  <input
                    className={cn('inp', mal && e.phone.trim() !== '' && !new RegExp(PATRON_TELEFONO_EMPRESA).test(e.phone.trim()) && 'err')}
                    id={`gr-tel-${r.id}`}
                    inputMode="tel"
                    placeholder="809-555-0101"
                    value={e.phone}
                    onChange={(ev) => poner(r.id, { phone: ev.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`gr-mail-${r.id}`}>
                    Correo <span className="hint">se cambia en Credenciales</span>
                  </label>
                  <input className="inp" id={`gr-mail-${r.id}`} value={r.email} readOnly />
                </div>
              </div>
              <div>
                <Link className="btn sm" to={`/admin/usuarios/responsable/${r.id}`}>
                  <ExternalLink className="i14" />
                  Ver cuenta
                </Link>
              </div>
            </div>
          </section>
        );
      })}
      <section className="ecard" id="gs-inv">
        <div className="eh">
          <span className="ico">
            <MailPlus />
          </span>
          <h3>Invitar responsable</h3>
        </div>
        <div className="eb">
          <div className="frow">
            <div className="field">
              <label htmlFor="gr-inom">
                Nombres <span className="req">*</span>
              </label>
              <input className={cn('inp', invitacionMala && !nombres.trim() && 'err')} id="gr-inom" name="inom" required maxLength={100} value={nombres} onChange={(e) => setNombres(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="gr-iape">
                Apellidos <span className="req">*</span>
              </label>
              <input className={cn('inp', invitacionMala && !apellidos.trim() && 'err')} id="gr-iape" name="iape" required maxLength={100} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="gr-imail">
              Correo <span className="req">*</span>
            </label>
            <input
              className={cn('inp', invitacionMala && !new RegExp(PATRON_CORREO).test(correo.trim()) && 'err')}
              id="gr-imail"
              name="imail"
              type="email"
              required
              maxLength={254}
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
            />
          </div>
          <p className="note" style={{ margin: 0 }}>
            <Info />
            Le llega un correo para crear su contraseña. Esta invitación se envía sola; no hace falta “Guardar cambios”.
          </p>
          <div>
            <button type="button" className="btn pri" onClick={revisarInvitacion}>
              <Send className="i14" />
              Enviar invitación
            </button>
          </div>
        </div>
      </section>
      <PedirMotivo isOpen={pidiendo} accion={`Vas a invitar a ${nombres.trim()} como responsable de ${empresa.name}`} onGuardar={(m) => void invitar(m)} onCancelar={() => setPidiendo(false)} />
    </div>
  );
};
