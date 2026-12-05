import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import imagotipoDark from '@/assets/brand/poppins-imagotipo-dark.png';
import './landing.css';

export interface LandingRoutes {
  register?: string | null;
  login?: string | null;
  terms?: string | null;
  privacy?: string | null;
  appStore?: string | null;
  playStore?: string | null;
}

export interface LandingPageProps {
  routes?: LandingRoutes;
  intro?: 'once' | 'always' | 'never';
  scrollOffset?: number;
  onReady?: () => void;
}

const DEFAULT_ROUTES: Required<LandingRoutes> = {
  register: '/empresa/registro',
  login: '/empresa/login',
  terms: null,
  privacy: null,
  appStore: null,
  playStore: null,
};

const INTRO_SESSION_KEY = 'pp_landing_intro_seen';

const NAV_SECTIONS = [
  { id: 'servicios', label: 'Servicios' },
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'para-empresas', label: 'Para empresas' },
  { id: 'precios', label: 'Precios' },
  { id: 'preguntas', label: 'Preguntas' },
] as const;

const HERO_EXAMPLE_COMPANIES = [
  {
    id: 'cc',
    initials: 'CC',
    color: '#CE4257',
    name: 'Casa Clara',
    rating: '4.9',
    slot: 'Disponible 9:00 AM',
    price: 'RD$ 2,950',
  },
  {
    id: 'hp',
    initials: 'HP',
    color: '#720026',
    name: 'Hogar Pulcro',
    rating: '4.8',
    slot: 'Disponible 11:00 AM',
    price: 'RD$ 3,200',
  },
  {
    id: 'nb',
    initials: 'NB',
    color: '#FF9B54',
    name: 'Nube Blanca',
    rating: '4.7',
    slot: 'Disponible 2:00 PM',
    price: 'RD$ 2,800',
  },
] as const;

const SERVICE_CATEGORIES = [
  {
    id: 'express',
    name: 'Limpieza Express',
    duration: '2 horas aprox.',
    priceRef: 1650,
    summary: 'Mantenimiento rápido de sala, cocina, baños y superficies de uso diario.',
    bullets: ['Barrido, aspirado y trapeado', 'Desinfección de baños y cocina', 'Orden general de áreas comunes'],
  },
  {
    id: 'profunda',
    name: 'Limpieza Profunda',
    duration: '3 a 4 horas aprox.',
    priceRef: 2950,
    summary: 'Limpieza a detalle en cada espacio del hogar, ideal para jornadas quincenales o mensuales.',
    bullets: ['Cocina, gabinetes exteriores y electrodomésticos', 'Baños a fondo y ventanas interiores', 'Polvo en zócalos, puertas y habitaciones'],
  },
  {
    id: 'mudanza',
    name: 'Limpieza de Mudanza',
    duration: '4 a 5 horas aprox.',
    priceRef: 3800,
    summary: 'Preparación intensiva para propiedades vacías antes de entrar o al entregar una vivienda.',
    bullets: ['Pisos, clósets vacíos y marcos', 'Desengrase completo de cocina y lavadero', 'Listo para entrega o mudanza inmediata'],
  },
] as const;

const ESTIMATOR_ADDONS = [
  { id: 'horno', name: 'Interior de horno', price: 350 },
  { id: 'nevera', name: 'Interior de nevera', price: 400 },
  { id: 'ventanas', name: 'Ventanales extra', price: 450 },
] as const;

