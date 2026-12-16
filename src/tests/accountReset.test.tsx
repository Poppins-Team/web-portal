import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CuentaLayout } from '@/features/account/CuentaLayout';
import { ResetPasswordView } from '@/features/account/ResetPasswordView';
import { RecoverPasswordView } from '@/features/account/RecoverPasswordView';
import { ACCOUNT_TEXTS, maskEmail, validatePasswordRules } from '@/features/account/passwordUtils';

const verifyOtpMock = vi.fn();
const updateUserMock = vi.fn();
const signOutMock = vi.fn();
const resetPasswordForEmailMock = vi.fn();

vi.mock('@/lib/supabase', () => ({
  getRecoverySupabaseClient: () => ({
    auth: {
      verifyOtp: verifyOtpMock,
      updateUser: updateUserMock,
      signOut: signOutMock,
      resetPasswordForEmail: resetPasswordForEmailMock,
    },
  }),
  getSupabaseClient: () => null,
  getAccessToken: async () => null,
  refreshAccessToken: async () => null,
  signOutSupabase: async () => {},
}));

function renderAccountRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/cuenta" element={<CuentaLayout />}>
          <Route path="restablecer" element={<ResetPasswordView />} />
          <Route path="recuperar" element={<RecoverPasswordView />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('ORDEN-ALAN-WEB-1 · Restablecimiento y recuperación de contraseña (W6)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signOutMock.mockResolvedValue({ error: null });
  });

  it('1. Al montar con token_hash y type=recovery NO llama a verifyOtp', () => {
    renderAccountRoute('/cuenta/restablecer?token_hash=tok123&type=recovery');
    expect(screen.getByRole('heading', { name: 'Restablece tu contraseña' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar/i })).toBeInTheDocument();
    expect(verifyOtpMock).not.toHaveBeenCalled();
  });

  it('2. Al pulsar "Continuar" llama a verifyOtp con token_hash y type=recovery, limpia URL y muestra formulario', async () => {
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    verifyOtpMock.mockResolvedValue({
      data: {
        session: { access_token: 'temp-token', user: { email: 'randy@gmail.com' } },
        user: { email: 'randy@gmail.com' },
      },
      error: null,
    });

    renderAccountRoute('/cuenta/restablecer?token_hash=tok123&type=recovery');
    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Crea tu nueva contraseña' })).toBeInTheDocument();
    });

    expect(verifyOtpMock).toHaveBeenCalledWith({ token_hash: 'tok123', type: 'recovery' });
    expect(replaceSpy).toHaveBeenCalledWith(null, '', '/cuenta/restablecer');
    expect(screen.getByText(maskEmail('randy@gmail.com'))).toBeInTheDocument();
    replaceSpy.mockRestore();
  });

  it('3. Sin token o con type distinto de recovery muestra pantalla de error sin llamar a Supabase', () => {
    const { unmount } = renderAccountRoute('/cuenta/restablecer');
    expect(screen.getByRole('heading', { name: 'Este enlace ya no funciona' })).toBeInTheDocument();
    expect(verifyOtpMock).not.toHaveBeenCalled();
    unmount();

    renderAccountRoute('/cuenta/restablecer?token_hash=tok123&type=signup');
    expect(screen.getByRole('heading', { name: 'Este enlace ya no funciona' })).toBeInTheDocument();
    expect(verifyOtpMock).not.toHaveBeenCalled();
  });

  it('4. Cuando verifyOtp devuelve error muestra la pantalla de error', async () => {
    verifyOtpMock.mockResolvedValue({
      data: { session: null, user: null },
      error: { code: 'otp_expired', message: 'Token has expired' },
    });

    renderAccountRoute('/cuenta/restablecer?token_hash=expired&type=recovery');
    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Este enlace ya no funciona' })).toBeInTheDocument();
    });
  });

  it('5. Valida las reglas de contraseña (7 chars, solo letras, solo números, no coincide, válida)', () => {
    expect(validatePasswordRules('abc1234', 'abc1234').isValid).toBe(false); // 7 chars
    expect(validatePasswordRules('abcdefgh', 'abcdefgh').isValid).toBe(false); // solo letras
    expect(validatePasswordRules('12345678', '12345678').isValid).toBe(false); // solo números
    expect(validatePasswordRules('Clave123', 'Clave124').isValid).toBe(false); // no coinciden
    expect(validatePasswordRules('Clave123', 'Clave123').isValid).toBe(true); // válida
  });

  it('6. Muestra los textos exactos del Anexo A para weak_password y same_password', async () => {
    verifyOtpMock.mockResolvedValue({
      data: { session: { access_token: 't' }, user: { email: 'user@poppins.do' } },
      error: null,
    });
    updateUserMock
      .mockResolvedValueOnce({ data: { user: null }, error: { code: 'weak_password' } })
      .mockResolvedValueOnce({ data: { user: null }, error: { code: 'same_password' } });

    renderAccountRoute('/cuenta/restablecer?token_hash=tok&type=recovery');
    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

    await waitFor(() => {
      expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument();
    });

    const passInput = screen.getByLabelText('Nueva contraseña');
    const confirmInput = screen.getByLabelText('Repite la contraseña');
    const submitBtn = screen.getByRole('button', { name: 'Guardar contraseña' });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(passInput, { target: { value: 'Poppins2026' } });
    fireEvent.change(confirmInput, { target: { value: 'Poppins2026' } });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText(ACCOUNT_TEXTS.weakPassword)).toBeInTheDocument();
    });

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText(ACCOUNT_TEXTS.samePassword)).toBeInTheDocument();
    });
  });

  it.each([
    { rol: 'hogar', badge: 'Cuenta de hogar', isPortal: false, href: 'poppins://iniciar-sesion' },
    { rol: 'personal', badge: 'Cuenta de personal', isPortal: false, href: 'poppins://iniciar-sesion' },
    { rol: 'responsable', badge: 'Cuenta de empresa', isPortal: true, href: '/empresa/login' },
    { rol: 'administrador', badge: 'Cuenta de administrador', isPortal: true, href: '/admin/login' },
    { rol: undefined, badge: null, isPortal: false, href: 'poppins://iniciar-sesion' },
  ])(
    '7. Éxito cierra sesiones globales (scope: global) y muestra pantalla correcta para rol "$rol"',
    async ({ rol, badge, isPortal, href }) => {
      verifyOtpMock.mockResolvedValue({
        data: { session: { access_token: 't' }, user: { email: 'test@poppins.do' } },
        error: null,
      });
      updateUserMock.mockResolvedValue({
        data: { user: { id: 'u-1', app_metadata: rol ? { rol } : {} } },
        error: null,
      });

      renderAccountRoute('/cuenta/restablecer?token_hash=tok&type=recovery');
      fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

      await waitFor(() => {
        expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
        target: { value: 'NuevaClave1' },
      });
      fireEvent.change(screen.getByLabelText('Repite la contraseña'), {
        target: { value: 'NuevaClave1' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: '¡Listo! Tu contraseña cambió' })
        ).toBeInTheDocument();
      });

      expect(signOutMock).toHaveBeenCalledWith({ scope: 'global' });

      if (badge) {
        expect(screen.getByText(badge)).toBeInTheDocument();
      }

      if (isPortal) {
        const portalLink = screen.getByRole('link', { name: /Ir al portal/i });
        expect(portalLink).toHaveAttribute('href', href);
      } else {
        const appLink = screen.getByRole('link', { name: /Abrir la app Poppins/i });
        expect(appLink).toHaveAttribute('href', href);
      }
    }
  );

  it('8. /cuenta/recuperar muestra el mismo mensaje con éxito y con error normal, y mensaje de espera con límite de envíos', async () => {
    // Éxito
    resetPasswordForEmailMock.mockResolvedValueOnce({ data: {}, error: null });
    const first = renderAccountRoute('/cuenta/recuperar');
    fireEvent.change(screen.getByLabelText('Correo'), {
      target: { value: 'existe@poppins.do' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await waitFor(() => {
      // El nuevo marcado usa .lok con el texto del fragmento
      expect(screen.getByText('Si el correo tiene una cuenta, te llegará el enlace en unos minutos. Revisa también la carpeta de spam.')).toBeInTheDocument();
    });
    expect(resetPasswordForEmailMock).toHaveBeenCalledWith('existe@poppins.do');
    first.unmount();

    // Error genérico (no revela si existe o no la cuenta)
    resetPasswordForEmailMock.mockResolvedValueOnce({
      data: null,
      error: { code: 'user_not_found', message: 'User not found' },
    });
    const second = renderAccountRoute('/cuenta/recuperar');
    fireEvent.change(screen.getByLabelText('Correo'), {
      target: { value: 'noexiste@poppins.do' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await waitFor(() => {
      expect(screen.getByText('Si el correo tiene una cuenta, te llegará el enlace en unos minutos. Revisa también la carpeta de spam.')).toBeInTheDocument();
    });
    second.unmount();

    // Límite de envíos
    resetPasswordForEmailMock.mockResolvedValueOnce({
      data: null,
      error: { code: 'over_email_send_rate_limit', status: 429 },
    });
    renderAccountRoute('/cuenta/recuperar');
    fireEvent.change(screen.getByLabelText('Correo'), {
      target: { value: 'muchos@poppins.do' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await waitFor(() => {
      expect(screen.getByText(ACCOUNT_TEXTS.rateLimit)).toBeInTheDocument();
    });
  });
});
