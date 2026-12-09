import React, { useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { getErrorMessage, type YoResponse } from '@/lib/api';
import { cuentaRepo } from './servicios';

interface Props {
  vigente: string;
  aceptada: string;
  /** Recibe el `GET /yo` posterior a la aceptación. */
  alAceptar: (yo: YoResponse) => void;
  alSalir: () => Promise<void>;
}

/**
 * TRANS-011 (X3): si la política vigente es más nueva que la aceptada, el portal se detiene aquí hasta
 * aceptarla con `POST /yo/consentimiento` (el backend rechaza las escrituras con 409 `consent_required`).
 */
export const AceptarPolitica: React.FC<Props> = ({ vigente, aceptada, alAceptar, alSalir }) => {
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aceptar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await cuentaRepo.aceptarPolitica(vigente);
      alAceptar(await cuentaRepo.leer());
    } catch (err) {
      setError(getErrorMessage(err, 'No pudimos guardar tu aceptación. Intenta de nuevo.'));
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4 py-8">
      <main
        className="proto-card"
        style={{ maxWidth: 520, width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}
        aria-labelledby="titulo-politica"
      >
        <BrandLogo variant="color" size="md" />
        <h1 id="titulo-politica" className="t" style={{ fontSize: 18, margin: 0 }}>
          Actualizamos la política de privacidad
        </h1>
        <p style={{ margin: 0, fontSize: 13.5 }}>
          Aceptaste la versión {aceptada}. Para seguir usando el portal, lee y acepta la versión {vigente}. Mientras no la
          aceptes no podrás guardar cambios.
        </p>
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 }}>
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
          <span>Leí y acepto la política de privacidad de Poppins (versión {vigente}).</span>
        </label>
        {error && (
          <div role="alert" style={{ color: '#a8071a', fontSize: 12.5 }}>
            {error}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="tbtn pri" disabled={!acepto || enviando} onClick={aceptar}>
            Aceptar y continuar
          </button>
          <button type="button" className="tbtn" disabled={enviando} onClick={() => void alSalir()}>
            Cerrar sesión
          </button>
        </div>
      </main>
    </div>
  );
};
