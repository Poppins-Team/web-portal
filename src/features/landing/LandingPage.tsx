import { useLayoutEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html from './landing.html?raw';
import './landing.css';
import { initLanding, shouldPlayIntro, type LandingOptions } from './landing';
import { URL_APK_ANDROID } from '@/config/descargas';

export type LandingPageProps = Pick<LandingOptions, 'routes' | 'intro' | 'scrollOffset' | 'onReady'>;

/** Las imágenes viven en public/landing/. */
const ASSETS = `${import.meta.env.BASE_URL}landing/`;

export default function LandingPage({ routes, intro, scrollOffset, onReady }: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const navRef = useRef(navigate);
  navRef.current = navigate;

  const markup = useMemo(() => ({ __html: html.replace(/\{\{base\}\}/g, ASSETS) }), []);
  // Se decide en el primer render para que la intro cubra la página desde el primer frame
  const playIntro = useMemo(() => shouldPlayIntro({ intro }), [intro]);

  // useLayoutEffect: las clases de estado se aplican antes del primer pintado (sin parpadeo)
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    return initLanding(el, {
      // El botón de Android descarga el APK piloto; iOS no tiene enlace ("Próximamente").
      routes: { playStore: URL_APK_ANDROID, ...routes },
      intro,
      scrollOffset,
      onReady,
      navigate: (path) => navRef.current(path),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      id="top-landing"
      className={`pp-landing js${playIntro ? ' is-intro' : ''}`}
      dangerouslySetInnerHTML={markup}
    />
  );
}
