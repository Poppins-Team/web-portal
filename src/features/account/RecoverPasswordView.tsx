import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import { getRecoverySupabaseClient } from '@/lib/supabase';
import { ACCOUNT_TEXTS, isRateLimitAuthError } from './passwordUtils';
import { CampoAcceso } from '@/features/auth/componentes/CampoAcceso';

/**
 * /cuenta/recuperar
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
    <form noValidate onSubmit={handleSubmit}>
      <h3 ref={headingRef} tabIndex={-1}>
        Recuperar contraseña
      </h3>
      <div className="lsub">Escribe el correo con el que entras y te enviaremos un enlace.</div>

      <CampoAcceso id="recover-email" etiqueta="Correo" icono={Mail}>
        <input
          id="recover-email"
          type="email"
          name="correo"
          placeholder="tucorreo@ejemplo.com"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setRateLimited(false);
          }}
        />
      </CampoAcceso>

      {sent && (
        <div className="lok" role="status">
          <MailCheck className="i14" />
          Si el correo tiene una cuenta, te llegará el enlace en unos minutos. Revisa también la carpeta de spam.
        </div>
      )}

      {rateLimited && (
        <div className="lerr" role="alert">{ACCOUNT_TEXTS.rateLimit}</div>
      )}

      <button
        className="lbtn"
        type="submit"
        disabled={submitting || !email.trim()}
      >
        Enviar enlace
      </button>

      <div className="lhint">
        <Link className="llink" to={backPath}>
          ‹ Volver a iniciar sesión
        </Link>
      </div>
    </form>
  );
};

export default RecoverPasswordView;