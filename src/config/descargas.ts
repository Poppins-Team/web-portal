/**
 * Descarga de la app móvil desde la landing (ORDEN-ALAN-WEB-4, X8).
 *
 * Android: APK piloto. El enlace lo entrega Randy y se configura en `VITE_APK_ANDROID_URL` (Vercel →
 * Environment Variables; Vite lo incrusta al compilar). Solo se acepta https; si falta o no es válido,
 * el botón muestra el aviso "disponible pronto" en lugar de un enlace roto.
 * iOS: todavía no hay app; la landing muestra "Próximamente" sin enlace.
 */
export function urlApk(valor: string | undefined): string | null {
  const limpio = (valor ?? '').trim();
  if (!limpio) return null;
  try {
    return new URL(limpio).protocol === 'https:' ? limpio : null;
  } catch {
    return null;
  }
}

export const URL_APK_ANDROID = urlApk(import.meta.env.VITE_APK_ANDROID_URL);
