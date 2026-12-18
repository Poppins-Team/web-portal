import React, { useEffect, useRef, useState } from 'react';
import { CirclePlus, Plus, Sparkles, X } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { useConsulta } from '@/hooks/useConsulta';
import { getErrorMessage } from '@/lib/api';
import { CatalogRepository, MAX_DESCRIPCION_OFERTA } from '@/repositories/catalogRepository';
import { cn } from '@/utils/cn';
import { destinoAdmin, type ControlSeccion, type Operacion, type PropsSeccion } from './comun';

/** Lo que se escribe de una categoría o de un adicional (texto de los campos). */
interface Estado {
  ofrecido: boolean;
  precio: string;
  duracion: string;
  descripcion: string;
  pausado: boolean;
}

const MAX_PRECIO_RD = 1_000_000;
const MIN_DURACION = 15;
const MAX_DURACION = 1440;

const numero = (texto: string): number => Number(texto.replace(',', '.'));
const precioValido = (texto: string) => texto.trim() !== '' && Number.isFinite(numero(texto)) && numero(texto) > 0 && numero(texto) <= MAX_PRECIO_RD;
const duracionValida = (texto: string) => /^\d+$/.test(texto.trim()) && Number(texto) >= MIN_DURACION && Number(texto) <= MAX_DURACION;

