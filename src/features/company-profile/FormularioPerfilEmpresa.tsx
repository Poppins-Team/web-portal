import React, { useState } from 'react';
import type { CompanyProfile } from '@/types';
import type { CambiosPerfil } from '@/repositories';
import { FormularioEntidad, type CampoFormulario, type PropsControl } from '@/features/admin/gestion/FormularioEntidad';
import { estiloCampo } from '@/features/admin/components/Lista';
import { useEnBackoffice, useRepositoriosEmpresa } from './repositoriosEmpresa';

/** El contrato del backoffice no dice qué dato chocó: el 409 `duplicate_company` se muestra junto a los dos. */
const ERRORES = {
  duplicate_company: { campo: ['rnc', 'correoEmpresarial'], mensaje: 'Ya hay otra empresa con ese RNC o correo empresarial.' },
};

interface ValorCuenta {
  /** Lo que se ve: la cuenta enmascarada, «Sin cuenta registrada» o que el backoffice no la conoce. */
  actual: string;
}

/**
 * Cuenta bancaria: la API solo devuelve la enmascarada. Solo se envía `numeroCuenta` cuando la persona escribe una
 * nueva; sin escribir nada no viaja el campo (ni `null`), porque borraría la cuenta (PW-54).
 */
const CampoCuenta: React.FC<PropsControl & ValorCuenta & { soloLectura: boolean }> = ({ id, valor, onCambiar, invalido, describedBy, actual, soloLectura }) => {
  const [cambiando, setCambiando] = useState(false);
  if (cambiando) {
    return (
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder="Escribe la cuenta nueva"
          value={typeof valor === 'string' ? valor : ''}
          aria-invalid={invalido || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onCambiar(e.target.value)}
          style={{ ...estiloCampo, borderColor: invalido ? '#c0392b' : undefined }}
        />
        <button
          type="button"
          className="tbtn"
          onClick={() => {
            setCambiando(false);
            onCambiar(undefined);
          }}
        >
          Cancelar
        </button>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <span id={id} style={{ fontFamily: 'monospace', fontSize: 14 }}>
        {actual}
      </span>
      {!soloLectura && (
        <button type="button" className="tbtn" onClick={() => setCambiando(true)}>
          Cambiar cuenta
        </button>
      )}
    </div>
  );
};

/** Sin cuenta nueva escrita, el campo no viaja. */
const cuentaACuerpo = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

interface FormularioPerfilEmpresaProps {
  perfil: CompanyProfile;
  soloLectura: boolean;
  onGuardado: (perfil: CompanyProfile) => void;
}

/**
 * Formulario único del perfil de la empresa (Y4): el mismo en el portal y en el backoffice, sobre `FormularioEntidad`.
 * Solo envía lo que cambió. En el portal los datos legales son de solo lectura (el contrato no los deja cambiar); en el
 * backoffice se editan todos, también razón social, RNC, correo empresarial, dirección fiscal y cuenta bancaria, con
 * motivo.
 */
export const FormularioPerfilEmpresa: React.FC<FormularioPerfilEmpresaProps> = ({ perfil, soloLectura, onGuardado }) => {
  const { empresa } = useRepositoriosEmpresa();
  const enBackoffice = useEnBackoffice();
  const legalesFijos = !enBackoffice;
  const legales = enBackoffice ? 'Datos legales' : 'Datos legales (no editables)';
  // La ficha del backoffice no trae el banco: sin escribir uno, el campo no viaja.
  const bancoDesconocido = perfil.sinDatosBancarios === true;

  const campos: CampoFormulario[] = [
    { nombre: 'razonSocial', etiqueta: 'Razón social', seccion: legales, soloLectura: legalesFijos },
    { nombre: 'rnc', etiqueta: 'RNC', seccion: legales, soloLectura: legalesFijos, ayuda: enBackoffice ? '9 u 11 dígitos, sin guiones.' : undefined },
    { nombre: 'correoEmpresarial', etiqueta: 'Correo empresarial', seccion: legales, soloLectura: legalesFijos },
    { nombre: 'direccionFiscal', etiqueta: 'Dirección fiscal', seccion: legales, soloLectura: legalesFijos },
    { nombre: 'comision', etiqueta: 'Comisión de Poppins', seccion: legales, soloLectura: true },
    { nombre: 'nombreComercial', etiqueta: 'Nombre comercial', seccion: 'Datos comerciales' },
    { nombre: 'telefonoContacto', etiqueta: 'Teléfono de contacto', seccion: 'Datos comerciales' },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', seccion: 'Datos comerciales' },
    {
      nombre: 'banco',
      etiqueta: 'Banco',
      seccion: 'Cuenta para liquidaciones',
      ...(bancoDesconocido
        ? { aCuerpo: cuentaACuerpo, placeholder: 'La ficha no lo muestra; escribe uno para cambiarlo' }
        : {}),
    },
    {
      nombre: 'numeroCuenta',
      etiqueta: 'Número de cuenta',
      seccion: 'Cuenta para liquidaciones',
      aCuerpo: cuentaACuerpo,
      control: (props) => (
        <CampoCuenta
          {...props}
          soloLectura={soloLectura}
          actual={bancoDesconocido ? 'No se ve desde el backoffice' : perfil.maskedAccountNumber ?? 'Sin cuenta registrada'}
        />
      ),
    },
  ];

  return (
    <FormularioEntidad<CompanyProfile>
      titulo="Perfil de la empresa"
      operacion={enBackoffice ? 'PATCH /admin/empresas/{id}' : 'PATCH /empresa/perfil'}
      modo="editar"
      conMotivo={enBackoffice}
      soloLectura={soloLectura}
      campos={campos}
      valoresIniciales={{
        razonSocial: perfil.legalName,
        rnc: perfil.rnc,
        correoEmpresarial: perfil.email,
        direccionFiscal: perfil.address,
        comision: perfil.commissionRate === null ? 'Tasa general de la plataforma' : `${perfil.commissionRate}%`,
        nombreComercial: perfil.commercialName,
        telefonoContacto: perfil.phone,
        descripcion: perfil.description ?? '',
        banco: bancoDesconocido ? undefined : perfil.bank ?? '',
        numeroCuenta: undefined,
      }}
      erroresPorCodigo={enBackoffice ? ERRORES : {}}
      enviar={(cuerpo) => empresa.guardarPerfil(cuerpo as CambiosPerfil)}
      onHecho={onGuardado}
    />
  );
};
