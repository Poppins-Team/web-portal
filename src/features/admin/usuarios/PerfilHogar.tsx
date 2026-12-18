import React, { useState } from 'react';
import { CreditCard, House, Lock, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { ListaDatos } from '@/components/ui/Tarjeta';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { adminHogarRepo } from '../services';
import { usePuede } from '../capacidades';
import { mensajeError } from '../components/Lista';
import type { HouseholdAddress, HouseholdPaymentMethod, HouseholdPhone } from '../types';
import { TIPO_METODO_PAGO } from '../hogares/comun';
import { MAX_TELEFONOS, TIPO_TEL } from './comun';
import { PanelDireccion, PanelTelefono } from './PanelesHogar';

/** Estado de una lista que se pide aparte (`useConsulta`): lo que necesita cada pestaña. */
export interface ListaCargada<T> {
  cargando: boolean;
  error: unknown | null;
  dato: T[] | null;
  recargar: () => void;
}

const Cargando: React.FC = () => (
  <section className="card">
    <TarjetaTablaEsqueleto filas={3} />
  </section>
);

const ErrorLista: React.FC<{ error: unknown; mensaje: string; alReintentar: () => void }> = ({ error, mensaje, alReintentar }) => (
  <section className="card">
    <ErrorState message={mensajeError(error, mensaje)} onRetry={alReintentar} />
  </section>
);

/** Borrar con motivo: el diálogo «Motivo del cambio» (M07-P09, P12, P13). */
type Borrado = { accion: string; hecho: string; ejecutar: (motivo: string) => Promise<void> };

const useBorrado = (alTerminar: () => void) => {
  const [borrado, setBorrado] = useState<Borrado | null>(null);
  const dialogo = (
    <PedirMotivo
      isOpen={borrado !== null}
      accion={borrado?.accion ?? ''}
      onCancelar={() => setBorrado(null)}
      onGuardar={async (motivo) => {
        const actual = borrado;
        setBorrado(null);
        if (!actual) return;
        try {
          await actual.ejecutar(motivo);
          showToast(actual.hecho, 'success');
          alTerminar();
        } catch (err) {
          showToast(getErrorMessage(err, 'No se pudo completar el cambio.'), 'error');
        }
      }}
    />
  );
  return { pedir: setBorrado, dialogo };
};

/** M07-V07 · Direcciones del hogar (A12 editar y agregar, A13 borrar). */
export const PestanaDirecciones: React.FC<{ idHogar: string; lista: ListaCargada<HouseholdAddress> }> = ({ idHogar, lista }) => {
  const puede = usePuede();
  const escribe = puede('manage_households');
  const [panel, setPanel] = useState<{ direccion: HouseholdAddress | null } | null>(null);
  const borrar = useBorrado(lista.recargar);

  if (lista.error) return <ErrorLista error={lista.error} mensaje="No se pudieron cargar las direcciones." alReintentar={lista.recargar} />;
  if (!lista.dato) return <Cargando />;

  return (
    <>
      <div className="grid2">
        {lista.dato.map((d) => {
          const nombre = d.alias ?? 'Dirección';
          return (
            <section className="ecard" key={d.id}>
              <div className="eh">
                <span className="ico">
                  <House />
                </span>
                <h3>{nombre}</h3>
                <span className="r">
                  {d.main && <Badge tono="ok">Principal</Badge>}
                  {escribe && (
                    <>
                      <button type="button" className="btn sm" onClick={() => setPanel({ direccion: d })}>
                        <Pencil className="i14" />
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn sm dg"
                        aria-label={`Borrar ${nombre}`}
                        onClick={() =>
                          borrar.pedir({
                            accion: `Vas a borrar la dirección «${nombre}» del hogar`,
                            hecho: 'Borramos la dirección.',
                            ejecutar: (motivo) => adminHogarRepo.removeAddress(idHogar, d.id, motivo),
                          })
                        }
                      >
                        <Trash2 className="i14" />
                        Borrar
                      </button>
                    </>
                  )}
                </span>
              </div>
              <div className="eb" style={{ gap: 0 }}>
                <ListaDatos
                  filas={[
                    ['Calle', d.street],
                    ['Sector', d.sector],
                    ['Ciudad', d.city],
                  ]}
                />
              </div>
            </section>
          );
        })}
        {escribe && (
          <button type="button" className="addbtn" onClick={() => setPanel({ direccion: null })}>
            <Plus className="i14" />
            Agregar dirección
          </button>
        )}
      </div>
      {lista.dato.length === 0 && (
        <section className="card" style={{ marginTop: 12 }}>
          <EmptyState title="Sin direcciones" description="Este hogar no tiene direcciones." />
        </section>
      )}
      {panel && (
        <PanelDireccion
          idHogar={idHogar}
          direccion={panel.direccion}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            lista.recargar();
          }}
        />
      )}
      {borrar.dialogo}
    </>
  );
};