/** M08-V16 · «Servicios y adicionales»: ofrecer, precio, duración, descripción y pausa de cada categoría; ofrecer o quitar adicionales. Todo se guarda con «Guardar cambios». */
export const GestionServicios: React.FC<PropsSeccion> = ({ empresa, registrar, alSucio }) => {
  const servicios = useConsulta(() => new CatalogRepository(destinoAdmin(empresa.id)).list(), true);
  const adicionales = useConsulta(() => new CatalogRepository(destinoAdmin(empresa.id)).listAddons(), true);
  const [edSvc, setEdSvc] = useState<Record<string, Partial<Estado>>>({});
  const [edAdd, setEdAdd] = useState<Record<string, Partial<Estado>>>({});
  const [errores, setErrores] = useState(false);

  const baseSvc = (id: string): Estado => {
    const s = (servicios.dato ?? []).find((x) => x.id === id);
    return { ofrecido: s?.offered ?? false, precio: s?.price != null ? String(s.price) : '', duracion: s?.durationMinutes != null ? String(s.durationMinutes) : '', descripcion: s?.ownDescription ?? '', pausado: s?.paused ?? false };
  };
  const baseAdd = (id: string): Estado => {
    const a = (adicionales.dato ?? []).find((x) => x.id === id);
    return { ofrecido: a?.offered ?? false, precio: a?.price != null ? String(a.price) : '', duracion: '', descripcion: '', pausado: a?.paused ?? false };
  };
  const svc = (id: string): Estado => ({ ...baseSvc(id), ...edSvc[id] });
  const add = (id: string): Estado => ({ ...baseAdd(id), ...edAdd[id] });
  const cambiadoSvc = (id: string) => (Object.keys(edSvc[id] ?? {}) as Array<keyof Estado>).some((k) => edSvc[id]?.[k] !== baseSvc(id)[k]);
  const cambiadoAdd = (id: string) => (Object.keys(edAdd[id] ?? {}) as Array<keyof Estado>).some((k) => edAdd[id]?.[k] !== baseAdd(id)[k]);

  const idsSvc = (servicios.dato ?? []).map((s) => s.id);
  const idsAdd = (adicionales.dato ?? []).map((a) => a.id);
  const sucio = idsSvc.some(cambiadoSvc) || idsAdd.some(cambiadoAdd);
  useEffect(() => {
    alSucio(sucio);
  }, [sucio, alSucio]);

  const ponerSvc = (id: string, cambios: Partial<Estado>) => setEdSvc((p) => ({ ...p, [id]: { ...p[id], ...cambios } }));
  const ponerAdd = (id: string, cambios: Partial<Estado>) => setEdAdd((p) => ({ ...p, [id]: { ...p[id], ...cambios } }));

  const validar = (): string | null => {
    setErrores(true);
    for (const id of idsSvc.filter(cambiadoSvc)) {
      const e = svc(id);
      const nombre = servicios.dato?.find((s) => s.id === id)?.name ?? '';
      if (!e.ofrecido) continue;
      if (!precioValido(e.precio)) return `Escribe el precio base de ${nombre} (mayor que cero).`;
      if (!duracionValida(e.duracion)) return `La duración de ${nombre} es de ${MIN_DURACION} a ${MAX_DURACION} minutos.`;
      if (e.descripcion.length > MAX_DESCRIPCION_OFERTA) return `La descripción de ${nombre} admite hasta ${MAX_DESCRIPCION_OFERTA} caracteres.`;
    }
    for (const id of idsAdd.filter(cambiadoAdd)) {
      const e = add(id);
      const nombre = adicionales.dato?.find((a) => a.id === id)?.name ?? '';
      if (e.ofrecido && !precioValido(e.precio)) return `Escribe el precio de ${nombre} (mayor que cero).`;
    }
    return null;
  };

  const operaciones = (motivo: string): Operacion[] => {
    const repo = new CatalogRepository(destinoAdmin(empresa.id, motivo));
    const ops: Operacion[] = [];
    for (const id of idsSvc.filter(cambiadoSvc)) {
      const s = servicios.dato?.find((x) => x.id === id);
      if (!s) continue;
      const e = svc(id);
      if (!e.ofrecido) {
        if (s.offered) ops.push({ clave: `svc-quitar:${id}`, texto: `Quitar ${s.name}`, ejecutar: () => repo.stopOffering(id, s.name) });
        continue;
      }
      const cambios = { price: numero(e.precio), durationMinutes: Number(e.duracion), ownDescription: e.descripcion.trim() || null, paused: e.pausado };
      ops.push({ clave: `svc:${id}:${JSON.stringify(cambios)}`, texto: `Guardar ${s.name}`, ejecutar: async () => void (await repo.save(id, cambios, motivo)) });
    }
    for (const id of idsAdd.filter(cambiadoAdd)) {
      const a = adicionales.dato?.find((x) => x.id === id);
      if (!a) continue;
      const e = add(id);
      if (!e.ofrecido) {
        if (a.offered) ops.push({ clave: `add-quitar:${id}`, texto: `Quitar ${a.name}`, ejecutar: () => repo.removeAddon(id, a.name) });
        continue;
      }
      const cambios = { price: numero(e.precio), paused: e.pausado };
      ops.push({ clave: `add:${id}:${JSON.stringify(cambios)}`, texto: `Guardar ${a.name}`, ejecutar: async () => void (await repo.saveAddon(id, cambios, a.name)) });
    }
    return ops;
  };

  const control: ControlSeccion = { validar, operaciones };
  const ref = useRef(control);
  ref.current = control;
  useEffect(() => {
    registrar(() => ref.current);
  }, [registrar]);

  if (servicios.cargando || adicionales.cargando) return <TarjetaTablaEsqueleto filas={4} />;
  if (servicios.error || adicionales.error) {
    return (
      <section className="card">
        <ErrorState
          message={getErrorMessage(servicios.error ?? adicionales.error, 'No se pudieron cargar los servicios.')}
          onRetry={() => {
            servicios.recargar();
            adicionales.recargar();
          }}
        />
      </section>
    );
  }

  const lista = servicios.dato ?? [];
  const listaAdd = adicionales.dato ?? [];
  const ofrecidos = listaAdd.filter((a) => add(a.id).ofrecido).length;

  return (
    <div className="grid3">
      {lista.map((s) => {
        const e = svc(s.id);
        const bloqueado = s.retired;
        const apagado = !e.ofrecido || bloqueado;
        return (
          <section className="ecard" key={s.id}>
            <div className="eh">
              <span className="ico">
                <Sparkles />
              </span>
              <h3>{s.name}</h3>
              <span className="r">
                <label className="switch">
                  <input type="checkbox" checked={e.ofrecido} disabled={bloqueado} onChange={(ev) => ponerSvc(s.id, { ofrecido: ev.target.checked })} />
                  Lo ofrece
                </label>
              </span>
            </div>
            <div className="eb" style={e.ofrecido ? undefined : { opacity: 0.55 }}>
              <div className="frow">
                <div className="field">
                  <label htmlFor={`gs-precio-${s.id}`}>
                    Precio base (RD$) <span className="req">*</span>
                  </label>
                  <input
                    className={cn('inp', errores && e.ofrecido && cambiadoSvc(s.id) && !precioValido(e.precio) && 'err')}
                    id={`gs-precio-${s.id}`}
                    inputMode="decimal"
                    placeholder="0.00"
                    disabled={apagado}
                    value={e.precio}
                    onChange={(ev) => ponerSvc(s.id, { precio: ev.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`gs-dur-${s.id}`}>
                    Duración <span className="hint">min, mínimo {MIN_DURACION}</span>
                  </label>
                  <input
                    className={cn('inp', errores && e.ofrecido && cambiadoSvc(s.id) && !duracionValida(e.duracion) && 'err')}
                    id={`gs-dur-${s.id}`}
                    type="number"
                    min={MIN_DURACION}
                    max={MAX_DURACION}
                    step={15}
                    disabled={apagado}
                    value={e.duracion}
                    onChange={(ev) => ponerSvc(s.id, { duracion: ev.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor={`gs-desc-${s.id}`}>Descripción de la empresa</label>
                <textarea
                  className="inp"
                  id={`gs-desc-${s.id}`}
                  style={{ minHeight: 64 }}
                  maxLength={MAX_DESCRIPCION_OFERTA}
                  placeholder={s.description ?? ''}
                  disabled={apagado}
                  value={e.descripcion}
                  onChange={(ev) => ponerSvc(s.id, { descripcion: ev.target.value })}
                />
              </div>
              <label className="switch">
                <input type="checkbox" checked={e.pausado} disabled={apagado} onChange={(ev) => ponerSvc(s.id, { pausado: ev.target.checked })} />
                Pausado
              </label>
            </div>
          </section>
        );
      })}
      <section className="ecard span2" style={{ gridColumn: '1/-1' }}>
        <div className="eh">
          <span className="ico">
            <CirclePlus />
          </span>
          <h3>Servicios adicionales</h3>
          <span className="r">
            {ofrecidos} de {listaAdd.length} ofrecidos
          </span>
        </div>
        <div className="eb">
          {listaAdd.map((a) => {
            const e = add(a.id);
            return (
              <div className="item" key={a.id} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 180, fontWeight: 600 }}>{a.name}</div>
                <div className="field" style={{ width: 150 }}>
                  <input
                    className={cn('inp', errores && e.ofrecido && cambiadoAdd(a.id) && !precioValido(e.precio) && 'err')}
                    inputMode="decimal"
                    placeholder="Precio RD$"
                    aria-label={`Precio de ${a.name}`}
                    disabled={!e.ofrecido}
                    value={e.precio}
                    onChange={(ev) => ponerAdd(a.id, { precio: ev.target.value })}
                  />
                </div>
                <label className="switch">
                  <input type="checkbox" checked={e.pausado} disabled={!e.ofrecido} onChange={(ev) => ponerAdd(a.id, { pausado: ev.target.checked })} />
                  Pausado
                </label>
                {e.ofrecido ? (
                  <button type="button" className="xbtn" onClick={() => ponerAdd(a.id, { ofrecido: false })}>
                    <X />
                    Quitar
                  </button>
                ) : (
                  <button type="button" className="btn sm pri" onClick={() => ponerAdd(a.id, { ofrecido: true })}>
                    <Plus className="i14" />
                    Ofrecer
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
