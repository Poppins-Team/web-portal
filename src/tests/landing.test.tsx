import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LandingPage, type LandingRoutes } from '@/features/landing';
import { urlApk } from '@/config/descargas';

function renderLanding(extra?: React.ReactNode, routes?: LandingRoutes) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage intro="never" routes={routes} />} />
        {extra}
      </Routes>
    </MemoryRouter>
  );
}

describe('Poppins Landing Comercial ("/")', () => {
  it('renderiza el hero y las 3 categorías residenciales', () => {
    renderLanding();
    expect(screen.getByText('Tu hogar, impecable.')).toBeInTheDocument();
    expect(screen.getByText('Sin una sola llamada.')).toBeInTheDocument();
    expect(screen.getAllByText('Limpieza Express').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Limpieza Profunda').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Limpieza por Mudanza').length).toBeGreaterThan(0);
  });

  it('marca como "Datos de ejemplo" el contenido ilustrativo y como "Precios de ejemplo" las tarifas', () => {
    renderLanding();
    expect(screen.getAllByText('Datos de ejemplo').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Precios de ejemplo')).toHaveLength(2);
  });

  it('navega a /empresa/registro y /empresa/login mediante data-route y emite pp-landing:route', () => {
    const routeSpy = vi.fn();
    window.addEventListener('pp-landing:route', routeSpy);

    const first = renderLanding(<Route path="/empresa/registro" element={<div>REGISTRO_OK</div>} />);
    fireEvent.click(screen.getAllByRole('link', { name: /Registrar mi empresa/i })[0]);
    expect(screen.getByText('REGISTRO_OK')).toBeInTheDocument();
    expect(routeSpy).toHaveBeenCalled();
    first.unmount();

    renderLanding(<Route path="/empresa/login" element={<div>LOGIN_OK</div>} />);
    fireEvent.click(screen.getByRole('link', { name: /Ingresar al portal/i }));
    expect(screen.getByText('LOGIN_OK')).toBeInTheDocument();
    window.removeEventListener('pp-landing:route', routeSpy);
  });

  it('"Soy una empresa" y "Únete como empresa" llevan al login; solo "Registrar mi empresa" y "Ir al registro" llevan al registro', () => {
    const routes = (
      <>
        <Route path="/empresa/registro" element={<div>REGISTRO_OK</div>} />
        <Route path="/empresa/login" element={<div>LOGIN_OK</div>} />
      </>
    );
    const r1 = renderLanding(routes);
    const soyLinks = Array.from(r1.container.querySelectorAll('a')).filter((a) => /Soy una empresa/i.test(a.textContent ?? ''));
    expect(soyLinks.length).toBe(3);
    soyLinks.forEach((a) => expect(a).toHaveAttribute('data-route', 'login'));
    expect(screen.getByRole('link', { name: /Únete como empresa/i })).toHaveAttribute('data-route', 'login');
    screen.getAllByRole('link', { name: /Registrar mi empresa/i }).forEach((a) => expect(a).toHaveAttribute('data-route', 'register'));
    r1.unmount();

    renderLanding(routes);
    fireEvent.click(screen.getAllByRole('link', { name: /Soy una empresa/i })[0]);
    expect(screen.getByText('LOGIN_OK')).toBeInTheDocument();
    expect(screen.queryByText('REGISTRO_OK')).not.toBeInTheDocument();
  });

  it('muestra aviso cuando terms no tiene ruta', () => {
    renderLanding();
    fireEvent.click(screen.getByRole('link', { name: /Términos de uso/i }));
    expect(screen.getByText(/se publicarán pronto/i)).toBeInTheDocument();
  });

  it('PW-53 · iOS dice "Próximamente" sin enlace y Android descarga el APK piloto', () => {
    const r1 = renderLanding();
    expect(screen.getByText('iOS · Próximamente').tagName).toBe('SPAN');
    expect(screen.queryByRole('link', { name: /Próximamente|App Store/ })).not.toBeInTheDocument();
    // Sin VITE_APK_ANDROID_URL, el botón avisa en lugar de llevar a un enlace roto.
    fireEvent.click(screen.getByRole('link', { name: /Descargar para Android/i }));
    expect(screen.getByText(/APK de Android estará disponible pronto/i)).toBeInTheDocument();
    r1.unmount();

    renderLanding(undefined, { playStore: 'https://descargas.poppins.do/poppins-piloto.apk' });
    expect(screen.getByRole('link', { name: /Descargar para Android/i })).toHaveAttribute('href', 'https://descargas.poppins.do/poppins-piloto.apk');
  });

  it('PW-53 · el enlace del APK solo se acepta con https', () => {
    expect(urlApk('https://descargas.poppins.do/app.apk')).toBe('https://descargas.poppins.do/app.apk');
    expect(urlApk('http://descargas.poppins.do/app.apk')).toBeNull();
    expect(urlApk('  ')).toBeNull();
    expect(urlApk('no es una url')).toBeNull();
    expect(urlApk(undefined)).toBeNull();
  });
});
