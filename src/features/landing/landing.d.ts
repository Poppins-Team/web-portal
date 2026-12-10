export interface LandingRoutes {
  /** Registro de empresas. Por defecto '/empresa/registro' */
  register?: string | null;
  /** Login del portal de empresas. Por defecto '/empresa/login' */
  login?: string | null;
  /** Páginas legales y tiendas: si son null, el clic muestra un aviso "pronto" */
  terms?: string | null;
  privacy?: string | null;
  appStore?: string | null;
  /** Descarga de la app de Android: por ahora, el APK piloto (`VITE_APK_ANDROID_URL`). */
  playStore?: string | null;
}

export interface LandingOptions {
  routes?: LandingRoutes;
  /** Navegación interna (React Router). Si no se pasa, los enlaces navegan normal con href. */
  navigate?: (path: string) => void;
  /** 'once' (por defecto): una vez por sesión · 'always' · 'never' */
  intro?: 'once' | 'always' | 'never';
  /** Clave de sessionStorage para recordar que la intro ya se vio */
  introKey?: string;
  /** Px a restar al hacer scroll a un ancla (si el portal tiene una barra fija propia) */
  scrollOffset?: number;
  /** Se llama cuando termina la intro y arranca la entrada del hero */
  onReady?: () => void;
}

/** Inicializa interacciones, animaciones e intro. Devuelve la función de limpieza. */
export function initLanding(root: HTMLElement, options?: LandingOptions): () => void;

/** ¿Se va a reproducir la intro? Úsalo en el primer render para pintar la clase `is-intro` sin parpadeo. */
export function shouldPlayIntro(options?: LandingOptions): boolean;
