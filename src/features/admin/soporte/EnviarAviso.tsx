import React, { useState } from 'react';
import { Bell, Megaphone, Send } from 'lucide-react';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminNoticeRepo } from '../services';
import type { NoticeTarget } from '../types';
import { BuscarDestinatario, type Encontrado, type TipoBusqueda } from './BuscarDestinatario';

type Destino = NoticeTarget['kind'];
type Rol = 'hogar' | 'responsable' | 'personal';

const DESTINOS: [Destino, string][] = [
  ['usuario', 'Un hogar'],
  ['responsable', 'Un responsable'],
  ['personal', 'Una trabajadora'],
  ['empresa', 'Una empresa'],
  ['rol', 'Un rol'],
];

const BUSQUEDA: Record<Exclude<Destino, 'rol'>, TipoBusqueda> = {
  usuario: 'hogar',
  responsable: 'responsable',
  personal: 'personal',
  empresa: 'empresa',
};

const ROLES: [Rol, string][] = [
  ['hogar', 'Todos los hogares'],
  ['responsable', 'Todos los responsables de empresa'],
  ['personal', 'Todo el personal'],
];

/** Límites del contrato (`POST /admin/notificaciones`). */
const MINIMO = 3;
const TITULO_MAX = 80;
const MENSAJE_MAX = 500;

/**
 * M13-V03 · «Enviar aviso» (`send_notifications`): a un hogar, un responsable o una trabajadora, a los responsables activos de
 * una empresa o a todas las cuentas activas de un rol, con la vista previa del teléfono y de la bandeja. El aviso no se puede
 * retirar, así que antes de enviarlo se pide el motivo y se dice a quién le llega.
 */
export const EnviarAviso: React.FC = () => {
  const [titulo, setTitulo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [destino, setDestino] = useState<Destino>('usuario');
  const [persona, setPersona] = useState<Encontrado | null>(null);
  const [rol, setRol] = useState<Rol>('hogar');
  const [faltan, setFaltan] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const quien =
    destino === 'rol'
      ? `${ROLES.find(([v]) => v === rol)![1].toLowerCase()} con la cuenta activa`
      : persona
        ? destino === 'empresa'
          ? `los responsables activos de ${persona.nombre}`
          : persona.nombre
        : null;
  const completo = quien !== null && titulo.trim().length >= MINIMO && mensaje.trim().length >= MINIMO;

  const pedirEnvio = () => {
    if (!completo) {
      setFaltan(true);
      showToast('Completa el destinatario, el título y el mensaje.', 'error');
      return;
    }
    setConfirmando(true);
  };

  const enviar = async (motivo: string) => {
    setConfirmando(false);
    setEnviando(true);
    try {
      const target: NoticeTarget = destino === 'rol' ? { kind: 'rol', role: rol } : { kind: destino, id: persona!.id };
      await adminNoticeRepo.send({ title: titulo, message: mensaje, target }, motivo);
      showToast('Enviamos el aviso.', 'success');
      setTitulo('');
      setMensaje('');
      setPersona(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar el aviso.'), 'error');
    } finally {
      setEnviando(false);
    }
  };

  const marcado = (vacio: boolean) => cn('inp', faltan && vacio && 'err');

  return (
    <div className="grid2" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }}>
      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Megaphone />
          </span>
          <h3>Datos del aviso</h3>
        </div>
        <form className="eb" aria-label="Datos del aviso" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <label htmlFor="av-destino">A quién</label>
            <select
              id="av-destino"
              className="inp"
              value={destino}
              onChange={(e) => {
                setDestino(e.target.value as Destino);
                setPersona(null);
              }}
            >
              {DESTINOS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="av-quien">
              Destinatario <span className="req">*</span>
            </label>
            {destino === 'rol' ? (
              <select id="av-quien" className="inp" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                {ROLES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            ) : (
              <BuscarDestinatario key={destino} id="av-quien" tipo={BUSQUEDA[destino]} valor={persona} onEscoger={setPersona} />
            )}
            <div className="help">Para «Un rol» no hace falta destinatario: llega a todas las cuentas de ese rol.</div>
          </div>
          <div className="field">
            <label htmlFor="av-titulo">
              Título <span className="req">*</span>
            </label>
            <input id="av-titulo" className={marcado(titulo.trim().length < MINIMO)} maxLength={TITULO_MAX} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="av-mensaje">
              Mensaje <span className="req">*</span>
            </label>
            <textarea
              id="av-mensaje"
              className={marcado(mensaje.trim().length < MINIMO)}
              maxLength={MENSAJE_MAX}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
            />
            <div className="help">
              {mensaje.trim().length} de {MENSAJE_MAX}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn pri" disabled={enviando} onClick={pedirEnvio}>
              <Send className="i14" />
              Enviar aviso
            </button>
          </div>
        </form>
      </section>

      <section className="card" aria-label="Vista previa">
        <div className="ch">
          <div>
            <h3>Vista previa</h3>
            <div className="d">
              Para: <span data-testid="aviso-para">{quien ?? 'escoge a quién le llega'}</span>
            </div>
          </div>
        </div>
        <div className="cb" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div className="phone">
            <div className="ntf" data-testid="aviso-push">
              <b>{titulo.trim() || 'Título'}</b>
              <div>{mensaje.trim() || 'Mensaje'}</div>
            </div>
          </div>
          <div className="item" style={{ alignSelf: 'stretch' }} data-testid="aviso-bandeja">
            <div className="it">
              <Bell className="i14" />
              {titulo.trim() || 'Título'}
              <span className="r">
                <span className="muted">Ahora</span>
                <span className="unread" />
              </span>
            </div>
            <div style={{ fontSize: 12 }}>{mensaje.trim() || 'Mensaje'}</div>
          </div>
        </div>
      </section>

      <PedirMotivo
        isOpen={confirmando}
        bitacora="la bitácora"
        accion={`Vas a enviar el aviso «${titulo.trim()}» a ${quien}`}
        efecto={`No se puede retirar después de enviarlo.${destino === 'rol' ? ' Es un aviso masivo: le llega a cada cuenta activa de ese rol.' : ''}`}
        onGuardar={(motivo) => void enviar(motivo)}
        onCancelar={() => setConfirmando(false)}
      />
    </div>
  );
};
