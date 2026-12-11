import React, { useEffect, useState } from 'react';
import { adminBookingRepo, adminTicketRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AdminBookingRow, SupportTicketDetail, TicketKind, TicketPriority } from '../types';
import { PanelDetalle } from '../components/Detalle';
import { estiloCampo } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { BuscarDestinatario, type Encontrado } from './BuscarDestinatario';
import { PRIORIDADES, textoSla, tiposDeTicket, useHorasSla } from './comun';
import { TICKET_PRIORITY_LABELS } from '@/utils/metrics';
import { formatDateTime } from '@/utils/format';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

type ANombreDe = 'hogar' | 'empresa';

/**
 * "Nuevo ticket" a nombre de un hogar o de una empresa (Y7, BACKEND-3 G7). Se escoge la persona con una búsqueda del
 * servidor: el hogar, o el responsable de la empresa. La reserva es opcional y sale de las reservas de ese hogar o de esa
 * empresa. La prioridad la escoge el administrador y de ella sale el SLA. "Abrir ticket" confirma con lo que va a pasar
 * y el motivo.
 */
export const NuevoTicket: React.FC<{ onCreado: (ticket: SupportTicketDetail) => void }> = ({ onCreado }) => {
  const puede = usePuede();
  const [abierto, setAbierto] = useState(false);
  const [aNombreDe, setANombreDe] = useState<ANombreDe>('hogar');
  const [persona, setPersona] = useState<Encontrado | null>(null);
  const [reservas, setReservas] = useState<AdminBookingRow[] | null>(null);
  const [idReserva, setIdReserva] = useState('');
  const [tipo, setTipo] = useState<TicketKind | ''>('');
  const [prioridad, setPrioridad] = useState<TicketPriority | ''>('');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const horas = useHorasSla();

  const verReservas = puede('view_bookings');

  useEffect(() => {
    setReservas(null);
    setIdReserva('');
    if (!persona || !verReservas) return;
    let vigente = true;
    const filtro = aNombreDe === 'hogar' ? { idUsuario: persona.id } : { idEmpresa: persona.idEmpresa ?? undefined };
    adminBookingRepo
      .list({ ...filtro, orden: 'fechaHora', direccion: 'desc', limite: 20 })
      .then((res) => vigente && setReservas(res.items))
      .catch(() => vigente && setReservas([]));
    return () => {
      vigente = false;
    };
  }, [persona, aNombreDe, verReservas]);

  if (!puede('support_operations')) return null;

  const reiniciar = () => {
    setANombreDe('hogar');
    setPersona(null);
    setTipo('');
    setPrioridad('');
    setAsunto('');
    setMensaje('');
  };

  const cambiarANombreDe = (valor: ANombreDe) => {
    setANombreDe(valor);
    setPersona(null);
    if (valor === 'hogar' && tipo === 'solicitud_categoria') setTipo('');
  };

  const validar = (): string | null => {
    if (!persona) return aNombreDe === 'hogar' ? 'Escoge el hogar.' : 'Escoge el responsable de la empresa.';
    if (aNombreDe === 'empresa' && !persona.idEmpresa) return 'Ese responsable no tiene empresa.';
    if (!tipo) return 'Escoge el tipo de ticket.';
    if (!prioridad) return 'Escoge la prioridad.';
    if (asunto.trim().length < 3) return 'El asunto debe tener al menos 3 caracteres.';
    if (asunto.trim().length > 150) return 'El asunto no puede pasar de 150 caracteres.';
    if (!mensaje.trim()) return 'Escribe el mensaje del ticket.';
    if (mensaje.trim().length > 4000) return 'El mensaje no puede pasar de 4000 caracteres.';
    return null;
  };

  const quien = persona ? `${persona.nombre}${aNombreDe === 'empresa' && persona.detalle ? ` (${persona.detalle})` : ''}` : '';
  const consecuencias = [
    persona
      ? `Se abre a nombre de ${quien}, como si lo hubiera abierto ${aNombreDe === 'hogar' ? 'el hogar' : 'la empresa'}.`
      : 'Se abre a nombre de la persona que escojas.',
    'Soporte recibe el aviso de ticket abierto.',
    prioridad ? textoSla(horas, prioridad, 'desde ahora') : 'El SLA sale de la prioridad que escojas.',
    'El asunto queda al principio del primer mensaje.',
  ];

  return (
    <>
      <button
        type="button"
        className="tbtn pri"
        onClick={() => {
          reiniciar();
          setAbierto(true);
        }}
      >
        + Nuevo ticket
      </button>
      <PanelDetalle abierto={abierto} onCerrar={() => setAbierto(false)} titulo="Nuevo ticket" descripcion="Ticket a nombre de un hogar o de una empresa">
        <form aria-label="Datos del nuevo ticket" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', gap: 14 }}>
            <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>A nombre de</legend>
            {(['hogar', 'empresa'] as ANombreDe[]).map((v) => (
              <label key={v} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                <input type="radio" name="ticket-a-nombre-de" checked={aNombreDe === v} onChange={() => cambiarANombreDe(v)} />
                {v === 'hogar' ? 'Un hogar' : 'Una empresa'}
              </label>
            ))}
          </fieldset>

          <BuscarDestinatario key={aNombreDe} tipo={aNombreDe === 'hogar' ? 'hogar' : 'responsable'} valor={persona} onEscoger={setPersona} />

          {persona && verReservas && (
            <label style={etiqueta}>
              Reserva (opcional)
              <select value={idReserva} onChange={(e) => setIdReserva(e.target.value)} style={estiloCampo} disabled={reservas === null}>
                <option value="">{reservas === null ? 'Cargando reservas…' : 'Sin reserva'}</option>
                {reservas?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} · {r.category} · {formatDateTime(r.dateTime)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={etiqueta}>
              Tipo
              <select value={tipo} onChange={(e) => setTipo(e.target.value as TicketKind | '')} style={estiloCampo}>
                <option value="">Escoge el tipo…</option>
                {tiposDeTicket(aNombreDe).map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <label style={etiqueta}>
              Prioridad
              <select value={prioridad} onChange={(e) => setPrioridad(e.target.value as TicketPriority | '')} style={estiloCampo}>
                <option value="">Escoge la prioridad…</option>
                {PRIORIDADES.map((p) => (
                  <option key={p} value={p}>
                    {TICKET_PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label style={etiqueta}>
            Asunto
            <input value={asunto} maxLength={150} onChange={(e) => setAsunto(e.target.value)} style={estiloCampo} />
          </label>
          <label style={etiqueta}>
            Mensaje
            <textarea rows={4} value={mensaje} maxLength={4000} onChange={(e) => setMensaje(e.target.value)} style={{ ...estiloCampo, resize: 'vertical' }} />
          </label>

          <div style={{ display: 'flex', gap: 8 }}>
            <AccionAdministrativa
              capacidad="support_operations"
              etiqueta="Abrir ticket"
              titulo={persona ? `Abrir el ticket a nombre de ${persona.nombre}` : 'Abrir el ticket'}
              consecuencias={consecuencias}
              validar={validar}
              ejecutar={(motivo) =>
                adminTicketRepo.create(
                  {
                    onBehalf: aNombreDe === 'hogar' ? { kind: 'hogar', householdId: persona!.id } : { kind: 'responsable', managerId: persona!.id },
                    bookingId: idReserva || undefined,
                    type: tipo as TicketKind,
                    priority: prioridad as TicketPriority,
                    subject: asunto,
                    message: mensaje,
                  },
                  motivo
                )
              }
              exito={(t) => `Ticket ${(t as SupportTicketDetail).code} abierto.`}
              onHecho={(t) => {
                setAbierto(false);
                onCreado(t as SupportTicketDetail);
              }}
            />
            <button type="button" className="tbtn" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      </PanelDetalle>
    </>
  );
};