/** M07-V11 · Teléfonos del hogar (A14 y A15 agregar y editar, A16 borrar): máximo 5; el principal no se borra. */
export const PestanaTelefonos: React.FC<{ idHogar: string; lista: ListaCargada<HouseholdPhone> }> = ({ idHogar, lista }) => {
  const puede = usePuede();
  const escribe = puede('manage_households');
  const [panel, setPanel] = useState<{ telefono: HouseholdPhone | null } | null>(null);
  const borrar = useBorrado(lista.recargar);

  if (lista.error) return <ErrorLista error={lista.error} mensaje="No se pudieron cargar los teléfonos." alReintentar={lista.recargar} />;
  if (!lista.dato) return <Cargando />;
  const telefonos = lista.dato;
  const lleno = telefonos.length >= MAX_TELEFONOS;

  const columnas: ColumnaTabla<HouseholdPhone>[] = [
    { clave: 'numero', titulo: 'Número', celda: (t) => <b>{t.number}</b> },
    { clave: 'tipo', titulo: 'Tipo', celda: (t) => TIPO_TEL.find(([valor]) => valor === t.type)?.[1] ?? t.type },
    { clave: 'principal', titulo: 'Principal', celda: (t) => (t.main ? <Badge tono="ok">Principal</Badge> : <span className="faint">—</span>) },
    {
      clave: 'acciones',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (t) =>
        escribe ? (
          <div className="rowacts">
            <button type="button" className="btn sm" onClick={() => setPanel({ telefono: t })}>
              <Pencil className="i14" />
              Editar
            </button>
            <button
              type="button"
              className="btn sm dg"
              onClick={() => {
                if (t.main) return showToast('Marca otro teléfono como principal antes de borrar este.', 'warning');
                borrar.pedir({
                  accion: `Vas a borrar el teléfono ${t.number}`,
                  hecho: 'Borramos el teléfono.',
                  ejecutar: (motivo) => adminHogarRepo.removePhone(idHogar, t.id, motivo),
                });
              }}
            >
              <Trash2 className="i14" />
              Borrar
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <section className="card">
        <div className="ch">
          <span className="ico">
            <Phone />
          </span>
          <div>
            <h3>
              Teléfonos{' '}
              <span className="muted" style={{ fontWeight: 500, fontSize: 12 }}>
                · {telefonos.length} de {MAX_TELEFONOS}
              </span>
            </h3>
          </div>
          {escribe && (
            <div className="r">
              <button type="button" className="btn sm pri" disabled={lleno} title={lleno ? 'Máximo 5 teléfonos' : undefined} onClick={() => setPanel({ telefono: null })}>
                <Plus className="i14" />
                Agregar teléfono
              </button>
            </div>
          )}
        </div>
        <div className="cb flush">
          {telefonos.length === 0 ? (
            <EmptyState title="Sin teléfonos" description="Este hogar no tiene teléfonos." />
          ) : (
            <Tabla columnas={columnas} filas={telefonos} idFila={(t) => t.id} />
          )}
        </div>
      </section>
      {panel && (
        <PanelTelefono
          idHogar={idHogar}
          telefono={panel.telefono}
          total={telefonos.length}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            lista.recargar();
          }}
        />
      )}
      {borrar.dialogo}
    </>
  );
};

/** M07-V09 · Métodos de pago del hogar (A17): solo se borran; desde el backoffice no se agregan, y el servidor los entrega enmascarados. */
export const PestanaPagos: React.FC<{ idHogar: string; lista: ListaCargada<HouseholdPaymentMethod> }> = ({ idHogar, lista }) => {
  const puede = usePuede();
  const escribe = puede('manage_households');
  const borrar = useBorrado(lista.recargar);

  if (lista.error) return <ErrorLista error={lista.error} mensaje="No se pudieron cargar los métodos de pago." alReintentar={lista.recargar} />;
  if (!lista.dato) return <Cargando />;

  return (
    <>
      {lista.dato.length === 0 ? (
        <section className="card">
          <EmptyState title="Sin métodos de pago" description="El hogar los agrega desde la app." />
        </section>
      ) : (
        <div className="grid2">
          {lista.dato.map((m) => {
            const titulo = `${m.brand ?? TIPO_METODO_PAGO[m.type]} •••• ${m.lastDigits ?? ''}`.trim();
            return (
              <section className="ecard" key={m.id}>
                <div className="eh">
                  <span className="ico">
                    <CreditCard />
                  </span>
                  <h3>{titulo}</h3>
                  <span className="r">
                    {m.isDefault && <Badge tono="ok">Predeterminado</Badge>}
                    {escribe && (
                      <button
                        type="button"
                        className="btn sm dg"
                        onClick={() =>
                          borrar.pedir({
                            accion: `Vas a borrar el método ${titulo}. Desde el backoffice no se pueden agregar métodos`,
                            hecho: 'Borramos el método de pago.',
                            ejecutar: (motivo) => adminHogarRepo.removePaymentMethod(idHogar, m.id, motivo),
                          })
                        }
                      >
                        <Trash2 className="i14" />
                        Borrar
                      </button>
                    )}
                  </span>
                </div>
                <div className="eb" style={{ gap: 0 }}>
                  <ListaDatos
                    filas={[
                      ['Tipo', TIPO_METODO_PAGO[m.type]],
                      ['Vence', m.expiry],
                    ]}
                  />
                </div>
              </section>
            );
          })}
        </div>
      )}
      <p className="note" style={{ marginTop: 12 }}>
        <Lock />
        El servidor solo entrega los métodos enmascarados; nunca el número completo ni el token.
      </p>
      {borrar.dialogo}
    </>
  );
};