const FAQ_ITEMS = [
  {
    q: '¿Cómo verifican a las empresas y al personal de limpieza?',
    a: 'Cada empresa aliada pasa por una certificación documental (RNC, póliza y representante legal) y cada especialista cuenta con validación de cédula y antecedentes penales antes de poder recibir asignaciones.',
  },
  {
    q: '¿Cuándo se realiza el cobro y qué incluye el precio?',
    a: 'Antes de confirmar tu reserva ves el desglose completo: subtotal del servicio, adicionales elegidos e ITBIS (18 %). No hay cargos sorpresa al finalizar.',
  },
  {
    q: '¿Qué pasa si necesito cancelar o reprogramar?',
    a: 'Puedes gestionar tu reserva directamente desde la app siguiendo la política de cancelación transparente publicada antes de pagar.',
  },
  {
    q: '¿En qué zonas operan actualmente?',
    a: 'Iniciamos operaciones para hogares en el Distrito Nacional y el Gran Santo Domingo, ampliando cobertura conforme se certifican nuevas empresas.',
  },
  {
    q: 'Tengo una empresa de limpieza residencial, ¿cómo me registro?',
    a: 'Pulsa "Registrar mi empresa" para enviar los datos de tu empresa y tus documentos de certificación. El equipo de Poppins revisará tu solicitud y te avisará por correo.',
  },
] as const;

function shouldPlayIntro(mode: 'once' | 'always' | 'never'): boolean {
  if (mode === 'never') return false;
  if (typeof window === 'undefined') return false;
  if (window.location.hash) return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  if (mode === 'always') return true;
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}

