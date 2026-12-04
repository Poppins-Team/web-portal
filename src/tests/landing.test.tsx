import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LandingPage } from '@/features/landing';

describe('Poppins Landing Comercial ("/")', () => {
  it('renderiza el hero, el navbar, las empresas ilustrativas y las 3 categorías residenciales', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage intro="never" />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Tu hogar, impecable.')).toBeInTheDocument();
    expect(screen.getByText('Sin una sola llamada.')).toBeInTheDocument();
    expect(screen.getByText('Casa Clara')).toBeInTheDocument();
    expect(screen.getByText('Hogar Pulcro')).toBeInTheDocument();
    expect(screen.getByText('Nube Blanca')).toBeInTheDocument();
    expect(screen.getAllByText('Limpieza Express').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Limpieza Profunda').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Limpieza de Mudanza').length).toBeGreaterThan(0);
  });

  it('navega a /empresa/registro y /empresa/login mediante data-route y emite pp-landing:route', () => {
    const routeSpy = vi.fn();
    window.addEventListener('pp-landing:route', routeSpy);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage intro="never" />} />
          <Route path="/empresa/registro" element={<div>REGISTRO_OK</div>} />
          <Route path="/empresa/login" element={<div>LOGIN_OK</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Registrar mi empresa/i })[0]);
    expect(screen.getByText('REGISTRO_OK')).toBeInTheDocument();
    expect(routeSpy).toHaveBeenCalled();
    unmount();

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage intro="never" />} />
          <Route path="/empresa/login" element={<div>LOGIN_OK</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar al portal' }));
    expect(screen.getByText('LOGIN_OK')).toBeInTheDocument();
    window.removeEventListener('pp-landing:route', routeSpy);
  });

  it('muestra aviso cuando terms o appStore son null', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage intro="never" />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Términos' }));
    expect(screen.getByText(/se publicará pronto/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /App Store/i }));
    expect(screen.getByText(/llegará pronto/i)).toBeInTheDocument();
  });
});
