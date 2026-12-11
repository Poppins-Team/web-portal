import React, { useState } from 'react';
import { adminCompanyRepo } from '../services';
import { FormularioEntidad, type CampoFormulario, type PropsControl } from '../gestion/FormularioEntidad';
import { SelectorSector } from '@/features/sectores/SelectorSector';
import { VERSION_POLITICA } from '@/config/politica';
import type { Sector } from '@/types';
import type { Peticion } from '@/lib/api/tipos';

/** Varios sectores: se escogen de a uno con `SelectorSector` y se pueden quitar. */
const SelectorSectores: React.FC<PropsControl> = ({ id, valor, onCambiar, invalido, describedBy }) => {
  const escogidos = (valor as Sector[] | undefined) ?? [];
  // El selector se vacía después de cada elección para buscar el siguiente.
  const [vuelta, setVuelta] = useState(0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {escogidos.length > 0 && (
        <ul aria-label="Sectores escogidos" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {escogidos.map((s) => (
            <li key={s.id} className="proto-badge b-info" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              {s.name} · {s.province}
              <button
                type="button"
                aria-label={`Quitar ${s.name}`}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                onClick={() => onCambiar(escogidos.filter((e) => e.id !== s.id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <SelectorSector
        key={vuelta}
        id={id}
        valor={null}
        ocupados={escogidos.map((s) => s.id)}
        invalido={invalido}
        describedBy={describedBy}
        onCambiar={(s) => {
          if (!s) return;
          onCambiar([...escogidos, s]);
          setVuelta((n) => n + 1);
        }}
      />
    </div>
  );
};

const CAMPOS: CampoFormulario[] = [
  { nombre: 'razonSocial', etiqueta: 'Razón social', seccion: 'Empresa' },
  { nombre: 'nombreComercial', etiqueta: 'Nombre comercial', seccion: 'Empresa' },
  { nombre: 'rnc', etiqueta: 'RNC', placeholder: '9 u 11 dígitos, sin guiones', seccion: 'Empresa' },
  { nombre: 'correoEmpresarial', etiqueta: 'Correo empresarial', placeholder: 'contacto@empresa.do', seccion: 'Empresa' },
  { nombre: 'telefonoContacto', etiqueta: 'Teléfono', placeholder: '809-555-0100', seccion: 'Empresa' },
  { nombre: 'direccionFiscal', etiqueta: 'Dirección fiscal', seccion: 'Empresa' },
  { nombre: 'descripcion', etiqueta: 'Descripción (opcional)', tipo: 'textarea', seccion: 'Empresa' },
  {
    nombre: 'idSectores',
    etiqueta: 'Sectores que cubre',
    seccion: 'Empresa',
    control: (props) => <SelectorSectores {...props} />,
    aCuerpo: (v) => ((v as Sector[] | undefined) ?? []).map((s) => s.id),
    ayuda: 'Escoge uno o más sectores de la lista del catálogo.',
  },
  { nombre: 'responsable.nombres', etiqueta: 'Nombres', seccion: 'Responsable principal' },
  { nombre: 'responsable.apellidos', etiqueta: 'Apellidos', seccion: 'Responsable principal' },
  {
    nombre: 'responsable.correo',
    etiqueta: 'Correo',
    placeholder: 'nombre@correo.com',
    seccion: 'Responsable principal',
    ayuda: 'Le llega un correo para fijar su contraseña.',
  },
  { nombre: 'responsable.telefono', etiqueta: 'Teléfono (opcional)', placeholder: '809-555-0101', seccion: 'Responsable principal' },
];

/** El 409 `duplicate_company` no dice cuál chocó: se muestra junto al RNC y al correo empresarial. */
const ERRORES = {
  duplicate_company: { campo: ['rnc', 'correoEmpresarial'], mensaje: 'Ya hay una empresa registrada con ese RNC o correo empresarial.' },
  account_not_created: { campo: 'responsable.correo', mensaje: 'No se pudo crear la cuenta del responsable. Revisa el correo: puede estar en uso.' },
};

interface NuevaEmpresaProps {
  onCreada: (empresa: { idEmpresa: string; nombre: string }, correoEnviado: boolean) => void;
  onCancelar: () => void;
}

/**
 * Alta asistida de una empresa desde el backoffice (ORDEN-ALAN-WEB-5 Y4, BACKEND-3 G4): datos de la empresa, sectores
 * (`idSectores`) y el responsable principal, sin contraseña. `responsable.versionPolitica` viaja fija: es la política
 * vigente que la persona aceptó al pedir el alta. La empresa nace pendiente; los documentos se suben después.
 */
export const NuevaEmpresa: React.FC<NuevaEmpresaProps> = ({ onCreada, onCancelar }) => (
  <FormularioEntidad
    titulo="Nueva empresa"
    operacion="POST /admin/empresas"
    modo="crear"
    campos={CAMPOS}
    valoresIniciales={{ idSectores: [] }}
    fijos={{ 'responsable.versionPolitica': VERSION_POLITICA }}
    erroresPorCodigo={ERRORES}
    etiquetaEnviar="Crear empresa"
    enviar={(cuerpo) => adminCompanyRepo.create(cuerpo as Peticion<'/admin/empresas', 'post'>)}
    onHecho={({ idEmpresa, nombre, correoEnviado }) => onCreada({ idEmpresa, nombre }, correoEnviado)}
    onCancelar={onCancelar}
  />
);
