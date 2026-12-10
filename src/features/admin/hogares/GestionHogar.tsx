import React, { useState } from 'react';
import { adminHogarRepo } from '../services';
import type { UserAccountDetail } from '../types';
import { usePuede } from '../capacidades';
import { FormularioEntidad, type CampoFormulario } from '../gestion/FormularioEntidad';
import { showToast } from '@/utils/toast';
import type { Peticion } from '@/lib/api/tipos';
import { DireccionesHogar } from './DireccionesHogar';
import { TelefonosHogar } from './TelefonosHogar';
import { MetodosPagoHogar } from './MetodosPagoHogar';

const CAMPOS: CampoFormulario[] = [
  { nombre: 'nombres', etiqueta: 'Nombres' },
  { nombre: 'apellidos', etiqueta: 'Apellidos' },
  { nombre: 'telefono', etiqueta: 'Teléfono principal', placeholder: '809-555-0101', ayuda: 'Déjalo vacío para quitarlo.' },
  { nombre: 'correo', etiqueta: 'Correo', ayuda: 'Es también el correo con que entra a la app.' },
];

const ERRORES = {
  email_not_changed: { campo: 'correo', mensaje: 'No se pudo cambiar a ese correo.' },
};

interface GestionHogarProps {
  cuenta: UserAccountDetail;
  /** Después de editar: recargar el detalle y la lista de cuentas. */
  onCambio: () => void;
}

/**
 * Gestión de un hogar en el panel de detalle (ORDEN-ALAN-WEB-5 Y3, BACKEND-3 G3): editar sus datos, y sus direcciones,
 * teléfonos y métodos de pago. Las secciones se ven con `view_accounts`; los botones aparecen con `manage_households`.
 */
export const GestionHogar: React.FC<GestionHogarProps> = ({ cuenta, onCambio }) => {
  const puede = usePuede();
  const [editando, setEditando] = useState(false);
  /** Al editar los datos puede cambiar el teléfono principal: las listas se vuelven a pedir. */
  const [version, setVersion] = useState(0);

  if (!puede('view_accounts')) return null;

  return (
    <>
      {editando ? (
        <FormularioEntidad
          titulo={`Editar ${cuenta.name}`}
          operacion="PATCH /admin/cuentas/hogar/{id}"
          modo="editar"
          campos={CAMPOS}
          valoresIniciales={{ nombres: cuenta.firstNames, apellidos: cuenta.lastNames, telefono: cuenta.phone ?? '', correo: cuenta.email }}
          erroresPorCodigo={ERRORES}
          enviar={(cuerpo) => adminHogarRepo.update(cuenta.id, cuerpo as Peticion<'/admin/cuentas/hogar/{id}', 'patch'>)}
          onHecho={() => {
            setEditando(false);
            showToast('Guardamos los datos del hogar.', 'success');
            setVersion((v) => v + 1);
            onCambio();
          }}
          onCancelar={() => setEditando(false)}
        />
      ) : (
        puede('manage_households') && (
          <button type="button" className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => setEditando(true)}>
            Editar datos del hogar
          </button>
        )
      )}
      <DireccionesHogar idHogar={cuenta.id} version={version} />
      <TelefonosHogar idHogar={cuenta.id} version={version} onCambio={onCambio} />
      <MetodosPagoHogar idHogar={cuenta.id} version={version} />
    </>
  );
};
