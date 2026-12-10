import React, { useState } from 'react';
import { companyTicketRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { useUIStore } from '@/store/uiStore';
import { Drawer } from '@/components/ui/Drawer';

const campo: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 10,
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: 12.5,
};
const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 };

/**
 * "Solicitar una categoría": la empresa pide a Poppins un servicio que el catálogo no tiene. Abre un
 * ticket de tipo `solicitud_categoria` (`POST /empresa/tickets`), que atienden soporte y operaciones;
 * la respuesta llega por Soporte.
 */
export const SolicitarCategoria: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { addToast } = useUIStore();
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

  const enviar = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!nombre.trim()) return setError('Escribe el nombre del servicio que quieres ofrecer.');
    if (!detalle.trim()) return setError('Cuéntanos qué incluye el servicio.');
    setEnviando(true);
    setError(null);
    try {
      const ticket = await companyTicketRepository.create({
        tipo: 'solicitud_categoria',
        descripcion: `Categoría solicitada: ${nombre.trim()}\n\n${detalle.trim()}`,
      });
      addToast({
        title: 'Solicitud enviada',
        description: `Abrimos el ticket ${ticket.code}. Te responderemos por Soporte.`,
        type: 'success',
      });
      cerrar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo enviar la solicitud.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={cerrar}
      title="Solicitar una categoría"
      description="Si ofreces un servicio que no está en el catálogo, pídelo aquí. El equipo de Poppins lo revisa y te responde por Soporte."
      footer={
        <>
          <button className="tbtn" onClick={cerrar}>
            Cancelar
          </button>
          <button className="tbtn pri" onClick={() => void enviar()} disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </>
      }
    >
      <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && (
          <div role="alert" style={{ padding: '10px 12px', background: '#fbe7e7', color: 'var(--red)', borderRadius: 10, fontSize: 12 }}>
            {error}
          </div>
        )}
        <div>
          <label htmlFor="sol-nombre" style={etiqueta}>
            Nombre del servicio
          </label>
          <input id="sol-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} style={campo} />
        </div>
        <div>
          <label htmlFor="sol-detalle" style={etiqueta}>
            Qué incluye y por qué lo necesitas
          </label>
          <textarea id="sol-detalle" rows={5} value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={3500} style={campo} />
        </div>
      </form>
    </Drawer>
  );
};
