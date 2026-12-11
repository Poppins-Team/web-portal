import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  AvailabilityRepository,
  CatalogRepository,
  CompanyRepository,
  MotivoCancelado,
  ResponsablesRepository,
  StaffRepository,
  type AccionConMotivo,
  type DestinoEmpresa,
  type PedirMotivo,
} from '@/repositories';
import { ContextoEmpresa, type RepositoriosEmpresa } from '@/features/company-profile/repositoriosEmpresa';
import { usePuede } from '../capacidades';
import { CampoMotivo } from '../gestion/CampoMotivo';
import { errorMotivo } from '../gestion/motivo';

interface Pendiente {
  accion: AccionConMotivo;
  resolver: (motivo: string) => void;
  rechazar: (err: unknown) => void;
}

/**
 * Pone las pantallas del portal de la empresa a trabajar desde el backoffice (Y4): sus repositorios hablan con
 * `/admin/empresas/{id}/...` y, antes de cada escritura de un clic, este diálogo muestra qué va a pasar y pide el motivo
 * (5 a 500). Los botones aparecen con `manage_companies` (el personal, con `manage_staff`); sin ella, todo queda de
 * solo lectura (`view_companies`).
 */
export const ProveedorEmpresaAdmin: React.FC<{ idEmpresa: string; children: React.ReactNode }> = ({ idEmpresa, children }) => {
  const puede = usePuede();
  const soloLectura = !puede('manage_companies');
  const soloLecturaPersonal = !puede('manage_staff');
  const idMotivo = useId();
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const actual = useRef<Pendiente | null>(null);

  const pedirMotivo = useCallback<PedirMotivo>(
    (accion) =>
      new Promise<string>((resolver, rechazar) => {
        // Un diálogo a la vez: si quedaba otro abierto, se cancela.
        actual.current?.rechazar(new MotivoCancelado());
        const nuevo = { accion, resolver, rechazar };
        actual.current = nuevo;
        setMotivo('');
        setError(null);
        setPendiente(nuevo);
      }),
    []
  );

  const valor = useMemo<RepositoriosEmpresa>(() => {
    const destino: DestinoEmpresa = { tipo: 'admin', idEmpresa, pedirMotivo };
    return {
      destino,
      empresa: new CompanyRepository(destino),
      catalogo: new CatalogRepository(destino),
      cupos: new AvailabilityRepository(destino),
      responsables: new ResponsablesRepository(destino),
      personal: new StaffRepository(destino),
      soloLectura,
      soloLecturaPersonal,
    };
  }, [idEmpresa, pedirMotivo, soloLectura, soloLecturaPersonal]);

  const cerrar = (resultado: { motivo: string } | null) => {
    const p = actual.current;
    actual.current = null;
    setPendiente(null);
    if (!p) return;
    if (resultado) p.resolver(resultado.motivo);
    else p.rechazar(new MotivoCancelado());
  };

  const confirmar = () => {
    const problema = errorMotivo(motivo);
    setError(problema);
    if (!problema) cerrar({ motivo: motivo.trim() });
  };

  return (
    <ContextoEmpresa.Provider value={valor}>
      {children}
      <ConfirmDialog
        isOpen={pendiente !== null}
        title={pendiente?.accion.titulo ?? ''}
        description="Revisa lo que va a pasar y escribe el motivo."
        confirmLabel={pendiente?.accion.titulo ?? 'Confirmar'}
        variant={pendiente?.accion.peligrosa ? 'danger' : 'primary'}
        onCancel={() => cerrar(null)}
        onConfirm={confirmar}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          <ul aria-label="Qué va a pasar" style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5 }}>
            {(pendiente?.accion.consecuencias ?? []).map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <CampoMotivo id={idMotivo} valor={motivo} onCambiar={setMotivo} error={error} />
        </div>
      </ConfirmDialog>
    </ContextoEmpresa.Provider>
  );
};
