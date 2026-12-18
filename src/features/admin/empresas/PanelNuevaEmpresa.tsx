import React, { useState } from 'react';
import { Building2, Info, Landmark, MapPin, Store, UserCog } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { VERSION_POLITICA } from '@/config/politica';
import { ApiError, getErrorMessage } from '@/lib/api';
import type { Sector } from '@/types';
import { adminCompanyRepo } from '../services';
import { PATRON_CORREO } from '../usuarios/comun';
import { LARGO_DESCRIPCION_EMPRESA, PATRON_RNC, PATRON_TELEFONO_EMPRESA } from './comun';
import { PickerSectores } from './PickerSectores';

const Opcional: React.FC = () => <span className="hint">opcional</span>;

/** El 409 `duplicate_company` no dice cuál choca: el mensaje habla del RNC y del correo empresarial. */
function mensajeDeAlta(err: unknown): string {
  if (err instanceof ApiError && err.codigo === 'duplicate_company') return 'Ya hay una empresa registrada con ese RNC o correo empresarial.';
  if (err instanceof ApiError && err.codigo === 'account_not_created') return 'No se pudo crear la cuenta del responsable. Revisa el correo: puede estar en uso.';
  return getErrorMessage(err, 'No se pudo crear la empresa.');
}

/**
 * M08-P01 · «Nueva empresa» (A01, `POST /admin/empresas`, `manage_companies`). Alta asistida: la empresa nace pendiente, el responsable principal
 * sin contraseña (Auth le envía el correo para fijarla), los sectores van en `idSectores` y el motivo queda en la bitácora. Los documentos se
 * suben después desde el perfil.
 */
export const PanelNuevaEmpresa: React.FC<{
  alCerrar: () => void;
  alCrear: (empresa: { idEmpresa: string; nombre: string }, correoEnviado: boolean) => void;
}> = ({ alCerrar, alCrear }) => {
  const [campos, setCampos] = useState({
    rs: '', rnc: '', mail: '', dir: '', nc: '', tel: '', desc: '', rn: '', ra: '', rm: '', rt: '',
  });
  const [sectores, setSectores] = useState<Sector[]>([]);
  const [sinSectores, setSinSectores] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const poner = (nombre: keyof typeof campos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCampos((c) => ({ ...c, [nombre]: e.target.value }));

  const crear = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (sectores.length === 0) {
      setSinSectores(true);
      return false;
    }
    setSinSectores(false);
    setEnviando(true);
    try {
      const res = await adminCompanyRepo.create({
        razonSocial: campos.rs.trim(),
        nombreComercial: campos.nc.trim(),
        rnc: campos.rnc.trim(),
        correoEmpresarial: campos.mail.trim(),
        telefonoContacto: campos.tel.trim(),
        direccionFiscal: campos.dir.trim(),
        ...(campos.desc.trim() ? { descripcion: campos.desc.trim() } : {}),
        idSectores: sectores.map((s) => s.id),
        responsable: {
          nombres: campos.rn.trim(),
          apellidos: campos.ra.trim(),
          correo: campos.rm.trim(),
          ...(campos.rt.trim() ? { telefono: campos.rt.trim() } : {}),
          versionPolitica: VERSION_POLITICA,
        },
        motivo,
      });
      alCrear({ idEmpresa: res.idEmpresa, nombre: res.nombre }, res.correoEnviado);
      return true;
    } catch (err) {
      setError(mensajeDeAlta(err));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      wide
      onClose={alCerrar}
      title="Nueva empresa"
      description="Alta asistida: la empresa nace pendiente y el responsable recibe un correo para crear su contraseña"
      icon={<Building2 />}
      confirmLabel="Crear empresa"
      motivo="Ej.: Alta pedida por la empresa en la feria del 12 de diciembre."
      isLoading={enviando}
      conCambios={sectores.length > 0}
      onConfirm={crear}
    >
      <div className="dsec">
        <Landmark className="i14" />
        Datos legales
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ne-rs">Razón social</label>
          <input className="inp" id="ne-rs" name="rs" required maxLength={200} value={campos.rs} onChange={poner('rs')} />
        </div>
        <div className="field">
          <label htmlFor="ne-rnc">
            RNC <span className="hint">sin guiones</span>
          </label>
          <input className="inp" id="ne-rnc" name="rnc" required data-pattern={PATRON_RNC} placeholder="9 u 11 dígitos" inputMode="numeric" value={campos.rnc} onChange={poner('rnc')} />
        </div>
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ne-mail">Correo empresarial</label>
          <input className="inp" id="ne-mail" name="mail" type="email" required maxLength={254} data-pattern={PATRON_CORREO} value={campos.mail} onChange={poner('mail')} />
        </div>
        <div className="field">
          <label htmlFor="ne-dir">Dirección fiscal</label>
          <input className="inp" id="ne-dir" name="dir" required maxLength={300} value={campos.dir} onChange={poner('dir')} />
        </div>
      </div>

      <div className="dsec">
        <Store className="i14" />
        Datos comerciales
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ne-nc">Nombre comercial</label>
          <input className="inp" id="ne-nc" name="nc" required maxLength={200} value={campos.nc} onChange={poner('nc')} />
        </div>
        <div className="field">
          <label htmlFor="ne-tel">Teléfono de contacto</label>
          <input className="inp" id="ne-tel" name="tel" required data-pattern={PATRON_TELEFONO_EMPRESA} inputMode="tel" value={campos.tel} onChange={poner('tel')} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ne-desc">
          Descripción <Opcional />
        </label>
        <textarea
          className="inp"
          id="ne-desc"
          name="desc"
          maxLength={LARGO_DESCRIPCION_EMPRESA}
          placeholder="Qué hace la empresa, años de experiencia…"
          value={campos.desc}
          onChange={poner('desc')}
        />
      </div>

      <div className="dsec">
        <MapPin className="i14" />
        Zonas de cobertura
      </div>
      <div className="field">
        <label htmlFor="ps-sectores">
          Sectores <span className="req">*</span>
        </label>
        <PickerSectores
          sectores={sectores}
          invalido={sinSectores && sectores.length === 0}
          onCambiar={(lista) => {
            setSectores(lista);
            if (lista.length > 0) setSinSectores(false);
          }}
        />
      </div>

      <div className="dsec">
        <UserCog className="i14" />
        Responsable principal
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ne-rn">Nombres</label>
          <input className="inp" id="ne-rn" name="rn" required maxLength={100} value={campos.rn} onChange={poner('rn')} />
        </div>
        <div className="field">
          <label htmlFor="ne-ra">Apellidos</label>
          <input className="inp" id="ne-ra" name="ra" required maxLength={100} value={campos.ra} onChange={poner('ra')} />
        </div>
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ne-rm">Correo</label>
          <input className="inp" id="ne-rm" name="rm" type="email" required maxLength={254} data-pattern={PATRON_CORREO} value={campos.rm} onChange={poner('rm')} />
        </div>
        <div className="field">
          <label htmlFor="ne-rt">
            Teléfono <Opcional />
          </label>
          <input className="inp" id="ne-rt" name="rt" data-pattern={PATRON_TELEFONO_EMPRESA} value={campos.rt} onChange={poner('rt')} />
        </div>
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Los documentos de verificación (póliza, representante legal y RNC) se suben después desde el perfil de la empresa.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
