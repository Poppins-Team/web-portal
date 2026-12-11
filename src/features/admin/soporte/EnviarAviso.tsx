import React, { useState } from 'react';
import { adminNoticeRepo } from '../services';
import { usePuede } from '../capacidades';
import type { NoticeTarget } from '../types';
import { estiloCampo } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { BuscarDestinatario, type Encontrado, type TipoBusqueda } from './BuscarDestinatario';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

type Destino = NoticeTarget['kind'];
type Rol = 'hogar' | 'responsable' | 'personal';

const DESTINOS: { valor: Destino; etiqueta: string }[] = [
  { valor: 'usuario', etiqueta: 'Un hogar' },
  { valor: 'responsable', etiqueta: 'Un responsable' },
  { valor: 'personal', etiqueta: 'Una trabajadora' },
  { valor: 'empresa', etiqueta: 'Una empresa' },
  { valor: 'rol', etiqueta: 'Un rol' },
];

const BUSQUEDA: Record<Exclude<Destino, 'rol'>, TipoBusqueda> = {
  usuario: 'hogar',
  responsable: 'responsable',
  personal: 'personal',
  empresa: 'empresa',
};

const ROLES: { valor: Rol; etiqueta: string }[] = [
  { valor: 'hogar', etiqueta: 'Todos los hogares' },
  { valor: 'responsable', etiqueta: 'Todos los responsables de empresa' },
  { valor: 'personal', etiqueta: 'Todo el personal' },
];

const TITULO_MIN = 3;
const TITULO_MAX = 80;
const MENSAJE_MIN = 3;
const MENSAJE_MAX = 500;

/**
 * "Enviar aviso" (Y7, BACKEND-3 G7, `send_notifications`): a un hogar, un responsable o una trabajadora, a los
 * responsables activos de una empresa o a todas las cuentas activas de un rol. La vista previa muestra cómo llega a la
 * bandeja y a la app. El aviso también llega al teléfono, así que nunca sale sin confirmar ni sin motivo.
 */
