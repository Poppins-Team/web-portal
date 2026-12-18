import React, { useState } from 'react';
import { CirclePlus, Info } from 'lucide-react';
import { companyTicketRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';

/** Nombre y detalle caben, con el prefijo de la descripción, en los 4000 caracteres que acepta `POST /empresa/tickets`. */
const NOMBRE_MAX = 120;
const DETALLE_MAX = 3500;

/**
 * M05-P01 · «Solicitar una categoría»: la empresa pide a Poppins un servicio que el catálogo no tiene. Abre un
 * ticket de tipo `solicitud_categoria` (`POST /empresa/tickets`), que atienden soporte y operaciones; la respuesta llega
 * por Tickets.
 */
export const SolicitarCategoria: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [nombre, setNombre] = useState('');
  const [detalle, setDetalle] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cerrar = () => {
    setNombre('');
    setDetalle('');
    setError(null);
    onClose();
  };

  const enviar = async (): Promise<boolean> => {
    if (!nombre.trim()) {
      setError('Escribe el nombre del servicio que quieres ofrecer.');
      return false;
    }
    if (!detalle.trim()) {
      setError('Cuéntanos qué incluye el servicio.');
      return false;
    }
    setEnviando(true);
    setError(null);
    try {
      await companyTicketRepository.create({
        tipo: 'solicitud_categoria',
        descripcion: `Categoría solicitada: ${nombre.trim()}\n\n${detalle.trim()}`,
      });
      showToast('Enviamos la solicitud. La verás en Tickets.', 'success');
      setNombre('');
      setDetalle('');
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo enviar la solicitud.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Drawer
      isOpen
      onClose={cerrar}
      title="Solicitar una categoría"
      description="Poppins revisa la solicitud y te responde por un ticket"
      icon={<CirclePlus />}
      confirmLabel="Enviar solicitud"
      onConfirm={enviar}
      isLoading={enviando}
    >
      <div className="field">
        <label htmlFor="sol-nombre">Nombre del servicio</label>
        <input
          id="sol-nombre"
          className={cn('inp', error && !nombre.trim() && 'err')}
          name="n"
          type="text"
          required
          maxLength={NOMBRE_MAX}
          placeholder="Ej.: Limpieza post-remodelación"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="sol-detalle">Qué incluye y por qué lo necesitas</label>
        <textarea
          id="sol-detalle"
          className={cn('inp', error && !detalle.trim() && 'err')}
          name="d"
          required
          maxLength={DETALLE_MAX}
          placeholder="Qué áreas cubre, cuánto dura, qué equipo usa tu personal…"
          value={detalle}
          onChange={(e) => setDetalle(e.target.value)}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Se abre un ticket del tipo “Solicitud de categoría”.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
