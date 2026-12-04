/**
 * Reglas de contraseña, enmascarado de correo y mapeo de errores (ORDEN-ALAN-WEB-1).
 * Todos los textos cumplen exactamente el Anexo A.
 */

export interface PasswordValidation {
  hasMinLength: boolean;
  hasLettersAndNumbers: boolean;
  matches: boolean;
  isValid: boolean;
}

export function validatePasswordRules(password: string, confirm: string): PasswordValidation {
  const hasMinLength = password.length >= 8;
  const hasLettersAndNumbers = /[A-Za-z]/.test(password) && /\d/.test(password);
  const matches = password.length > 0 && password === confirm;
  return {
    hasMinLength,
    hasLettersAndNumbers,
    matches,
    isValid: hasMinLength && hasLettersAndNumbers && matches,
  };
}

/**
 * D-8: 2 primeras letras del correo, `•••••` y el dominio (ej. `ra•••••@gmail.com`).
 */
export function maskEmail(email?: string | null): string {
  if (!email || !email.includes('@')) return '';
  const [local, domain] = email.split('@');
  const prefix = local.slice(0, 2);
  return `${prefix}•••••@${domain}`;
}

export const ACCOUNT_TEXTS = {
  weakPassword: 'Usa al menos 8 caracteres, con letras y números.',
  samePassword: 'La nueva contraseña debe ser distinta a la anterior.',
  networkError: 'No pudimos conectar. Revisa tu internet e inténtalo de nuevo.',
  rateLimit: 'Ya pedimos varios enlaces. Espera unos minutos y vuelve a intentarlo.',
  resetEmailSent:
    'Si hay una cuenta Poppins con ese correo, te llegará un enlace nuevo en unos minutos. Revisa también la carpeta de spam.',
} as const;

export function isRateLimitAuthError(error: { code?: string; status?: number; message?: string } | null): boolean {
  if (!error) return false;
  if (error.status === 429) return true;
  const code = (error.code || '').toLowerCase();
  const msg = (error.message || '').toLowerCase();
  return (
    code.includes('rate_limit') ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    msg.includes('rate limit')
  );
}

export function isExpiredOrSessionError(error: { code?: string; status?: number } | null): boolean {
  if (!error) return false;
  const code = (error.code || '').toLowerCase();
  return (
    code === 'otp_expired' ||
    code === 'session_expired' ||
    code === 'session_not_found' ||
    code === 'invalid_jwt' ||
    error.status === 401
  );
}

export interface RoleDestination {
  screen: 'listoApp' | 'listoPortal';
  badgeLabel: string | null;
  portalPath: '/empresa/login' | '/admin/login' | null;
}

/**
 * D-6: Mapeo exacto de `app_metadata.rol` a pantalla de éxito y etiqueta.
 */
export function resolveRoleDestination(rol?: string | null): RoleDestination {
  switch (rol) {
    case 'hogar':
      return { screen: 'listoApp', badgeLabel: 'Cuenta de hogar', portalPath: null };
    case 'personal':
      return { screen: 'listoApp', badgeLabel: 'Cuenta de personal', portalPath: null };
    case 'responsable':
      return { screen: 'listoPortal', badgeLabel: 'Cuenta de empresa', portalPath: '/empresa/login' };
    case 'administrador':
      return { screen: 'listoPortal', badgeLabel: 'Cuenta de administrador', portalPath: '/admin/login' };
    default:
      return { screen: 'listoApp', badgeLabel: null, portalPath: null };
  }
}
