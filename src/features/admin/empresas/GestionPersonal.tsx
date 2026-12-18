import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Info, UserPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Avatar } from '@/components/ui/Persona';
import { VERIFICACION } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { getErrorMessage } from '@/lib/api';
import { StaffRepository } from '@/repositories/staffRepository';
import type { StaffAvailability, StaffChanges, StaffDetail } from '@/types';
import { enTandas } from '@/utils/enTandas';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminCatalogRepo } from '../services';
import { usePuede } from '../capacidades';
import { DISPONIBILIDAD } from '../usuarios/comun';
import { mensajePersonal } from '@/features/staff/conflictos';
import { destinoAdmin, type ControlSeccion, type Operacion, type PropsSeccion } from './comun';
import { PanelAltaPersonal } from './PanelesGestion';

interface Edicion {
  first: string;
  last: string;
  zoneId: string;
  availability: string;
  categoryIds: string[];
}

const COLOR_PERSONAL = '#CE4257';

const base = (p: StaffDetail): Edicion => ({ first: p.firstName, last: p.lastName, zoneId: p.zoneId, availability: p.availability, categoryIds: [...p.categoryIds].sort() });

/** M08-V14 · «Personal»: fichas de la empresa (nombres, zona, disponibilidad y servicios) y alta de personal nuevo (P08). Suspender o eliminar se hace desde Usuarios. */
export const GestionPersonal: React.FC<PropsSeccion> = ({ empresa, recargarEmpresa, registrar, alSucio }) => {
  const puede = usePuede();
  const veCuentas = puede('view_accounts');
  const edita = puede('manage_staff');
  const [ediciones, setEdiciones] = useState<Record<string, Partial<Edicion>>>({});
  const [errores, setErrores] = useState(false);
  const [alta, setAlta] = useState(false);

  const personal = useConsulta(async () => {
    const repo = new StaffRepository(destinoAdmin(empresa.id));
    const lista = await repo.list();
    return enTandas(lista.map((p) => () => repo.getById(p.id)));
  }, veCuentas);
  const servicios = useConsulta(() => adminCatalogRepo.listActiveForFilter(), veCuentas);
  const lista = personal.dato ?? [];

  const valor = (p: StaffDetail): Edicion => ({ ...base(p), ...ediciones[p.id] });
  const cambiado = (p: StaffDetail) => {
    const e = valor(p);
    const b = base(p);
    return e.first !== b.first || e.last !== b.last || e.zoneId !== b.zoneId || e.availability !== b.availability || [...e.categoryIds].sort().join() !== b.categoryIds.join();
  };
  const poner = (id: string, cambios: Partial<Edicion>) => setEdiciones((prev) => ({ ...prev, [id]: { ...prev[id], ...cambios } }));

  const sucio = lista.some(cambiado);
  useEffect(() => {
    alSucio(sucio);
  }, [sucio, alSucio]);

  const validar = (): string | null => {
    setErrores(true);
    for (const p of lista.filter(cambiado)) {
      const e = valor(p);
      if (!e.first.trim() || !e.last.trim()) return `Escribe los nombres y apellidos de ${p.name}.`;
      if (e.categoryIds.length === 0) return `${p.name} necesita atender al menos un servicio.`;
    }
    return null;
  };

  const operaciones = (motivo: string): Operacion[] => {
    const repo = new StaffRepository(destinoAdmin(empresa.id, motivo));
    return lista.filter(cambiado).map((p) => {
      const e = valor(p);
      const b = base(p);
      const cambios: StaffChanges = {};
      if (e.first !== b.first) cambios.firstName = e.first.trim();
      if (e.last !== b.last) cambios.lastName = e.last.trim();
      if (e.zoneId !== b.zoneId) cambios.zoneId = e.zoneId;
      if (e.availability !== b.availability) cambios.availability = e.availability as StaffAvailability;
      if ([...e.categoryIds].sort().join() !== b.categoryIds.join()) cambios.categoryIds = e.categoryIds;
      return {
        clave: `personal:${p.id}:${JSON.stringify(cambios)}`,
        texto: `Guardar la ficha de ${p.name}`,
        ejecutar: async () => {
          try {
            await repo.update(p.id, cambios, motivo);
          } catch (err) {
            // Una zona de otra empresa (409) o que ya no existe (400) se explican en palabras simples.
            throw new Error(mensajePersonal(err, 'no se pudo guardar.'));
          }
        },
      };
    });
  };

  const control: ControlSeccion = { validar, operaciones };
  const ref = useRef(control);
  ref.current = control;
  useEffect(() => {
    registrar(() => ref.current);
  }, [registrar]);

  if (!veCuentas) {
    return (
      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Users />
          </span>
          <h3>Personal de la empresa</h3>
        </div>
        <div className="eb">
          <EmptyState title="Sin acceso" description="El personal lo consultan operaciones, soporte y el superadministrador." />
        </div>
      </section>
    );
  }

  return (
    <section className="ecard">
      <div className="eh">
        <span className="ico">
          <Users />
        </span>
        <h3>Personal de la empresa</h3>
        <span className="r">
          {personal.dato ? `${lista.length} ${lista.length === 1 ? 'persona' : 'personas'}` : ''}
          {edita && (
            <button type="button" className="btn sm pri" onClick={() => setAlta(true)}>
              <UserPlus className="i14" />
              Dar de alta
            </button>
          )}
        </span>
      </div>
      <div className="eb">
        {personal.cargando && !personal.dato ? (
          <TarjetaTablaEsqueleto filas={3} />
        ) : personal.error ? (
          <ErrorState message={getErrorMessage(personal.error, 'No se pudo cargar el personal.')} onRetry={personal.recargar} />
        ) : lista.length === 0 ? (
          <EmptyState title="Sin personal" description="Esta empresa todavía no tiene personal. Usa «Dar de alta»." />
        ) : (
          <div className="grid2" style={{ gap: 12 }}>
            {lista.map((p) => {
              const e = valor(p);
              const mal = errores && cambiado(p);
              return (
                <div className="item" key={p.id}>
                  <div className="it">
                    <Avatar nombre={p.name} color={COLOR_PERSONAL} tamano={26} />
                    {p.name}
                    <span className="r">
                      <Badge tono={VERIFICACION[p.status][1]}>{VERIFICACION[p.status][0]}</Badge>
                    </span>
                  </div>
                  <div className="frow">
                    <div className="field">
                      <label htmlFor={`gp-nom-${p.id}`}>Nombres</label>
                      <input className={cn('inp', mal && !e.first.trim() && 'err')} id={`gp-nom-${p.id}`} maxLength={100} disabled={!edita} value={e.first} onChange={(ev) => poner(p.id, { first: ev.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor={`gp-ape-${p.id}`}>Apellidos</label>
                      <input className={cn('inp', mal && !e.last.trim() && 'err')} id={`gp-ape-${p.id}`} maxLength={100} disabled={!edita} value={e.last} onChange={(ev) => poner(p.id, { last: ev.target.value })} />
                    </div>
                  </div>
                  <div className="frow">
                    <div className="field">
                      <label htmlFor={`gp-zona-${p.id}`}>Zona</label>
                      <select className="inp" id={`gp-zona-${p.id}`} disabled={!edita} value={e.zoneId} onChange={(ev) => poner(p.id, { zoneId: ev.target.value })}>
                        {empresa.zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.zone} · {z.province}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`gp-disp-${p.id}`}>Disponibilidad</label>
                      <select className="inp" id={`gp-disp-${p.id}`} disabled={!edita} value={e.availability} onChange={(ev) => poner(p.id, { availability: ev.target.value })}>
                        {DISPONIBILIDAD.map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <span className="lb">Servicios que atiende</span>
                    <div className="chips">
                      {(servicios.dato ?? []).map((c) => (
                        <label className="chip" key={c.id} style={{ cursor: edita ? 'pointer' : 'default' }}>
                          <input
                            type="checkbox"
                            style={{ accentColor: 'var(--wine)', margin: 0 }}
                            disabled={!edita}
                            checked={e.categoryIds.includes(c.id)}
                            onChange={(ev) => poner(p.id, { categoryIds: ev.target.checked ? [...e.categoryIds, c.id] : e.categoryIds.filter((x) => x !== c.id) })}
                          />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Link className="btn sm" to={`/admin/usuarios/personal/${p.id}`}>
                      <ExternalLink className="i14" />
                      Abrir la cuenta
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="note" style={{ margin: 0 }}>
          <Info />
          Suspender, reactivar, eliminar o cambiar el acceso a la app se hace desde Usuarios.
        </p>
      </div>
      {alta && (
        <PanelAltaPersonal
          empresa={empresa}
          alCerrar={() => setAlta(false)}
          alCrear={(nombre, correoEnviado) => {
            setAlta(false);
            showToast(
              correoEnviado === false ? `Creamos a ${nombre}, pero el correo no salió. Pídele que use «Olvidé mi contraseña».` : `Creamos a ${nombre}. Le llegó el correo para crear su contraseña.`,
              correoEnviado === false ? 'warning' : 'success'
            );
            personal.recargar();
            recargarEmpresa();
          }}
        />
      )}
    </section>
  );
};
