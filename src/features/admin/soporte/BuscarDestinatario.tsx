import React, { useCallback } from 'react';
import { User } from 'lucide-react';
import { BuscadorEmpresa, type Sugerencia } from '../components/BuscadorEmpresa';
import { adminCompanyRepo, adminUserRepo } from '../services';

/** Qué se busca: cuentas de esos roles (`GET /admin/cuentas`) o empresas (`GET /admin/empresas`). */
export type TipoBusqueda = 'hogar' | 'responsable' | 'personal' | 'hogar_o_responsable' | 'empresa';

export interface Encontrado {
  id: string;
  nombre: string;
  rol: 'hogar' | 'responsable' | 'personal' | 'empresa';
  /** La empresa de un responsable o de una trabajadora (o la propia empresa). */
  idEmpresa: string | null;
}

interface SugerenciaDestino extends Sugerencia {
  destino: Encontrado;
}

const MOSTRAR = 8;
const ROL = { hogar: 'Hogar', responsable: 'Responsable', personal: 'Trabajadora' };

interface Props {
  tipo: TipoBusqueda;
  valor: Encontrado | null;
  onEscoger: (e: Encontrado | null) => void;
  id?: string;
}

/**
 * Para escoger a quién va un ticket o un aviso: busca en el servidor mientras se escribe (desde 2 caracteres), como la barra
 * de empresas. Con `hogar_o_responsable` pide las dos listas y marca cada cuenta con su rol.
 */
export const BuscarDestinatario: React.FC<Props> = ({ tipo, valor, onEscoger, id }) => {
  const buscar = useCallback(
    async (q: string, signal: AbortSignal): Promise<SugerenciaDestino[]> => {
      if (tipo === 'empresa') {
        const res = await adminCompanyRepo.list({ q, pagina: 1, limite: MOSTRAR }, { signal });
        return res.items.map((e) => ({
          id: e.id,
          name: e.name,
          detalle: e.rnc ? `RNC ${e.rnc}` : undefined,
          destino: { id: e.id, nombre: e.name, rol: 'empresa', idEmpresa: e.id },
        }));
      }
      const roles = tipo === 'hogar_o_responsable' ? (['hogar', 'responsable'] as const) : ([tipo] as const);
      const paginas = await Promise.all(roles.map((rol) => adminUserRepo.list({ rol, q, pagina: 1, limite: MOSTRAR }, { signal })));
      return paginas.flatMap((res, i) =>
        res.items.map((c) => ({
          id: c.id,
          name: `${ROL[roles[i]]} · ${c.name}`,
          detalle: [c.email, c.companyName].filter(Boolean).join(' · '),
          destino: { id: c.id, nombre: c.name, rol: roles[i], idEmpresa: c.companyId },
        }))
      );
    },
    [tipo]
  );

  return (
    <BuscadorEmpresa
      id={id}
      valor={valor?.id ?? ''}
      nombreConocido={valor ? (valor.rol === 'empresa' ? valor.nombre : `${ROL[valor.rol]} · ${valor.nombre}`) : undefined}
      onCambiar={(_, __, sugerencia) => onEscoger((sugerencia as SugerenciaDestino | undefined)?.destino ?? null)}
      buscar={buscar}
      icono={tipo === 'empresa' ? undefined : <User className="i14" />}
      textos={{ etiqueta: 'Buscar destinatario', marcador: 'Busca por nombre o correo…', vacio: 'Nadie con ese texto.', error: 'No se pudo buscar.' }}
      atajo={false}
      required
    />
  );
};
