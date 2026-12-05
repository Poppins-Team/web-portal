import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, Mail } from 'lucide-react';
import { getRecoverySupabaseClient } from '@/lib/supabase';
import { ACCOUNT_TEXTS, isRateLimitAuthError } from './passwordUtils';

/**
 * /cuenta/recuperar (ORDEN-ALAN-WEB-1, W5 & D-9)
 * Formulario "¿Olvidaste tu contraseña?" para pedir un enlace de recuperación.
 * Muestra siempre el mismo mensaje de confirmación, exista o no la cuenta.
 */
export const RecoverPasswordView: React.FC = () => {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const backPath = from === '/admin/login' || from === '/empresa/login' ? from : '/empresa/login';

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [sent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || submitting) return;

    setSubmitting(true);
    setRateLimited(false);

    const supabase = getRecoverySupabaseClient();
    try {
      if (supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
        if (isRateLimitAuthError(error)) {
          setRateLimited(true);
          return;
        }
      }
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div className="w-14 h-14 rounded-2xl bg-poppins-softbox text-poppins-brandred flex items-center justify-center mx-auto">
        <Mail className="w-6 h-6" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
        >
          ¿Olvidaste tu contraseña?
        </h1>
        <p className="text-sm text-poppins-muted leading-relaxed">
          Escribe el correo de tu cuenta y te enviamos un enlace para crear una nueva.
        </p>
      </div>

      {sent ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[12px] bg-poppins-successbg text-poppins-successtext px-4 py-4 text-xs leading-relaxed text-left font-medium"
        >
          {ACCOUNT_TEXTS.resetEmailSent}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
          <div className="space-y-1.5">
            <label htmlFor="recover-email" className="block text-xs font-semibold text-poppins-ink">
              Correo electrónico
            </label>
            <div className="relative flex items-center">
              <Mail
                className="w-4 h-4 text-poppins-muted absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="recover-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setRateLimited(false);
                }}
                placeholder="tucorreo@ejemplo.com"
                autoComplete="email"
                className="w-full h-[50px] pl-10 pr-4 rounded-[12px] border border-poppins-inputborder text-sm text-poppins-ink bg-white outline-none transition-all focus:border-poppins-brandred focus:ring-4 focus:ring-poppins-brandred/10"
              />
            </div>
          </div>

          {rateLimited && (
            <p role="alert" aria-live="polite" className="text-xs font-medium text-poppins-erroricon">
              {ACCOUNT_TEXTS.rateLimit}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="w-full h-[52px] rounded-[12px] bg-poppins-brandred text-white font-semibold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:bg-poppins-disabled disabled:text-poppins-muted disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Enviando…</span>
              </>
            ) : (
              <span>Enviar enlace</span>
            )}
          </button>
        </form>
      )}

      <div className="pt-1">
        <Link
          to={backPath}
          className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs font-semibold text-poppins-brandred hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    </div>
  );
};

export default RecoverPasswordView;
