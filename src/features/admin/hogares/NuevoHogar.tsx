import React from 'react';
import { adminHogarRepo } from '../services';
import type { UserAccountDetail } from '../types';
import { FormularioEntidad, type CampoFormulario } from '../gestion/FormularioEntidad';
import { VERSION_POLITICA } from '@/config/politica';
import type { Peticion } from '@/lib/api/tipos';

const CAMPOS: CampoFormulario[] = [
  { nombre: 'nombres', etiqueta: 'Nombres' },
  { nombre: 'apellidos', etiqueta: 'Apellidos' },
  { nombre: 'correo', etiqueta: 'Correo', placeholder: 'nombre@correo.com', ayuda: 'Le llega un correo para fijar su contraseña.' },
  { nombre: 'telefono', etiqueta: 'Teléfono (opcional)', placeholder: '809-555-0101' },
];

const ERRORES = {
  account_not_created: { campo: 'correo', mensaje: 'No se pudo crear la cuenta con esos datos. Revisa el correo.' },
};

interface NuevoHogarProps {
  onCreado: (cuenta: UserAccountDetail, correoEnviado: boolean) => void;
  onCancelar: () => void;
}

/**
 * Alta de un hogar desde el backoffice (ORDEN-ALAN-WEB-5 Y3, D-1): sin contraseña; Auth le envía el correo para fijarla.
 * `versionPolitica` viaja fija: es la política vigente que la persona aceptó al pedir el alta.
 */
export const NuevoHogar: React.FC<NuevoHogarProps> = ({ onCreado, onCancelar }) => (
  <FormularioEntidad
    titulo="Nuevo hogar"
    operacion="POST /admin/cuentas/hogar"
    modo="crear"
    campos={CAMPOS}
    valoresIniciales={{ nombres: '', apellidos: '', correo: '', telefono: '' }}
    fijos={{ versionPolitica: VERSION_POLITICA }}
    erroresPorCodigo={ERRORES}
    etiquetaEnviar="Crear hogar"
    enviar={(cuerpo) => adminHogarRepo.create(cuerpo as Peticion<'/admin/cuentas/hogar', 'post'>)}
    onHecho={({ cuenta, correoEnviado }) => onCreado(cuenta, correoEnviado)}
    onCancelar={onCancelar}
  />
);
