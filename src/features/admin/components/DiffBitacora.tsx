import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ESTADO_EMPRESA, ESTADO_RESERVA, ESTADO_TICKET, LIQUIDACION, MODERACION, VERIFICACION } from '@/components/ui/estadosInsignia';
import { dineroRD } from '@/utils/formato';
import { ESTADO_PAGO } from '../finanzas/comun';
import { DISPONIBILIDAD, ESTADO_CUENTA, ESTADO_INCIDENCIA } from '../usuarios/comun';

/** Nombre legible de cada campo que el backend guarda en «antes» y «después»; el que falte se muestra tal cual. */
const CAMPOS: Record<string, string> = {
  accion: 'Acción',
  activa: 'Activa',
  activo: 'Activo',
  adicionales: 'Adicionales',
  alias: 'Alias',
  anulado: 'Anulado',
  apellidos: 'Apellidos',
  banco: 'Banco',
  calle: 'Calle',
  capacidad: 'Capacidad',
  categorias: 'Categorías',
  ciudad: 'Ciudad',
  codigo: 'Código',
  comision: 'Comisión',
  correo: 'Correo',
  correoEmpresarial: 'Correo empresarial',
  descripcion: 'Descripción',
  destino: 'Destino',
  direccionFiscal: 'Dirección fiscal',
  documentos: 'Documentos',
  duracionMinutos: 'Duración (minutos)',
  duracionReferencialMinutos: 'Duración de referencia (minutos)',
  estado: 'Estado',
  estadoDisponibilidad: 'Disponibilidad',
  estadoLiquidacion: 'Estado de la liquidación',
  estadoModeracion: 'Estado de moderación',
  fechaHora: 'Fecha y hora',
  fin: 'Fin',
  horaFinReal: 'Hora real de fin',
  horarios: 'Horarios',
  idCategoria: 'ID de la categoría',
  idCupo: 'ID del cupo',
  idDestino: 'ID del destinatario',
  idEmpresa: 'ID de la empresa',
  idPersonal: 'ID del personal',
  idReserva: 'ID de la reserva',
  idResponsable: 'ID del responsable',
  idSector: 'ID del sector',
  idSectores: 'ID de los sectores',
  idTicket: 'ID del ticket',
  idUsuario: 'ID del usuario',
  idZona: 'ID de la zona',
  inicio: 'Inicio',
  instrucciones: 'Instrucciones',
  marca: 'Marca',
  montoCentavos: 'Monto',
  nombre: 'Nombre',
  nombreComercial: 'Nombre comercial',
  nombres: 'Nombres',
  numero: 'Número',
  numeroCuenta: 'Número de cuenta',
  orden: 'Orden',
  precioCentavos: 'Precio',
  precioReferencialCentavos: 'Precio de referencia',
  predeterminado: 'Predeterminado',
  principal: 'Principal',
  prioridad: 'Prioridad',
  provincia: 'Provincia',
  razonSocial: 'Razón social',
  reembolsoCentavos: 'Reembolso',
  requiereRevision: 'Requiere revisión',
  resolucion: 'Resolución',
  rnc: 'RNC',
  rol: 'Rol',
  sector: 'Sector',
  slaVencimiento: 'Vencimiento del SLA',
  telefono: 'Teléfono',
  telefonoContacto: 'Teléfono de contacto',
  tipo: 'Tipo',
  titulo: 'Título',
  totalCentavos: 'Total',
  zona: 'Zona',
};

/** El valor como objeto de campos; `null` si es texto suelto, un número, una lista o JSON roto. */
function campos(valor: string | null): Record<string, unknown> | null {
  if (!valor) return {};
  try {
    const leido: unknown = JSON.parse(valor);
    return leido !== null && typeof leido === 'object' && !Array.isArray(leido) ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Estados que la bitácora guarda con su código, con el mismo nombre que muestran las insignias del panel. */
const ESTADOS = new Map<string, string>([
  ...Object.entries({ ...ESTADO_RESERVA, ...ESTADO_EMPRESA, ...ESTADO_TICKET, ...VERIFICACION, ...LIQUIDACION, ...MODERACION, ...ESTADO_PAGO, ...ESTADO_CUENTA, ...ESTADO_INCIDENCIA }).map(
    ([codigo, [nombre]]): [string, string] => [codigo, nombre]
  ),
  ...DISPONIBILIDAD,
  // El acceso de un responsable se guarda en masculino.
  ['invitado', 'Invitado'],
  ['activo', 'Activo'],
  ['suspendido', 'Suspendido'],
]);

/** El valor de un campo como se lee: dinero en RD$ (la bitácora guarda centavos) y estados con su nombre. */
function texto(clave: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return 'vacío';
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'number' && /centavos$/i.test(clave)) return dineroRD(v / 100);
  if (typeof v === 'string' && clave.startsWith('estado')) return ESTADOS.get(v) ?? v;
  return String(v);
}

/** M14 · «Antes y después»: un renglón por campo cambiado; lo que no trae campos se muestra como «antes → después». */
export const DiffBitacora: React.FC<{ antes: string | null; despues: string | null }> = ({ antes, despues }) => {
  const a = campos(antes);
  const d = campos(despues);
  if (!a || !d) {
    return (
      <>
        {antes || '—'} <ArrowRight className="i14" style={{ display: 'inline', verticalAlign: '-2px' }} /> {despues || '—'}
      </>
    );
  }
  const claves = [...new Set([...Object.keys(a), ...Object.keys(d)])];
  if (claves.length === 0) return <span className="faint">—</span>;
  return (
    <div className="diff">
      {claves.map((clave) => (
        <div key={clave}>
          <b>{CAMPOS[clave] ?? clave}</b>:{' '}
          {clave in a && (
            <>
              <s>{texto(clave, a[clave])}</s> <ArrowRight className="i14" />{' '}
            </>
          )}
          {texto(clave, d[clave])}
        </div>
      ))}
    </div>
  );
};
