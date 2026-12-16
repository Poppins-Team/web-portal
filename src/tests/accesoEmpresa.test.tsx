/**
 * M01 · Acceso de la empresa: inicio de sesión (V03), solicitud enviada (V06) y recuperar contraseña (V02).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginView } from '@/features/auth/LoginView';
import { RegistroEnviadoView } from '@/features/auth/RegistroEnviadoView';
import { RecoverPasswordView } from '@/features/account/RecoverPasswordView';
import { useAuthStore } from '@/store/authStore';

const resetPasswordForEmailMock = vi.fn();

vi.mock('@/lib/supabase', () => ({
  getRecoverySupabaseClient: () => ({ auth: { resetPasswordForEmail: resetPasswordForEmailMock } }),
  getSupabaseClient: () => null,
  getAccessToken: async () => null,
  refreshAccessToken: async () => null,
  signOutSupabase: async () => {},
}));

const loginMock = vi.fn();

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/empresa/login']}>
      <Routes>
        <Route path="/empresa/login" element={<LoginView />} />
        <Route path="/empresa/dashboard" element={<div>Panel de la empresa</div>} />
      </Routes>
    </MemoryRouter>
  );
}

const AVISO = 'Escribe tu correo y tu contraseña.';

describe('M01-V03 · Inicio de sesión de la empresa', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ login: loginMock } as Partial<ReturnType<typeof useAuthStore.getState>>);
  });

  it('con el correo o la contraseña vacíos o inválidos avisa y no llama a la API', () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByText(AVISO)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'sin-arroba' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Clave12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByText(AVISO)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('con datos válidos inicia sesión y entra al panel', async () => {
    loginMock.mockResolvedValue({ ok: true });
    renderLogin();
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: ' empresa@correo.do ' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Clave12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Panel de la empresa')).toBeInTheDocument();
    expect(loginMock).toHaveBeenCalledWith('empresa@correo.do', 'Clave12345');
  });

  it('muestra tal cual el error que devuelve la API (cuenta suspendida, empresa pendiente…)', async () => {
    loginMock.mockResolvedValue({ ok: false, error: 'Tu empresa está suspendida.' });
    renderLogin();
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'empresa@correo.do' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Clave12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Tu empresa está suspendida.')).toHaveClass('lerr');
  });

  it('el ojo muestra y oculta la contraseña (M01-A05)', () => {
    renderLogin();
    const campo = screen.getByLabelText('Contraseña');
    expect(campo).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo).toHaveAttribute('type', 'text');
  });

  it('los enlaces del formulario llevan a recuperar, registro y acceso administrativo', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute('href', '/cuenta/recuperar');
    expect(screen.getByRole('link', { name: 'Solicita tu alianza con Poppins.' })).toHaveAttribute('href', '/empresa/registro');
    expect(screen.getByRole('link', { name: 'Acceso administrativo' })).toHaveAttribute('href', '/admin/login');
  });
});

describe('M01-V06 · Solicitud enviada', () => {
  const renderEnviado = (state?: { idEmpresa: string }) =>
    render(
      <MemoryRouter initialEntries={[{ pathname: '/empresa/registro/enviado', state }]}>
        <RegistroEnviadoView />
      </MemoryRouter>
    );

  it('muestra el mensaje y el enlace para iniciar sesión', () => {
    renderEnviado();
    expect(screen.getByRole('heading', { name: 'Gracias por registrar tu empresa' })).toBeInTheDocument();
    expect(screen.getByText('Solicitud enviada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute('href', '/empresa/login');
    expect(screen.queryByText(/Número de expediente/)).not.toBeInTheDocument();
  });

  it('si llega desde el registro muestra el número de expediente', () => {
    renderEnviado({ idEmpresa: 'abc-123' });
    expect(screen.getByText('Número de expediente: abc-123')).toBeInTheDocument();
  });
});

describe('M01-V02 · Recuperar contraseña', () => {
  beforeEach(() => vi.clearAllMocks());
  const renderRecuperar = () =>
    render(
      <MemoryRouter>
        <RecoverPasswordView />
      </MemoryRouter>
    );

  it('tras enviar muestra el aviso y el formulario sigue visible', async () => {
    resetPasswordForEmailMock.mockResolvedValue({ error: null });
    renderRecuperar();
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@correo.do' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    expect(await screen.findByText('Si el correo tiene una cuenta, te llegará el enlace en unos minutos. Revisa también la carpeta de spam.')).toHaveClass('lok');
    expect(resetPasswordForEmailMock).toHaveBeenCalledWith('ana@correo.do');
    expect(screen.getByRole('button', { name: 'Enviar enlace' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '‹ Volver a iniciar sesión' })).toHaveAttribute('href', '/empresa/login');
  });

  it('con el límite de intentos de Supabase muestra el aviso de error', async () => {
    resetPasswordForEmailMock.mockResolvedValue({ error: { status: 429, code: 'over_email_send_rate_limit', message: 'rate limit' } });
    renderRecuperar();
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@correo.do' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await waitFor(() => expect(document.querySelector('.lerr')).not.toBeNull());
    expect(document.querySelector('.lok')).toBeNull();
  });
});
