import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LandingPage } from '@/features/landing';

function renderLanding(extra?: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage intro="never" />} />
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

  it('marca como "Datos de ejemplo" el contenido ilustrativo', () => {
    renderLanding();
    expect(screen.getAllByText('Datos de ejemplo').length).toBeGreaterThan(0);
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

  it('muestra aviso cuando terms o appStore no tienen ruta', () => {
    renderLanding();
    fireEvent.click(screen.getByRole('link', { name: /Términos de uso/i }));
    expect(screen.getByText(/se publicarán pronto/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: /Descargar para iOS/i }));
    expect(screen.getByText(/llegará pronto a la App Store/i)).toBeInTheDocument();
  });
});
