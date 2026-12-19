import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ESTADO_EMPRESA, ESTADO_RESERVA, ESTADO_TICKET, LIQUIDACION, MODERACION, VERIFICACION } from '@/components/ui/estadosInsignia';
import { dineroRD, fechaHoraSD, fechaLarga, hora12 } from '@/utils/formato';
import { TICKET_PRIORITY_LABELS, TICKET_TYPE_LABELS } from '@/utils/metrics';
import { DIAS } from '@/features/staff/comun';
import { DOCUMENTO_EMPRESA } from '../empresas/comun';
import { TIPO_METODO_PAGO } from '../hogares/comun';
import { TIPO_INCIDENCIA } from '../soporte/comun';
import { ESTADO_PAGO } from '../finanzas/comun';
import { DISPONIBILIDAD, ESTADO_CUENTA, ESTADO_INCIDENCIA, ROL_ETIQUETA, TIPO_TEL } from '../usuarios/comun';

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

/** Valores con código propio de cada campo; se miran por campo para no tocar texto libre (un nombre «casa»). */
const VALORES: Record<string, Record<string, string>> = {
  tipo: {
    ...Object.fromEntries(TIPO_TEL),
    ...TICKET_TYPE_LABELS,
    ...TIPO_INCIDENCIA,
    ...TIPO_METODO_PAGO,
    cargo: 'Cargo',
    abono: 'Abono',
  },
  prioridad: TICKET_PRIORITY_LABELS,
  rol: ROL_ETIQUETA,
  destino: { usuario: 'Hogar', responsable: 'Responsable', personal: 'Personal', empresa: 'Empresa', rol: 'Rol' },
  accion: { completar: 'Completar', cancelar: 'Cancelar' },
  documentos: { ...DOCUMENTO_EMPRESA, cedula: 'Cédula de identidad', antecedentes_penales: 'Antecedentes penales' },
};

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const HORA = /^([01]\d|2[0-3]):[0-5]\d(:\d{2})?$/;

/** Horarios del personal (`{ dia: 1–7, horaInicio, horaFin }`), un día por línea; `null` si no tienen esa forma. */
function horarios(v: unknown): string | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  const lineas = v.map((h: { dia?: unknown; horaInicio?: unknown; horaFin?: unknown } | null) => {
    const { dia, horaInicio: desde, horaFin: hasta } = h ?? {};
    if (typeof dia !== 'number' || !DIAS[dia - 1] || typeof desde !== 'string' || typeof hasta !== 'string' || !HORA.test(desde) || !HORA.test(hasta)) return null;
    const hora = (t: string) => hora12(t).replace(/^0/, '');
    return `${DIAS[dia - 1].slice(0, 3)} ${hora(desde)} – ${hora(hasta)}`;
  });
  return lineas.includes(null) ? null : lineas.join('\n');
}

/** El valor de un campo como se lee: Sí/No, fechas del portal, dinero en RD$ (se guarda en centavos) y códigos con su nombre. */
function texto(clave: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return 'vacío';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'number' && /centavos$/i.test(clave)) return dineroRD(v / 100);
  if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return v.length ? v.map((x) => texto(clave, x)).join(', ') : 'vacío';
  if (typeof v === 'object') return (clave === 'horarios' && horarios(v)) || JSON.stringify(v);
  if (typeof v !== 'string') return String(v);
  if (INSTANTE.test(v) && !Number.isNaN(Date.parse(v))) return fechaHoraSD(v);
  if (FECHA.test(v)) return fechaLarga(v);
  if (clave.startsWith('estado')) return ESTADOS.get(v) ?? v;
  if (clave === 'marca') return v.charAt(0).toUpperCase() + v.slice(1);
  return VALORES[clave]?.[v] ?? v;
}

/** Un valor suelto, sin campos (los parámetros generales). */
const suelto = (v: string | null): string => (!v ? '—' : v === 'true' ? 'Sí' : v === 'false' ? 'No' : texto('', v));

/** M14 · «Antes y después»: un renglón por campo cambiado; lo que no trae campos se muestra como «antes → después». */
export const DiffBitacora: React.FC<{ antes: string | null; despues: string | null }> = ({ antes, despues }) => {
  const a = campos(antes);
  const d = campos(despues);
  if (!a || !d) {
    return (
      <>
        {suelto(antes)} <ArrowRight className="i14" style={{ display: 'inline', verticalAlign: '-2px' }} /> {suelto(despues)}
      </>
    );
  }
  const claves = [...new Set([...Object.keys(a), ...Object.keys(d)])];
  if (claves.length === 0) return <span className="faint">—</span>;
  return (
    <div className="diff">
      {claves.map((clave) => {
        const viejo = clave in a ? texto(clave, a[clave]) : null;
        const nuevo = texto(clave, d[clave]);
        // Un valor de varias líneas (los horarios) empieza en su propio renglón.
        const salto = viejo?.includes('\n') || nuevo.includes('\n') ? '\n' : ' ';
        return (
          <div key={clave}>
            <b>{CAMPOS[clave] ?? clave}</b>:{salto}
            {viejo !== null && (
              <>
                <s>{viejo}</s>
                {salto}
                <ArrowRight className="i14" />
                {salto}
              </>
            )}
            {nuevo}
          </div>
        );
      })}
    </div>
  );
};
