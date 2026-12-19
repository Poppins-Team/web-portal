import React, { useState } from 'react';
import { Info, Landmark, Lock, Pencil } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { companyRepository, esCancelado } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import type { CompanyProfile } from '@/types';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { BANCOS, PATRON_CUENTA } from './comun';

/**
 * M15-P03 · «Cambiar cuenta para liquidaciones» (A06, `PATCH /empresa/perfil` con `banco` y `numeroCuenta`). El número se escribe dos veces y
 * viaja completo; al guardar solo se vuelve a mostrar enmascarado. La empresa no escribe motivo (eso es del backoffice). El contrato acepta
 * de 4 a 34 números o guiones (`^[0-9-]{4,34}$`), no solo `^\d{6,20}$` como el prototipo.
 */
const PanelCuentaEmpresa: React.FC<{
  perfil: Pick<CompanyProfile, 'commercialName' | 'bank' | 'maskedAccountNumber'>;
  alCerrar: () => void;
  alGuardar: (perfil: CompanyProfile) => void;
}> = ({ perfil, alCerrar, alGuardar }) => {
  const [banco, setBanco] = useState(perfil.bank ?? '');
  const [numero, setNumero] = useState('');
  const [repetido, setRepetido] = useState('');
  const [distintos, setDistintos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const bancos = perfil.bank && !BANCOS.includes(perfil.bank) ? [perfil.bank, ...BANCOS] : BANCOS;

  const guardar = async (): Promise<boolean> => {
    setError(null);
    if (numero !== repetido) {
      setDistintos(true);
      showToast('Los dos números no coinciden.', 'error');
      return false;
    }
    setEnviando(true);
    try {
      const nuevo = await companyRepository.guardarPerfil({ banco, numeroCuenta: numero });
      showToast('Guardamos la cuenta para liquidaciones.', 'success');
      alGuardar(nuevo);
      return true;
    } catch (err) {
      if (!esCancelado(err)) setError(getErrorMessage(err, 'No se pudo guardar la cuenta.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Cambiar cuenta para liquidaciones"
      description={`${perfil.commercialName} · hoy: ${perfil.bank ?? 'sin banco'} ${perfil.maskedAccountNumber ?? ''}`.trim()}
      icon={<Landmark />}
      confirmLabel="Guardar cuenta"
      isLoading={enviando}
      conCambios={Boolean(numero || repetido)}
      onConfirm={guardar}
    >
      <div className="field">
        <label htmlFor="pc-banco">Banco</label>
        <select className="inp" id="pc-banco" name="banco" required value={banco} onChange={(e) => setBanco(e.target.value)}>
          <option value="" disabled>
            Elige el banco
          </option>
          {bancos.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="pc-num">Número de cuenta nuevo</label>
        <input
          className="inp"
          id="pc-num"
          name="num"
          required
          data-pattern={PATRON_CUENTA.source}
          placeholder="Solo números"
          inputMode="numeric"
          autoComplete="off"
          value={numero}
          onChange={(e) => {
            setNumero(e.target.value);
            setDistintos(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="pc-num2">Repite el número</label>
        <input
          className={cn('inp', distintos && 'err')}
          id="pc-num2"
          name="num2"
          required
          inputMode="numeric"
          autoComplete="off"
          value={repetido}
          onChange={(e) => {
            setRepetido(e.target.value);
            setDistintos(false);
          }}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Lock />
        <span>Por seguridad, después de guardar solo se muestran los últimos 4 dígitos.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M15-V05 · «Cuenta para liquidaciones» (`/empresa/configuracion?tab=liquidaciones`). Banco y los últimos 4 dígitos de la cuenta (la API no
 * devuelve el número completo); «Cambiar cuenta» abre el panel P03. Con la empresa pendiente o suspendida solo se ve.
 */
export const PestanaCuenta: React.FC<{
  perfil: CompanyProfile;
  soloLectura: boolean;
  alCambiar: (perfil: CompanyProfile) => void;
}> = ({ perfil, soloLectura, alCambiar }) => {
  const [cambiando, setCambiando] = useState(false);
  const comision = perfil.commissionRate === null ? 'la comisión general de Poppins' : `la comisión de ${perfil.commissionRate}%`;

  return (
    <div className="cfgcard">
      <div className="cfgsec">
        <Landmark className="i14" />
        Cuenta para liquidaciones
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="cfg-banco">Banco</label>
          <input className="inp" id="cfg-banco" value={perfil.bank ?? 'Sin banco registrado'} readOnly />
        </div>
        <div className="field">
          <label>Número de cuenta</label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', height: 40 }}>
            <span className="mono" style={{ fontSize: 14 }}>
              {perfil.maskedAccountNumber ?? 'Sin cuenta registrada'}
            </span>
            {!soloLectura && (
              <button type="button" className="btn sm" onClick={() => setCambiando(true)}>
                <Pencil className="i14" />
                Cambiar cuenta
              </button>
            )}
          </div>
          <span className="help">Por seguridad solo mostramos los últimos 4 dígitos.</span>
        </div>
      </div>
      <p className="note" style={{ margin: '14px 0 0' }}>
        <Info />
        Poppins transfiere el neto de cada reserva completada (cobrado menos {comision}) a esta cuenta. El detalle está en Pagos e ingresos.
      </p>
      {cambiando && (
        <PanelCuentaEmpresa
          perfil={perfil}
          alCerrar={() => setCambiando(false)}
          alGuardar={(nuevo) => {
            setCambiando(false);
            alCambiar(nuevo);
          }}
        />
      )}
    </div>
  );
};
