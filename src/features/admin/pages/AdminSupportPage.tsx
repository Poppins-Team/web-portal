import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LifeBuoy, Megaphone, TriangleAlert } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Pestanas } from '@/components/ui/Pestanas';
import { usePuede } from '../capacidades';
import { adminIncidentRepo, adminTicketRepo } from '../services';
import { EnviarAviso } from '../soporte/EnviarAviso';
import { TicketsTab } from '../soporte/TicketsTab';
import { IncidenciasSoporte } from './IncidenciasSoporte';

type Pestana = 'tickets' | 'incidencias' | 'aviso';

/** Lo que queda por atender en cada pestaña: el total menos lo resuelto. Si no se puede contar, la pestaña va sin número. */
function usePendientes() {
  const [pendientes, setPendientes] = useState<{ tickets: number | null; incidencias: number | null }>({ tickets: null, incidencias: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    const contar = (clave: 'tickets' | 'incidencias', total: Promise<{ total: number }>, resueltos: Promise<{ total: number }>) =>
      Promise.all([total, resueltos])
        .then(([t, r]) => vigente && setPendientes((p) => ({ ...p, [clave]: t.total - r.total })))
        .catch(() => undefined);
    void contar('tickets', adminTicketRepo.list({ limite: 1 }), adminTicketRepo.list({ estado: 'resuelto', limite: 1 }));
    void contar('incidencias', adminIncidentRepo.list({ limite: 1 }), adminIncidentRepo.list({ estado: 'resuelta', limite: 1 }));
    return () => {
      vigente = false;
    };
  }, [version]);

  return { pendientes, recontar: useCallback(() => setVersion((v) => v + 1), []) };
}

/**
 * M13 · Soporte (/admin/soporte): pestañas «Tickets», «Incidencias» y, con `send_notifications`, «Enviar aviso». La pestaña
 * vive en `?tab=`; los enlaces antiguos con `?vista=` siguen abriendo la suya.
 */
export const AdminSupportPage: React.FC = () => {
  const puede = usePuede();
  const [params] = useSearchParams();
  const conAvisos = puede('send_notifications');
  const antigua = params.get('vista');
  const pedida = params.get('tab') ?? (antigua === 'avisos' ? 'aviso' : antigua);
  const activa: Pestana = pedida === 'incidencias' ? 'incidencias' : pedida === 'aviso' && conAvisos ? 'aviso' : 'tickets';
  const { pendientes, recontar } = usePendientes();

  return (
    <>
      <PageHead titulo="Soporte" subtitulo="Tickets de hogares y empresas, incidencias del personal y avisos" />
      <Pestanas
        activa={activa}
        items={[
          { clave: 'tickets', etiqueta: 'Tickets', icono: <LifeBuoy className="i14" />, contador: pendientes.tickets },
          { clave: 'incidencias', etiqueta: 'Incidencias del personal', icono: <TriangleAlert className="i14" />, contador: pendientes.incidencias },
          ...(conAvisos ? [{ clave: 'aviso', etiqueta: 'Enviar aviso', icono: <Megaphone className="i14" /> }] : []),
        ]}
      />
      {activa === 'incidencias' ? <IncidenciasSoporte alCambiar={recontar} /> : activa === 'aviso' ? <EnviarAviso /> : <TicketsTab alCambiar={recontar} />}
    </>
  );
};

export default AdminSupportPage;
