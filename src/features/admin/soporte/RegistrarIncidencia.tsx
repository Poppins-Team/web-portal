import React, { useEffect, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { mensajeError } from '../components/Lista';
import { adminBookingRepo, adminIncidentRepo } from '../services';
import type { AdminBookingRow, IncidentType } from '../types';
import { TIPO_INCIDENCIA } from './comun';

/**
 * M13-P05 · «Registrar incidencia» a nombre del personal asignado (`POST /admin/incidencias`, con motivo). Con sus mismas
 * reglas: solo reservas en camino o en ejecución.
 */
export const RegistrarIncidencia: React.FC<{ onCerrar: () => void; onRegistrada: () => void }> = ({ onCerrar, onRegistrada }) => {
  const [reservas, setReservas] = useState<AdminBookingRow[] | null>(null);
  const [idReserva, setIdReserva] = useState('');
  const [tipo, setTipo] = useState<IncidentType>('otro');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vigente = true;
    Promise.all((['en_camino', 'en_ejecucion'] as const).map((estado) => adminBookingRepo.list({ estado, limite: 50 })))
      .then((paginas) => vigente && setReservas(paginas.flatMap((p) => p.items)))
      .catch((err) => {
        if (!vigente) return;
        setReservas([]);
        setError(mensajeError(err, 'No se pudieron cargar las reservas.'));
      });
    return () => {
      vigente = false;
    };
  }, []);

  const registrar = async (motivo: string): Promise<boolean> => {
    if (descripcion.trim().length < 3) {
      setError('La descripción debe tener al menos 3 caracteres.');
      return false;
    }
    setError(null);
    setEnviando(true);
    try {
      await adminIncidentRepo.create(idReserva, tipo, descripcion, motivo);
      showToast('Registramos la incidencia.', 'success');
      onRegistrada();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo registrar la incidencia.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onCerrar}
      title="Registrar incidencia"
      description="A nombre del personal asignado, con sus mismas reglas"
      icon={<TriangleAlert />}
      confirmLabel="Registrar"
      motivo
      isLoading={enviando}
      onConfirm={registrar}
    >
      <div className="field">
        <label htmlFor="ri-reserva">Reserva</label>
        <select id="ri-reserva" className="inp" required value={idReserva} onChange={(e) => setIdReserva(e.target.value)} disabled={reservas === null}>
          <option value="">{reservas === null ? 'Cargando reservas…' : 'Escoge la reserva…'}</option>
          {(reservas ?? []).map((r) => (
            <option key={r.id} value={r.id}>
              {r.code} · {r.companyName} · {r.category}
            </option>
          ))}
        </select>
        <div className="help">Solo reservas en camino o en ejecución.</div>
      </div>
      <div className="field">
        <label htmlFor="ri-tipo">Tipo</label>
        <select id="ri-tipo" className="inp" required value={tipo} onChange={(e) => setTipo(e.target.value as IncidentType)}>
          {(Object.keys(TIPO_INCIDENCIA) as IncidentType[]).map((t) => (
            <option key={t} value={t}>
              {TIPO_INCIDENCIA[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="ri-descripcion">Descripción</label>
        <textarea id="ri-descripcion" className="inp" required maxLength={1000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
