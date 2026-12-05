import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Smartphone,
  Unlink,
} from 'lucide-react';
import { getRecoverySupabaseClient } from '@/lib/supabase';
import {
  ACCOUNT_TEXTS,
  isExpiredOrSessionError,
  isRateLimitAuthError,
  maskEmail,
  resolveRoleDestination,
  validatePasswordRules,
  type RoleDestination,
} from './passwordUtils';

type Pantalla = 'continuar' | 'formulario' | 'listoApp' | 'listoPortal' | 'error';

/**
 * /cuenta/restablecer (ORDEN-ALAN-WEB-1)
 * Canjea el token de recuperación SOLO al pulsar "Continuar" (D-3),
 * valida la contraseña nueva (D-4), cierra todas las sesiones globales (D-5),
 * y muestra el destino correspondiente al rol (D-6, D-7).
 */
export const ResetPasswordView: React.FC = () => {
  const location = useLocation();
  const initialParams = new URLSearchParams(location.search);
  const initialTokenHash = initialParams.get('token_hash');
  const initialType = initialParams.get('type');
  const hasValidParams = Boolean(initialTokenHash && initialType === 'recovery');

  const [tokenHash] = useState<string | null>(hasValidParams ? initialTokenHash : null);
  const [pantalla, setPantalla] = useState<Pantalla>(hasValidParams ? 'continuar' : 'error');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [destination, setDestination] = useState<RoleDestination>({
    screen: 'listoApp',
    badgeLabel: null,
    portalPath: null,
  });

  // Estado pantalla 1 (Continuar)
  const [verifying, setVerifying] = useState(false);

  // Estado pantalla 2 (Nueva contraseña)
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  // Estado pantalla error (reenviar enlace)
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [resendRateLimit, setResendRateLimit] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);

  // Regla 7: mover el foco al título al cambiar de pantalla
  useEffect(() => {
    headingRef.current?.focus();
  }, [pantalla]);

  const validation = validatePasswordRules(password, confirmPassword);

  const handleContinue = async () => {
    if (!tokenHash || verifying) return;
    setVerifying(true);

    const supabase = getRecoverySupabaseClient();
    try {
      if (!supabase) {
        window.history.replaceState(null, '', '/cuenta/restablecer');
        setPantalla('error');
        return;
      }

      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'recovery',
      });

      // D-3: limpiar siempre el token de la barra de direcciones apenas se usa
      window.history.replaceState(null, '', '/cuenta/restablecer');

      if (error || !data.session) {
        setPantalla('error');
        return;
      }

      setMaskedEmail(maskEmail(data.user?.email ?? data.session.user?.email));
      setPantalla('formulario');
    } catch {
      window.history.replaceState(null, '', '/cuenta/restablecer');
      setPantalla('error');
    } finally {
      setVerifying(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid || saving) return;

    setFieldError(null);
    setNetworkError(null);
    setSaving(true);

    const supabase = getRecoverySupabaseClient();
    if (!supabase) {
      setNetworkError(ACCOUNT_TEXTS.networkError);
      setSaving(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.updateUser({ password });

      if (error) {
        const code = (error.code || '').toLowerCase();
        if (code === 'weak_password') {
          setFieldError(ACCOUNT_TEXTS.weakPassword);
        } else if (code === 'same_password') {
          setFieldError(ACCOUNT_TEXTS.samePassword);
        } else if (isExpiredOrSessionError(error)) {
          setPantalla('error');
        } else {
          setNetworkError(ACCOUNT_TEXTS.networkError);
        }
        return;
      }

      const rol = data.user?.app_metadata?.rol as string | undefined;
      // D-5 / RS-03: cerrar todas las sesiones de la cuenta; si falla, continuar igual
      await supabase.auth.signOut({ scope: 'global' }).catch(() => {});

      const dest = resolveRoleDestination(rol);
      setDestination(dest);
      setPassword('');
      setConfirmPassword('');
      setPantalla(dest.screen);
    } catch {
      setNetworkError(ACCOUNT_TEXTS.networkError);
    } finally {
      setSaving(false);
    }
  };

  const handleResendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = resendEmail.trim();
    if (!cleanEmail || resending) return;

    setResending(true);
    setResendRateLimit(false);

    const supabase = getRecoverySupabaseClient();
    try {
      if (supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
        if (isRateLimitAuthError(error)) {
          setResendRateLimit(true);
          return;
        }
      }
      // D-9: siempre mostrar el mismo mensaje de confirmación, exista o no la cuenta
      setResendSent(true);
    } catch {
      setResendSent(true);
    } finally {
      setResending(false);
    }
  };

  /* ========================================================================
   * Pantalla 1 · Continuar
   * ======================================================================== */
  if (pantalla === 'continuar') {
    return (
      <div className="space-y-5 text-center">
        <div className="w-14 h-14 rounded-2xl bg-poppins-softbox text-poppins-brandred flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
          >
            Restablece tu contraseña
          </h1>
          <p className="text-sm text-poppins-muted leading-relaxed">
            Recibimos una solicitud para cambiar la contraseña de tu cuenta Poppins. Pulsa el botón
            para crear una nueva.
          </p>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={verifying}
          className="w-full h-[52px] rounded-[12px] bg-poppins-brandred text-white font-semibold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-70"
        >
          {verifying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Verificando…</span>
            </>
          ) : (
            <>
              <span>Continuar</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>

        <div className="bg-poppins-softbox rounded-[12px] px-4 py-3 flex items-center gap-2.5 text-left text-xs text-poppins-ink">
          <Clock className="w-4 h-4 text-poppins-brandred flex-shrink-0" aria-hidden="true" />
          <span>Este enlace vence en 1 hora y solo funciona una vez.</span>
        </div>

        <p className="text-xs text-poppins-muted leading-relaxed pt-1">
          ¿No pediste este cambio? Cierra esta página. Tu contraseña sigue siendo la misma.
        </p>
      </div>
    );
  }

  /* ========================================================================
   * Pantalla 2 · Nueva contraseña
   * ======================================================================== */
  if (pantalla === 'formulario') {
    const rules = [
      { label: 'Al menos 8 caracteres', met: validation.hasMinLength },
      { label: 'Incluye letras y números', met: validation.hasLettersAndNumbers },
      { label: 'Las dos contraseñas coinciden', met: validation.matches },
    ];

    return (
      <div className="space-y-5">
        <div className="space-y-1.5 text-center md:text-left">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
          >
            Crea tu nueva contraseña
          </h1>
          {maskedEmail && (
            <p className="text-sm text-poppins-muted">
              Para la cuenta <span className="font-medium text-poppins-ink">{maskedEmail}</span>
            </p>
          )}
        </div>

        {networkError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-[12px] bg-poppins-errorbg text-poppins-erroricon px-4 py-3 text-xs font-medium"
          >
            {networkError}
          </div>
        )}

        <form onSubmit={handleSavePassword} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="block text-xs font-semibold text-poppins-ink">
              Nueva contraseña
            </label>
            <div className="relative flex items-center">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldError(null);
                  setNetworkError(null);
                }}
                autoComplete="new-password"
                className="w-full h-[50px] pl-4 pr-12 rounded-[12px] border border-poppins-inputborder text-sm text-poppins-ink bg-white outline-none transition-all focus:border-poppins-brandred focus:ring-4 focus:ring-poppins-brandred/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-poppins-muted hover:text-poppins-ink rounded-lg"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirm-password" className="block text-xs font-semibold text-poppins-ink">
              Repite la contraseña
            </label>
            <div className="relative flex items-center">
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFieldError(null);
                  setNetworkError(null);
                }}
                autoComplete="new-password"
                className="w-full h-[50px] pl-4 pr-12 rounded-[12px] border border-poppins-inputborder text-sm text-poppins-ink bg-white outline-none transition-all focus:border-poppins-brandred focus:ring-4 focus:ring-poppins-brandred/10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-poppins-muted hover:text-poppins-ink rounded-lg"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {fieldError && (
            <p role="alert" aria-live="polite" className="text-xs font-medium text-poppins-erroricon">
              {fieldError}
            </p>
          )}

          {/* Lista de reglas en vivo */}
          <ul className="space-y-2 pt-1" aria-label="Requisitos de contraseña">
            {rules.map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-2.5 text-xs ${
                  rule.met ? 'text-poppins-successtext font-medium' : 'text-poppins-muted'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                    rule.met
                      ? 'bg-poppins-successbg text-poppins-successicon'
                      : 'border border-poppins-inputborder bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {rule.met && <Check className="w-3 h-3" />}
                </span>
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>

          <button
            type="submit"
            disabled={!validation.isValid || saving}
            className={`w-full h-[52px] rounded-[12px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
              validation.isValid && !saving
                ? 'bg-poppins-brandred text-white hover:opacity-95'
                : 'bg-poppins-disabled text-poppins-muted cursor-not-allowed'
            }`}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Guardando…</span>
              </>
            ) : (
              <span>Guardar contraseña</span>
            )}
          </button>
        </form>

        <p className="hidden md:block text-xs text-poppins-muted text-center leading-relaxed pt-1">
          ¿No pediste este cambio? Cierra esta página. Tu contraseña sigue siendo la misma.
        </p>
      </div>
    );
  }

  /* ========================================================================
   * Pantalla 3a · Listo, hogar y personal (o rol desconocido)
   * ======================================================================== */
  if (pantalla === 'listoApp') {
    return (
      <div className="space-y-5 text-center">
        <div className="w-14 h-14 rounded-full bg-poppins-successbg text-poppins-successicon flex items-center justify-center mx-auto">
          <Check className="w-7 h-7" aria-hidden="true" />
        </div>

        {destination.badgeLabel && (
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-poppins-softbox text-poppins-brandred">
              {destination.badgeLabel}
            </span>
          </div>
        )}

        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
        >
          ¡Listo! Tu contraseña cambió
        </h1>

        {/* Vista teléfono (< 768px) */}
        <div className="space-y-4 md:hidden">
          <p className="text-sm text-poppins-muted leading-relaxed">
            Ya puedes iniciar sesión en la app Poppins con tu nueva contraseña.
          </p>

          <a
            href="poppins://iniciar-sesion"
            className="w-full h-[52px] rounded-[12px] bg-poppins-brandred text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95"
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>Abrir la app Poppins</span>
          </a>

          <p className="text-xs text-poppins-muted leading-relaxed">
            ¿La app no se abrió? Búscala en tu teléfono e inicia sesión. Ya puedes cerrar esta
            página.
          </p>
        </div>

        {/* Vista computadora (>= 768px) */}
        <div className="hidden md:block space-y-4">
          <p className="text-sm text-poppins-muted leading-relaxed">
            Ahora abre la app Poppins en tu teléfono e inicia sesión con tu nueva contraseña.
          </p>

          <div className="bg-poppins-softbox rounded-[12px] px-4 py-3.5 flex items-start gap-3 text-left text-xs text-poppins-ink leading-relaxed">
            <Smartphone
              className="w-4 h-4 text-poppins-brandred flex-shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              <strong>Desde tu teléfono:</strong> abre Poppins, escribe tu correo y tu nueva
              contraseña.
            </span>
          </div>

          <p className="text-xs text-poppins-muted">Ya puedes cerrar esta página.</p>
        </div>
      </div>
    );
  }

  /* ========================================================================
   * Pantalla 3b · Listo, empresa y administrador
   * ======================================================================== */
  if (pantalla === 'listoPortal') {
    const portalHref = destination.portalPath ?? '/empresa/login';
    return (
      <div className="space-y-5 text-center">
        <div className="w-14 h-14 rounded-full bg-poppins-successbg text-poppins-successicon flex items-center justify-center mx-auto">
          <Check className="w-7 h-7" aria-hidden="true" />
        </div>

        {destination.badgeLabel && (
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-poppins-winedark text-white">
              {destination.badgeLabel}
            </span>
          </div>
        )}

        <div className="space-y-2">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
          >
            ¡Listo! Tu contraseña cambió
          </h1>
          <p className="text-sm text-poppins-muted leading-relaxed">
            Ya puedes entrar al portal de Poppins con tu nueva contraseña.
          </p>
        </div>

        <Link
          to={portalHref}
          className="w-full h-[52px] rounded-[12px] bg-poppins-brandred text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95"
        >
          <span>Ir al portal</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>

        <p className="text-xs text-poppins-muted leading-relaxed">
          Usa tu nueva contraseña también en la próxima entrada desde otra computadora. Ya puedes
          cerrar esta página.
        </p>
      </div>
    );
  }

  /* ========================================================================
   * Pantalla Error · Enlace vencido o usado
   * ======================================================================== */
  return (
    <div className="space-y-5 text-center">
      <div className="w-14 h-14 rounded-2xl bg-poppins-errorbg text-poppins-erroricon flex items-center justify-center mx-auto">
        <Unlink className="w-6 h-6" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[24px] md:text-[26px] font-bold text-poppins-winedark leading-tight outline-none"
        >
          Este enlace ya no funciona
        </h1>
        <p className="text-sm text-poppins-muted leading-relaxed">
          Puede que haya vencido o que ya se haya usado. Escribe tu correo y te enviamos uno nuevo.
        </p>
      </div>

      {resendSent ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[12px] bg-poppins-successbg text-poppins-successtext px-4 py-4 text-xs leading-relaxed text-left font-medium"
        >
          {ACCOUNT_TEXTS.resetEmailSent}
        </div>
      ) : (
        <form onSubmit={handleResendLink} className="space-y-3.5 text-left">
          <div className="space-y-1.5">
            <label htmlFor="error-email" className="block text-xs font-semibold text-poppins-ink">
              Correo electrónico
            </label>
            <div className="relative flex items-center">
              <Mail
                className="w-4 h-4 text-poppins-muted absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="error-email"
                type="email"
                required
                value={resendEmail}
                onChange={(e) => {
                  setResendEmail(e.target.value);
                  setResendRateLimit(false);
                }}
                placeholder="tucorreo@ejemplo.com"
                autoComplete="email"
                className="w-full h-[50px] pl-10 pr-4 rounded-[12px] border border-poppins-inputborder text-sm text-poppins-ink bg-white outline-none transition-all focus:border-poppins-brandred focus:ring-4 focus:ring-poppins-brandred/10"
              />
            </div>
          </div>

          {resendRateLimit && (
            <p role="alert" aria-live="polite" className="text-xs font-medium text-poppins-erroricon">
              {ACCOUNT_TEXTS.rateLimit}
            </p>
          )}

          <button
            type="submit"
            disabled={resending || !resendEmail.trim()}
            className="w-full h-[52px] rounded-[12px] bg-poppins-brandred text-white font-semibold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:bg-poppins-disabled disabled:text-poppins-muted disabled:cursor-not-allowed"
          >
            {resending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Enviando…</span>
              </>
            ) : (
              <span>Enviar un enlace nuevo</span>
            )}
          </button>
        </form>
      )}

      <p className="text-xs text-poppins-muted leading-relaxed">
        Abre siempre el enlace más reciente que te enviemos. Los anteriores dejan de funcionar.
      </p>
    </div>
  );
};

export default ResetPasswordView;