export const LandingPage: React.FC<LandingPageProps> = ({
  routes,
  intro = 'once',
  scrollOffset = 88,
  onReady,
}) => {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const mergedRoutes: Required<LandingRoutes> = { ...DEFAULT_ROUTES, ...routes };

  const [showIntro, setShowIntro] = useState<boolean>(() => shouldPlayIntro(intro));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>('servicios');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedHeroCompany, setSelectedHeroCompany] = useState<string>('cc');
  const [panelTab, setPanelTab] = useState<'reservas' | 'personal' | 'pagos'>('reservas');
  const [selectedCategory, setSelectedCategory] = useState<'express' | 'profunda' | 'mudanza'>('profunda');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['horno']);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [notice, setNotice] = useState<string | null>(null);

  const dismissIntro = () => {
    setShowIntro(false);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    onReady?.();
  };

  // Animación de pincelada en canvas para la intro (~2.6s), saltable con clic / Esc / Enter / Espacio
  useLayoutEffect(() => {
    if (!showIntro) {
      onReady?.();
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d') ?? null;
    let rafId = 0;
    const start = performance.now();
    const duration = 2400;

    if (canvas && ctx) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const draw = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const grad = ctx.createLinearGradient(0, canvas.height * 0.65, canvas.width * t, canvas.height * 0.35);
        grad.addColorStop(0, 'rgba(79, 0, 11, 0)');
        grad.addColorStop(0.5, 'rgba(114, 0, 38, 0.55)');
        grad.addColorStop(1, 'rgba(255, 127, 81, 0.35)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(48, canvas.height * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-40, canvas.height * 0.68);
        ctx.quadraticCurveTo(
          canvas.width * 0.45,
          canvas.height * 0.42,
          canvas.width * t + 40,
          canvas.height * 0.32
        );
        ctx.stroke();

        if (t < 1) {
          rafId = requestAnimationFrame(draw);
        }
      };
      rafId = requestAnimationFrame(draw);
    }

    const timer = window.setTimeout(dismissIntro, 2600);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismissIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showIntro]);

  // Progreso de scroll + scrollspy
  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      setScrollProgress(progress);

      for (const sec of [...NAV_SECTIONS].reverse()) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= scrollOffset + 40) {
          setActiveSection(sec.id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrollOffset]);

  const showTempNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((cur) => (cur === message ? null : cur));
    }, 3200);
  };

  const handleRouteAction = (routeKey: keyof LandingRoutes) => {
    const href = mergedRoutes[routeKey];
    const event = new CustomEvent('pp-landing:route', {
      bubbles: true,
      cancelable: true,
      detail: { route: routeKey, href },
    });
    const allowed = rootRef.current ? rootRef.current.dispatchEvent(event) : true;
    if (!allowed) return;

    if (!href) {
      if (routeKey === 'appStore' || routeKey === 'playStore') {
        showTempNotice('La app de Poppins llegará pronto a las tiendas oficiales.');
      } else {
        showTempNotice('Esta página legal se publicará pronto.');
      }
      return;
    }

    if (href.startsWith('http://') || href.startsWith('https://')) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(href);
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - scrollOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const activeCategory = SERVICE_CATEGORIES.find((c) => c.id === selectedCategory) ?? SERVICE_CATEGORIES[1];
  const addonsTotal = ESTIMATOR_ADDONS.filter((a) => selectedAddons.includes(a.id)).reduce(
    (sum, a) => sum + a.price,
    0
  );
  const refSubtotal = activeCategory.priceRef + addonsTotal;
  const refItbis = Math.round(refSubtotal * 0.18);
  const refTotal = refSubtotal + refItbis;

  return (
    <div ref={rootRef} className="pp-landing">
      {/* Barra de progreso */}
      <div className="pp-progress-bar" style={{ width: `${scrollProgress}%` }} aria-hidden="true" />

      {/* Intro de pincelada (respetando prefers-reduced-motion) */}
      {showIntro && (
        <div
          className="pp-intro-overlay"
          role="dialog"
          aria-label="Introducción de Poppins"
          onClick={dismissIntro}
        >
          <canvas ref={canvasRef} className="pp-intro-canvas" aria-hidden="true" />
          <img
            src={imagotipoDark}
            alt="Poppins"
            style={{ height: 52, width: 'auto', position: 'relative', zIndex: 2 }}
          />
          <button type="button" className="pp-intro-skip" onClick={dismissIntro}>
            Saltar intro (Esc)
          </button>
        </div>
      )}

      {/* Navbar flotante */}
      <div className="pp-nav-wrap">
        <nav className="pp-nav" aria-label="Navegación principal">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            style={{ display: 'inline-flex', alignItems: 'center' }}
          >
            <img src={imagotipoDark} alt="Poppins" style={{ height: 30, width: 'auto' }} />
          </a>

          <div className="pp-nav-links">
            {NAV_SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`pp-nav-link ${activeSection === s.id ? 'pp-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(s.id);
                }}
              >
                {s.label}
              </a>
            ))}
          </div>

          <div className="pp-nav-actions">
            <button
              type="button"
              data-route="register"
              className="pp-btn-company"
              onClick={() => handleRouteAction('register')}
            >
              <span>Soy una empresa</span>
              <span className="pp-btn-company-dot" aria-hidden="true">
                <ArrowUpRight size={14} />
              </span>
            </button>

            <button
              type="button"
              className="pp-btn-white"
              onClick={() => scrollToSection('descargar')}
            >
              Reservar limpieza
            </button>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-white rounded-full"
            style={{ display: undefined }}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>
      </div>

      {/* Menú móvil */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            inset: '78px 16px auto 16px',
            zIndex: 55,
            background: '#160b0f',
            border: '1px solid var(--pp-border-strong)',
            borderRadius: 20,
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {NAV_SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="pp-nav-link"
              style={{ padding: '8px 4px', fontSize: 14 }}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(s.id);
              }}
            >
              {s.label}
            </a>
          ))}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8, borderTop: '1px solid var(--pp-border)' }}>
            <button
              type="button"
              data-route="register"
              className="pp-btn-ghost"
              onClick={() => handleRouteAction('register')}
            >
              Soy una empresa →
            </button>
            <button
              type="button"
              className="pp-btn-white"
              onClick={() => scrollToSection('descargar')}
            >
              Reservar limpieza
            </button>
          </div>
        </div>
      )}

      {/* HERO */}
      <header id="inicio" className="pp-hero-bg" style={{ paddingTop: 132, paddingBottom: 72 }}>
        <div className="pp-container" style={{ textAlign: 'center' }}>
          <div className="pp-eyebrow pp-stagger-1">
            • LIMPIEZA RESIDENCIAL · SANTO DOMINGO
          </div>

          <h1
            className="pp-stagger-2"
            style={{
              marginTop: 22,
              fontSize: 'clamp(36px, 6vw, 66px)',
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
            }}
          >
            <span style={{ display: 'block', color: '#ffffff' }}>Tu hogar, impecable.</span>
            <span style={{ display: 'block', color: '#9e8d91' }}>Sin una sola llamada.</span>
          </h1>

          <p
            className="pp-stagger-3"
            style={{
              maxWidth: 560,
              margin: '22px auto 0',
              fontSize: 15.5,
              lineHeight: 1.65,
              color: '#c9b7bc',
            }}
          >
            Compara empresas de limpieza certificadas, reserva en minutos y sigue a tu personal en
            tiempo real. Ves el precio completo antes de pagar.
          </p>

          <div
            className="pp-stagger-4"
            style={{
              marginTop: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="pp-btn-white"
              style={{ padding: '13px 26px', fontSize: 14 }}
              onClick={() => scrollToSection('descargar')}
            >
              Reservar una limpieza
            </button>

            <button
              type="button"
              data-route="register"
              className="pp-btn-ghost"
              onClick={() => handleRouteAction('register')}
            >
              <span>Registrar mi empresa</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="pp-mono-meta pp-stagger-4" style={{ marginTop: 22 }}>
            IOS Y ANDROID &nbsp;|&nbsp; PAGO SEGURO &nbsp;|&nbsp; SOLO HOGARES
          </div>

          {/* Tarjeta visual destacada del Hero (igual a la captura) */}
          <div
            className="pp-stagger-4"
            style={{
              marginTop: 48,
              maxWidth: 880,
              marginLeft: 'auto',
              marginRight: 'auto',
              borderRadius: 28,
              border: '1px solid var(--pp-border)',
              background:
                'linear-gradient(125deg, rgba(28, 12, 17, 0.96) 0%, rgba(114, 0, 38, 0.35) 55%, rgba(42, 20, 26, 0.94) 100%)',
              padding: 24,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 24,
              textAlign: 'left',
              boxShadow: '0 28px 70px rgba(0, 0, 0, 0.55)',
            }}
          >
            {/* Panel izquierdo de comparación interactiva */}
            <div
              style={{
                background: 'rgba(14, 7, 10, 0.9)',
                border: '1px solid var(--pp-border)',
                borderRadius: 20,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Limpieza Profunda · Sábado</span>
                <span className="pp-example-tag">DATOS DE EJEMPLO</span>
              </div>

              {HERO_EXAMPLE_COMPANIES.map((co) => {
                const isSelected = selectedHeroCompany === co.id;
                return (
                  <button
                    key={co.id}
                    type="button"
                    onClick={() => setSelectedHeroCompany(co.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 12px',
                      borderRadius: 14,
                      background: isSelected ? 'rgba(114, 0, 38, 0.28)' : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${isSelected ? 'rgba(206, 66, 87, 0.65)' : 'rgba(255, 255, 255, 0.08)'}`,
                      color: '#fff',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: co.color,
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 700,
                          fontSize: 12,
                          color: '#fff',
                        }}
                      >
                        {co.initials}
                      </span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{co.name}</div>
                        <div style={{ fontSize: 11, color: '#b9a6ab' }}>
                          ★ {co.rating} · {co.slot}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{co.price}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => scrollToSection('precios')}
                style={{
                  marginTop: 4,
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(90deg, var(--pp-coral), var(--pp-tang))',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                Ver desglose transparente →
              </button>
            </div>

            {/* Panel derecho de seguimiento en tiempo real */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16, padding: '8px 4px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="pp-eyebrow">SEGUIMIENTO EN VIVO</span>
                <h2 style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.25 }}>
                  Empresas certificadas, personal verificado y precio cerrado.
                </h2>
                <p style={{ fontSize: 13.5, color: '#c4b2b7', lineHeight: 1.6 }}>
                  Cada especialista asignado cuenta con verificación de identidad aprobada. Recibes
                  avisos cuando sale en camino, inicia el servicio y completa la jornada.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="pp-card" style={{ padding: 14, borderRadius: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--pp-peach)', fontSize: 12, fontWeight: 600 }}>
                    <ShieldCheck size={15} /> Verificación
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--pp-muted)', marginTop: 4 }}>
                    Cédula y antecedentes aprobados antes de asignar.
                  </div>
                </div>
                <div className="pp-card" style={{ padding: 14, borderRadius: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--pp-peach)', fontSize: 12, fontWeight: 600 }}>
                    <Star size={15} /> Reputación real
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--pp-muted)', marginTop: 4 }}>
                    Solo hogares con servicio completado pueden reseñar.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* SERVICIOS */}
      <section id="servicios" className="pp-section">
        <div className="pp-container">
          <div className="pp-eyebrow">CATÁLOGO RESIDENCIAL</div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 700, marginTop: 10 }}>
            Tres servicios claros para tu hogar.
          </h2>
          <p style={{ color: 'var(--pp-muted)', fontSize: 14.5, maxWidth: 580, marginTop: 8 }}>
            Sin paquetes confusos. Elige la categoría que necesitas y compara las tarifas de empresas
            certificadas en tu zona.
          </p>

          <div
            style={{
              marginTop: 32,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
              gap: 18,
            }}
          >
            {SERVICE_CATEGORIES.map((srv) => (
              <div key={srv.id} className="pp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 600 }}>{srv.name}</span>
                  <span className="pp-mono-meta" style={{ color: 'var(--pp-peach)' }}>
                    {srv.duration}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--pp-muted)', lineHeight: 1.6, margin: 0 }}>
                  {srv.summary}
                </p>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {srv.bullets.map((b) => (
                    <li key={b} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#e5d8dc' }}>
                      <Check size={14} color="#FF9B54" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="pp-section" style={{ background: 'var(--pp-bg-elev)' }}>
        <div className="pp-container">
          <div className="pp-eyebrow">CÓMO FUNCIONA</div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 700, marginTop: 10 }}>
            Reserva en tres pasos simples.
          </h2>

          <div
            style={{
              marginTop: 32,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 18,
            }}
          >
            {[
              {
                step: '01',
                title: 'Elige servicio y horario',
                desc: 'Indica tu dirección en Santo Domingo, la categoría de limpieza y la franja que prefieras.',
              },
              {
                step: '02',
                title: 'Compara empresas certificadas',
                desc: 'Revisa calificación, disponibilidad y precio total con ITBIS incluido antes de pagar.',
              },
              {
                step: '03',
                title: 'Sigue tu servicio en vivo',
                desc: 'Conoce quién acudirá a tu hogar y recibe notificaciones de cada etapa hasta finalizar.',
              },
            ].map((item) => (
              <div key={item.step} className="pp-card">
                <div className="pp-mono-meta" style={{ color: 'var(--pp-peach)', fontSize: 12 }}>
                  PASO {item.step}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 600, marginTop: 10 }}>{item.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--pp-muted)', lineHeight: 1.6, marginTop: 8 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARA EMPRESAS (PANEL INTERACTIVO) */}
      <section id="para-empresas" className="pp-section">
        <div className="pp-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div className="pp-eyebrow">PARA EMPRESAS DE LIMPIEZA</div>
              <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 700, marginTop: 10 }}>
                Un portal diseñado para tu operación diaria.
              </h2>
            </div>
            <button
              type="button"
              data-route="register"
              className="pp-btn-white"
              onClick={() => handleRouteAction('register')}
            >
              <span>Unirme como empresa aliada</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="pp-card" style={{ marginTop: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(
                  [
                    ['reservas', 'Reservas confirmadas', Calendar],
                    ['personal', 'Personal verificado', Users],
                    ['pagos', 'Liquidaciones claras', Sparkles],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPanelTab(id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '8px 14px',
                      borderRadius: 999,
                      fontSize: 12.5,
                      fontWeight: 500,
                      cursor: 'pointer',
                      border: `1px solid ${panelTab === id ? 'var(--pp-coral)' : 'var(--pp-border)'}`,
                      background: panelTab === id ? 'rgba(114, 0, 38, 0.35)' : 'transparent',
                      color: panelTab === id ? '#fff' : 'var(--pp-muted)',
                    }}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <span className="pp-example-tag">VISTA ILUSTRATIVA · DATOS DE EJEMPLO</span>
            </div>

            {panelTab === 'reservas' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="pp-card" style={{ padding: 16 }}>
                  <div className="pp-mono-meta">RES-401 · PIANTINI</div>
                  <div style={{ fontWeight: 600, marginTop: 6 }}>Limpieza Profunda · 10:00 AM</div>
                  <div style={{ fontSize: 12, color: 'var(--pp-peach)', marginTop: 4 }}>Pago confirmado · Asignar especialista</div>
                </div>
                <div className="pp-card" style={{ padding: 16 }}>
                  <div className="pp-mono-meta">RES-402 · NACO</div>
                  <div style={{ fontWeight: 600, marginTop: 6 }}>Limpieza Express · 2:00 PM</div>
                  <div style={{ fontSize: 12, color: '#6ee7b7', marginTop: 4 }}>Especialista asignada · En camino</div>
                </div>
              </div>
            )}

            {panelTab === 'personal' && (
              <p style={{ fontSize: 13.5, color: '#d4c3c7', lineHeight: 1.65, margin: 0 }}>
                Registra a tu equipo con cédula y antecedentes penales desde el portal. Una vez
                aprobados por Poppins, podrás asignarlos a tus reservas confirmadas en un clic.
              </p>
            )}

            {panelTab === 'pagos' && (
              <p style={{ fontSize: 13.5, color: '#d4c3c7', lineHeight: 1.65, margin: 0 }}>
                Consulta el desglose exacto de cada servicio: subtotal, ITBIS (18 %), comisión de
                plataforma sobre subtotal y monto neto a liquidar, con exportación a CSV.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* PRECIOS EN VIVO (ESTIMADOR DE REFERENCIA) */}
      <section id="precios" className="pp-section" style={{ background: 'var(--pp-bg-elev)' }}>
        <div className="pp-container">
          <div className="pp-eyebrow">TRANSPARENCIA TOTAL</div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 700, marginTop: 10 }}>
            Ves el precio completo antes de pagar.
          </h2>

          <div
            style={{
              marginTop: 28,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 20,
            }}
          >
            <div className="pp-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>1. Tipo de limpieza</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {SERVICE_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCategory(c.id)}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 12,
                        fontSize: 12.5,
                        fontWeight: 500,
                        cursor: 'pointer',
                        border: `1px solid ${selectedCategory === c.id ? 'var(--pp-peach)' : 'var(--pp-border)'}`,
                        background: selectedCategory === c.id ? 'rgba(255, 155, 84, 0.14)' : 'transparent',
                        color: '#fff',
                      }}
                    >
                      {c.name.replace('Limpieza ', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>2. Adicionales opcionales</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ESTIMATOR_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: `1px solid ${checked ? 'rgba(255, 155, 84, 0.45)' : 'var(--pp-border)'}`,
                          cursor: 'pointer',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                          />
                          {addon.name}
                        </span>
                        <span className="pp-mono-meta" style={{ color: '#e5d8dc' }}>
                          +RD$ {addon.price.toLocaleString('es-DO')}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pp-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 15 }}>Resumen de referencia</span>
                  <span className="pp-example-tag">DATOS DE EJEMPLO</span>
                </div>

                <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--pp-muted)' }}>
                    <span>{activeCategory.name}</span>
                    <span>RD$ {activeCategory.priceRef.toLocaleString('es-DO')}</span>
                  </div>
                  {addonsTotal > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--pp-muted)' }}>
                      <span>Servicios adicionales</span>
                      <span>RD$ {addonsTotal.toLocaleString('es-DO')}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--pp-muted)' }}>
                    <span>Subtotal</span>
                    <span>RD$ {refSubtotal.toLocaleString('es-DO')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--pp-muted)' }}>
                    <span>ITBIS (18 %)</span>
                    <span>RD$ {refItbis.toLocaleString('es-DO')}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      paddingTop: 12,
                      borderTop: '1px solid var(--pp-border)',
                      fontSize: 18,
                      fontWeight: 700,
                    }}
                  >
                    <span>Total estimado</span>
                    <span style={{ color: 'var(--pp-peach)' }}>
                      RD$ {refTotal.toLocaleString('es-DO')}
                    </span>
                  </div>
                </div>
              </div>

              <p style={{ fontSize: 11.5, color: 'var(--pp-muted)', margin: 0 }}>
                Tarifas ilustrativas. Cada empresa certificada define su propio precio por categoría
                en la app de Poppins.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PREGUNTAS FRECUENTES */}
      <section id="preguntas" className="pp-section">
        <div className="pp-container" style={{ maxWidth: 820 }}>
          <div className="pp-eyebrow">PREGUNTAS FRECUENTES</div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 700, marginTop: 10 }}>
            Respuestas claras antes de reservar.
          </h2>

          <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="pp-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '18px 22px',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      font: 'inherit',
                      fontSize: 14.5,
                      fontWeight: 600,
                      textAlign: 'left',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 180ms ease',
                        color: 'var(--pp-peach)',
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 22px 18px', fontSize: 13.5, color: 'var(--pp-muted)', lineHeight: 1.65 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section id="descargar" className="pp-section" style={{ background: 'linear-gradient(180deg, #160a0e, #0c0608)' }}>
        <div className="pp-container" style={{ textAlign: 'center', maxWidth: 740 }}>
          <div className="pp-eyebrow">EMPIEZA HOY</div>
          <h2 style={{ fontSize: 'clamp(28px, 4.5vw, 44px)', fontWeight: 700, marginTop: 12 }}>
            Limpieza confiable para tu hogar, sin llamadas.
          </h2>
          <p style={{ color: 'var(--pp-muted)', fontSize: 14.5, marginTop: 12 }}>
            Descarga la app móvil para reservar en minutos o registra tu empresa aliada en el portal web.
          </p>

          <div style={{ marginTop: 28, display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              data-route="appStore"
              className="pp-btn-white"
              onClick={() => handleRouteAction('appStore')}
            >
              <Smartphone size={15} />
              <span>App Store</span>
            </button>
            <button
              type="button"
              data-route="playStore"
              className="pp-btn-white"
              onClick={() => handleRouteAction('playStore')}
            >
              <Smartphone size={15} />
              <span>Google Play</span>
            </button>
            <button
              type="button"
              data-route="register"
              className="pp-btn-ghost"
              onClick={() => handleRouteAction('register')}
            >
              <span>Registrar mi empresa</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid var(--pp-border)', padding: '36px 0' }}>
        <div
          className="pp-container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img src={imagotipoDark} alt="Poppins" style={{ height: 26, width: 'auto' }} />
            <span className="pp-mono-meta">poppinsrd.com · Santo Domingo</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', fontSize: 12.5 }}>
            <button
              type="button"
              data-route="login"
              onClick={() => handleRouteAction('login')}
              style={{ background: 'none', border: 'none', color: '#fff', fontWeight: 500, cursor: 'pointer' }}
            >
              Ingresar al portal
            </button>
            <button
              type="button"
              data-route="register"
              onClick={() => handleRouteAction('register')}
              style={{ background: 'none', border: 'none', color: 'var(--pp-peach)', fontWeight: 500, cursor: 'pointer' }}
            >
              Registrar empresa
            </button>
            <button
              type="button"
              data-route="terms"
              onClick={() => handleRouteAction('terms')}
              style={{ background: 'none', border: 'none', color: 'var(--pp-muted)', cursor: 'pointer' }}
            >
              Términos
            </button>
            <button
              type="button"
              data-route="privacy"
              onClick={() => handleRouteAction('privacy')}
              style={{ background: 'none', border: 'none', color: 'var(--pp-muted)', cursor: 'pointer' }}
            >
              Privacidad
            </button>
          </div>
        </div>
      </footer>

      {notice && (
        <div role="status" aria-live="polite" className="pp-notice-toast">
          {notice}
        </div>
      )}
    </div>
  );
};

export default LandingPage;
