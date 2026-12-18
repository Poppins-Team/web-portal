import React, { useEffect, useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { sectorRepository } from '@/repositories';
import type { Sector } from '@/types';
import { showToast } from '@/utils/toast';
import { adminHogarRepo } from '../services';
import type { HouseholdAddress, HouseholdPhone, PhoneType } from '../types';
import { MAX_TELEFONOS, PATRON_TELEFONO, TIPO_TEL } from './comun';

const Opcional: React.FC = () => <span className="hint">opcional</span>;

/**
 * M07-P08 y M07-P10 · «Agregar dirección» / «Editar {alias}» (A12): `POST` o `PATCH /admin/cuentas/hogar/{id}/direcciones[/{idDireccion}]`, con motivo.
 * El sector sale de la lista del catálogo (`idSector`). La dirección principal solo se puede marcar, no desmarcar (la API acepta `principal: true`).
 */
export const PanelDireccion: React.FC<{
  idHogar: string;
  direccion: HouseholdAddress | null;
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ idHogar, direccion, alCerrar, alGuardar }) => {
  const [alias, setAlias] = useState(direccion?.alias ?? '');
  const [calle, setCalle] = useState(direccion?.street ?? '');
  const [sector, setSector] = useState(direccion?.sectorId ?? '');
  const [ciudad, setCiudad] = useState(direccion?.city ?? '');
  const [principal, setPrincipal] = useState(direccion?.main ?? false);
  const [sectores, setSectores] = useState<Sector[]>([]);
  const [errorSectores, setErrorSectores] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    sectorRepository
      .buscar()
      .then((lista) => vigente && setSectores(lista))
      .catch((err) => vigente && setErrorSectores(getErrorMessage(err, 'No se pudo cargar la lista de sectores.')));
    return () => {
      vigente = false;
    };
  }, []);

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    setEnviando(true);
    try {
      if (direccion) {
        await adminHogarRepo.updateAddress(idHogar, direccion.id, {
          alias: alias.trim() || null,
          calle: calle.trim(),
          idSector: sector,
          ciudad: ciudad.trim(),
          ...(principal && !direccion.main ? { principal: true as const } : {}),
          motivo,
        });
      } else {
        await adminHogarRepo.createAddress(idHogar, {
          ...(alias.trim() ? { alias: alias.trim() } : {}),
          calle: calle.trim(),
          idSector: sector,
          ciudad: ciudad.trim(),
          principal,
          motivo,
        });
      }
      showToast(direccion ? 'Guardamos la dirección.' : 'Agregamos la dirección.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar la dirección.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  const nombre = direccion ? (direccion.alias ?? direccion.street) : '';
  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title={direccion ? `Editar ${nombre}` : 'Agregar dirección'}
      description="Las reservas ya hechas guardan su propia copia de la dirección"
      icon={<MapPin />}
      confirmLabel={direccion ? 'Guardar dirección' : 'Agregar dirección'}
      motivo="Ej.: Lo pidió la empresa por el ticket TCK-0418."
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="field">
        <label htmlFor="dir-alias">
          Nombre de la dirección <Opcional />
        </label>
        <input className="inp" id="dir-alias" name="alias" maxLength={60} placeholder="Casa, Oficina…" value={alias} onChange={(e) => setAlias(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="dir-calle">Calle y número</label>
        <input
          className="inp"
          id="dir-calle"
          name="calle"
          required
          maxLength={200}
          placeholder="Calle 5 #12, Residencial Los Frailes II"
          value={calle}
          onChange={(e) => setCalle(e.target.value)}
        />
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="dir-sector">Sector</label>
          <select className="inp" id="dir-sector" name="sec" required value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">Elige un sector</option>
            {sectores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.province}
              </option>
            ))}
          </select>
          {errorSectores && <span className="help">{errorSectores}</span>}
        </div>
        <div className="field">
          <label htmlFor="dir-ciudad">Ciudad</label>
          <input className="inp" id="dir-ciudad" name="ciudad" required maxLength={100} value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
        </div>
      </div>
      <label className="switch">
        <input type="checkbox" name="main" checked={principal} disabled={direccion?.main} onChange={(e) => setPrincipal(e.target.checked)} />
        Dirección principal
      </label>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M07-P11 · «Agregar teléfono» / «Editar teléfono» (A14, A15): `POST` o `PATCH /admin/cuentas/hogar/{id}/telefonos[/{idTelefono}]`, con motivo.
 * Máximo 5 por hogar (el sexto responde `409 phone_limit`, que se muestra en el panel).
 */
export const PanelTelefono: React.FC<{
  idHogar: string;
  telefono: HouseholdPhone | null;
  total: number;
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ idHogar, telefono, total, alCerrar, alGuardar }) => {
  const [numero, setNumero] = useState(telefono?.number ?? '');
  const [tipo, setTipo] = useState<PhoneType>(telefono?.type ?? 'movil');
  const [principal, setPrincipal] = useState(telefono?.main ?? false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    setEnviando(true);
    try {
      if (telefono) {
        await adminHogarRepo.updatePhone(idHogar, telefono.id, {
          numero: numero.trim(),
          tipo,
          ...(principal && !telefono.main ? { principal: true as const } : {}),
          motivo,
        });
      } else {
        await adminHogarRepo.createPhone(idHogar, { numero: numero.trim(), tipo, principal, motivo });
      }
      showToast(telefono ? 'Guardamos el teléfono.' : 'Agregamos el teléfono.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar el teléfono.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title={telefono ? 'Editar teléfono' : 'Agregar teléfono'}
      description={`${total} de ${MAX_TELEFONOS} teléfonos`}
      icon={<Phone />}
      confirmLabel={telefono ? 'Guardar teléfono' : 'Agregar teléfono'}
      motivo="Ej.: Lo pidió la empresa por el ticket TCK-0418."
      isLoading={enviando}
      onConfirm={guardar}
    >
      <div className="frow">
        <div className="field">
          <label htmlFor="tel-num">Número</label>
          <input
            className="inp"
            id="tel-num"
            name="num"
            required
            inputMode="tel"
            data-pattern={PATRON_TELEFONO}
            placeholder="809-555-0101"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="tel-tipo">Tipo</label>
          <select className="inp" id="tel-tipo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as PhoneType)}>
            {TIPO_TEL.map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="switch">
        <input type="checkbox" name="main" checked={principal} disabled={telefono?.main} onChange={(e) => setPrincipal(e.target.checked)} />
        Teléfono principal
      </label>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
