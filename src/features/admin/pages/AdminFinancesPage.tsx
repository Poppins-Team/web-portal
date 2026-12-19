import React from 'react';
import { Scale, SlidersHorizontal, Undo2, Wallet } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Pestanas } from '@/components/ui/Pestanas';
import { useConsulta } from '@/hooks/useConsulta';
import { adminFinanceRepo } from '../services';
import { usePuede } from '../capacidades';
import { useParamsUrl } from '../hooks';
import { AjustesFinanzas } from '../finanzas/AjustesFinanzas';
import { ConciliacionTab } from '../finanzas/ConciliacionTab';
import { PagosTab } from '../finanzas/PagosTab';
import { ReembolsosTab } from '../finanzas/ReembolsosTab';

type Pestana = 'pagos' | 'conciliacion' | 'reembolsos' | 'ajustes';

/** Enlaces de antes (`?vista=`): el panel «pendientes» ahora es «reembolsos». */
const VISTA_ANTERIOR: Record<string, Pestana> = { conciliacion: 'conciliacion', pendientes: 'reembolsos', ajustes: 'ajustes' };

/**
 * M10 · Pagos y finanzas del administrador (`/admin/pagos`): la ve quien tenga `view_payments`; conciliación y reembolsos pendientes solo con
 * `finance_operations` y ajustes con `finance_adjustments` (capacidades de `GET /yo`). La pestaña va en `?tab=` (pagos, conciliacion, reembolsos
 * o ajustes); los enlaces de antes con `?vista=` siguen funcionando. El número de «Reembolsos pendientes» es el total real de la cola.
 */
export const AdminFinancesPage: React.FC = () => {
  const url = useParamsUrl();
  const puede = usePuede();
  const canManage = puede('finance_operations');
  const conAjustes = puede('finance_adjustments');

  const pedida = (url.get('tab') || VISTA_ANTERIOR[url.get('vista')] || 'pagos') as Pestana;
  const tab: Pestana =
    pedida === 'ajustes' ? (conAjustes ? 'ajustes' : 'pagos') : pedida === 'conciliacion' || pedida === 'reembolsos' ? (canManage ? pedida : 'pagos') : 'pagos';

  const pendientes = useConsulta(async () => (await adminFinanceRepo.listPendingRefunds({ pagina: 1, limite: 1 })).total, canManage);
  const totalPendientes = pendientes.dato;

  const items = [
    { clave: 'pagos', etiqueta: 'Pagos y liquidaciones', icono: <Wallet /> },
    ...(canManage
      ? [
          { clave: 'conciliacion', etiqueta: 'Conciliación diaria', icono: <Scale /> },
          { clave: 'reembolsos', etiqueta: 'Reembolsos pendientes', icono: <Undo2 />, contador: totalPendientes },
        ]
      : []),
    ...(conAjustes ? [{ clave: 'ajustes', etiqueta: 'Ajustes', icono: <SlidersHorizontal /> }] : []),
  ];

  return (
    <>
      <PageHead titulo="Pagos y finanzas" subtitulo="Cobros, liquidaciones a empresas, conciliación y reembolsos" />
      {items.length > 1 && <Pestanas items={items} activa={tab} />}
      {tab === 'pagos' && <PagosTab pendientes={totalPendientes ?? null} alCambiarPendientes={pendientes.recargar} />}
      {tab === 'conciliacion' && <ConciliacionTab />}
      {tab === 'reembolsos' && <ReembolsosTab alCambiar={pendientes.recargar} />}
      {tab === 'ajustes' && <AjustesFinanzas />}
    </>
  );
};

export default AdminFinancesPage;
