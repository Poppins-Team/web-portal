import React from 'react';
import { AlertTriangle } from 'lucide-react';
import imagotipoColor from '@/assets/brand/poppins-imagotipo-color.png';

interface NotConfiguredScreenProps {
  missing: string[];
  invalid?: string[];
}

/**
 * Pantalla mostrada cuando falta alguna variable de entorno requerida (ORDEN-ALAN-WEB-2, D-3).
 * Muestra únicamente los NOMBRES de las variables faltantes o inválidas, nunca sus valores.
 */
export const NotConfiguredScreen: React.FC<NotConfiguredScreenProps> = ({
  missing,
  invalid = [],
}) => {
  return (
    <div className="min-h-screen bg-poppins-cream flex flex-col items-center justify-center p-6 font-sans text-poppins-ink">
      <div className="mb-6">
        <img src={imagotipoColor} alt="Poppins" className="h-[44px] w-auto object-contain" />
      </div>

      <main className="w-full max-w-[460px] bg-white rounded-[24px] border border-poppins-cardborder shadow-cuenta-card p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-poppins-errorbg text-poppins-erroricon flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-[24px] font-bold text-poppins-winedark leading-tight">
            El portal no está configurado
          </h1>
          <p className="text-sm text-poppins-muted leading-relaxed">
            Falta configurar variables de entorno requeridas para iniciar este entorno.
          </p>
        </div>

        {missing.length > 0 && (
          <div className="bg-poppins-softbox rounded-[12px] p-4 text-left space-y-1.5">
            <div className="text-xs font-semibold text-poppins-winedark">
              Variables faltantes:
            </div>
            <ul className="list-disc list-inside text-xs font-mono text-poppins-ink space-y-1">
              {missing.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        )}

        {invalid.length > 0 && (
          <div className="bg-poppins-errorbg rounded-[12px] p-4 text-left space-y-1.5">
            <div className="text-xs font-semibold text-poppins-erroricon">
              Variables con formato inválido (en producción deben usar https://):
            </div>
            <ul className="list-disc list-inside text-xs font-mono text-poppins-ink space-y-1">
              {invalid.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-poppins-muted">
          Configúralas en <code className="font-mono">.env.local</code> o en Vercel (Settings →
          Environment Variables) y vuelve a publicar.
        </p>
      </main>
    </div>
  );
};

export default NotConfiguredScreen;