export const EnviarAviso: React.FC = () => {
  const puede = usePuede();
  const [titulo, setTitulo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [destino, setDestino] = useState<Destino>('usuario');
  const [persona, setPersona] = useState<Encontrado | null>(null);
  const [rol, setRol] = useState<Rol | ''>('');
  const [enviado, setEnviado] = useState<string | null>(null);

  if (!puede('send_notifications')) {
    return (
      <p className="proto-muted" style={{ fontSize: 12.5 }}>
        Tu nivel de acceso no permite enviar avisos.
      </p>
    );
  }

  const quien =
    destino === 'rol'
      ? rol
        ? ROLES.find((r) => r.valor === rol)!.etiqueta.toLowerCase() + ' con la cuenta activa'
        : null
      : persona
        ? destino === 'empresa'
          ? `los responsables activos de ${persona.nombre}`
          : persona.nombre
        : null;

  const validar = (): string | null => {
    const t = titulo.trim().length;
    const m = mensaje.trim().length;
    if (t < TITULO_MIN || t > TITULO_MAX) return `El título debe tener de ${TITULO_MIN} a ${TITULO_MAX} caracteres.`;
    if (m < MENSAJE_MIN || m > MENSAJE_MAX) return `El mensaje debe tener de ${MENSAJE_MIN} a ${MENSAJE_MAX} caracteres.`;
    if (destino === 'rol' ? !rol : !persona) return 'Escoge a quién le llega el aviso.';
    return null;
  };

  const consecuencias = [
    quien ? `Le llega a ${quien}.` : 'Le llega a quien escojas.',
    'Sale en su bandeja de avisos y, si tiene la app, como notificación en el teléfono.',
    'No se puede retirar después de enviarlo, y nadie lo puede silenciar.',
    ...(destino === 'rol' ? ['Es un aviso masivo: le llega a cada cuenta activa de ese rol.'] : []),
  ];

  const objetivo = (): NoticeTarget => (destino === 'rol' ? { kind: 'rol', role: rol as Rol } : { kind: destino, id: persona!.id });

  const cambiarDestino = (d: Destino) => {
    setDestino(d);
    setPersona(null);
    setRol('');
  };

  return (
    <div className="proto-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 720 }}>
      <div className="cardhead" style={{ marginBottom: 0 }}>
        <div className="t">Enviar aviso</div>
      </div>
      {enviado && (
        <div role="status" style={{ fontSize: 12.5, background: '#eef8f1', borderRadius: 10, padding: '8px 10px' }}>
          {enviado}
        </div>
      )}
      <form aria-label="Datos del aviso" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={etiqueta}>
          Título
          <input value={titulo} maxLength={TITULO_MAX} onChange={(e) => setTitulo(e.target.value)} style={estiloCampo} />
        </label>
        <label style={etiqueta}>
          Mensaje
          <textarea rows={3} value={mensaje} maxLength={MENSAJE_MAX} onChange={(e) => setMensaje(e.target.value)} style={{ ...estiloCampo, resize: 'vertical' }} />
          <span className="proto-muted" style={{ fontSize: 11, fontWeight: 400 }}>
            {mensaje.trim().length} de {MENSAJE_MAX}
          </span>
        </label>

        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>A quién</legend>
          {DESTINOS.map((d) => (
            <label key={d.valor} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
              <input type="radio" name="aviso-destino" checked={destino === d.valor} onChange={() => cambiarDestino(d.valor)} />
              {d.etiqueta}
            </label>
          ))}
        </fieldset>

        {destino === 'rol' ? (
          <label style={etiqueta}>
            Rol
            <select value={rol} onChange={(e) => setRol(e.target.value as Rol | '')} style={estiloCampo}>
              <option value="">Escoge el rol…</option>
              {ROLES.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.etiqueta}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <BuscarDestinatario key={destino} tipo={BUSQUEDA[destino]} valor={persona} onEscoger={setPersona} />
        )}

        <section aria-label="Vista previa" style={{ padding: '10px 12px', borderRadius: 10, background: '#faf4f0', border: '1px solid var(--line)', fontSize: 12.5 }}>
          <b>Vista previa</b>
          <div style={{ marginTop: 6 }}>
            <span className="proto-muted">Para: </span>
            <span data-testid="aviso-para">{quien ?? 'escoge a quién le llega'}</span>
          </div>
          <div style={{ marginTop: 8 }}>
            <div className="proto-muted" style={{ fontSize: 11 }}>
              En la bandeja de avisos
            </div>
            <div data-testid="aviso-bandeja" style={{ padding: '6px 8px', background: '#fff', borderRadius: 8, border: '1px solid var(--line)' }}>
              {titulo.trim() || 'Título'}: {mensaje.trim() || 'mensaje'}
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            <div className="proto-muted" style={{ fontSize: 11 }}>
              En el teléfono
            </div>
            <div data-testid="aviso-push" style={{ padding: '6px 8px', background: '#fff', borderRadius: 8, border: '1px solid var(--line)' }}>
              <b>{titulo.trim() || 'Título'}</b>
              <div>{mensaje.trim() || 'Mensaje'}</div>
            </div>
          </div>
        </section>

        <div>
          <AccionAdministrativa
            capacidad="send_notifications"
            etiqueta="Enviar aviso"
            titulo={quien ? `Enviar el aviso a ${quien}` : 'Enviar el aviso'}
            consecuencias={consecuencias}
            validar={validar}
            ejecutar={(motivo) => adminNoticeRepo.send({ title: titulo, message: mensaje, target: objetivo() }, motivo)}
            exito="Aviso en cola: se entrega en unos momentos."
            onHecho={() => {
              setEnviado(`Aviso "${titulo.trim()}" en cola para ${quien}.`);
              setTitulo('');
              setMensaje('');
              setPersona(null);
              setRol('');
            }}
          />
        </div>
      </form>
    </div>
  );
};
