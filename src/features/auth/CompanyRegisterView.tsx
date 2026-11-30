import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import isotipoColor from '@/assets/brand/poppins-isotipo-color.png';
import { FormError } from '@/components/ui/ErrorState';
import { useUIStore } from '@/store/uiStore';
import { adminCompanyRepo } from '@/features/admin/services';

/**
 * Registro / Solicitar Alianza de Empresa (/empresa/registro y /empresa/solicitar-alianza).
 * Sigue el layout dividido del prototipo de alta fidelidad.
 */
export const CompanyRegisterView: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [razonSocial, setRazonSocial] = useState('');
  const [nombreComercial, setNombreComercial] = useState('');
  const [rnc, setRnc] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [direccionFiscal, setDireccionFiscal] = useState('');
  const [operatorEmails, setOperatorEmails] = useState<string[]>(['', '', '']);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleOperatorCountChange = (rawVal: string) => {
    const parsed = Math.max(1, Math.min(10, Number(rawVal) || 1));
    setOperatorEmails((prev) => {
      if (parsed === prev.length) return prev;
      if (parsed > prev.length) {
        return [...prev, ...Array(parsed - prev.length).fill('')];
      }
      return prev.slice(0, parsed);
    });
  };

  const handleOperatorEmailChange = (index: number, value: string) => {
    setOperatorEmails((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddOperator = () => {
    if (operatorEmails.length >= 10) return;
    setOperatorEmails((prev) => [...prev, '']);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!razonSocial.trim() || !nombreComercial.trim() || !rnc.trim() || !email.trim() || !phone.trim() || !direccionFiscal.trim()) {
      setError('Completa todos los datos obligatorios de la empresa.');
      return;
    }

    const validOperators = operatorEmails.map((m) => m.trim()).filter(Boolean);
    if (validOperators.length === 0) {
      setError('Indica al menos un correo de usuario operador para el panel.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await adminCompanyRepo.registerApplication({
        name: nombreComercial,
        rnc,
        zone: direccionFiscal.includes('Piantini') || direccionFiscal.includes('Naco')
          ? 'Distrito Nacional'
          : 'Santo Domingo',
        email,
      });
      setSubmitted(true);
      addToast({
        title: 'Solicitud enviada',
        description: `${created.name} quedó en estado pendiente de validación.`,
        type: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="auth-split">
        <aside className="auth-brandpane">
          <div className="auth-bp-top">
            <img src={isotipoColor} alt="Poppins" style={{ background: '#fff', padding: '2px' }} />
            <span className="wm">poppins.</span>
          </div>
          <div className="auth-bp-mid">
            <div className="role">SOLICITAR ALIANZA</div>
            <h2>Solicitud enviada</h2>
            <p>
              Tu empresa quedó pendiente de validación por el equipo de Poppins.
            </p>
          </div>
          <div className="auth-bp-foot">
            Poppins · Higiene Asistida · ITSOLUCLICK, Santo Domingo
          </div>
        </aside>

        <main className="auth-formpane">
          <div className="auth-lcard" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '44px', marginBottom: '10px' }}>📨</div>
            <h3>Gracias por registrar tu empresa</h3>
            <div className="lsub">
              Un administrador revisará tus datos y documentación. Cada correo de
              operador que indicaste recibirá una invitación para crear su propio
              usuario y contraseña una vez aprobada la empresa.
            </div>
            <button
              type="button"
              className="auth-lbtn"
              style={{ marginTop: '18px' }}
              onClick={() => navigate('/empresa/login')}
            >
              Volver a iniciar sesión
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-split">
      {/* Panel izquierdo de marca */}
      <aside className="auth-brandpane">
        <div className="auth-bp-top">
          <img src={isotipoColor} alt="Poppins" style={{ background: '#fff', padding: '2px' }} />
          <span className="wm">poppins.</span>
        </div>

        <div className="auth-bp-mid">
          <div className="role">SOLICITAR ALIANZA</div>
          <h2>Únete como empresa aliada de Poppins</h2>
          <p>
            Regístrate y un administrador validará tu empresa antes de habilitar el
            acceso al panel.
          </p>
        </div>

        <div className="auth-bp-foot">
          Poppins · Higiene Asistida · ITSOLUCLICK, Santo Domingo
        </div>
      </aside>

      {/* Panel derecho scrollable */}
      <main className="auth-formpane top-aligned">
        <div className="auth-lcard wide">
          <h3>Datos de la empresa</h3>
          <div className="lsub">
            Esta información identifica a tu empresa dentro de Poppins.
          </div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ marginBottom: '14px' }}>
                <FormError message={error} />
              </div>
            )}

            <div className="auth-lf">
              <label htmlFor="reg-razon">Razón social</label>
              <div className="auth-inpw">
                <span aria-hidden="true">🏢</span>
                <input
                  id="reg-razon"
                  type="text"
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  placeholder="Servicios de Limpieza XYZ, SRL"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-comercial">Nombre comercial</label>
              <div className="auth-inpw">
                <span aria-hidden="true">🏷️</span>
                <input
                  id="reg-comercial"
                  type="text"
                  value={nombreComercial}
                  onChange={(e) => setNombreComercial(e.target.value)}
                  placeholder="CleanPro RD"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-rnc">RNC</label>
              <div className="auth-inpw">
                <span aria-hidden="true">🪪</span>
                <input
                  id="reg-rnc"
                  type="text"
                  value={rnc}
                  onChange={(e) => setRnc(e.target.value)}
                  placeholder="1-30-XXXXX-X"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-email">Correo empresarial</label>
              <div className="auth-inpw">
                <span aria-hidden="true">✉️</span>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contacto@cleanpro.do"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-phone">Teléfono</label>
              <div className="auth-inpw">
                <span aria-hidden="true">📞</span>
                <input
                  id="reg-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(809) 555-0134"
                  required
                />
              </div>
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-dir">Dirección fiscal</label>
              <div className="auth-inpw">
                <span aria-hidden="true">📍</span>
                <input
                  id="reg-dir"
                  type="text"
                  value={direccionFiscal}
                  onChange={(e) => setDireccionFiscal(e.target.value)}
                  placeholder="Av. Winston Churchill 12, Piantini"
                  required
                />
              </div>
            </div>

            {/* Usuarios operadores solicitados */}
            <div
              className="lsub"
              style={{
                marginTop: '22px',
                fontWeight: 600,
                color: 'var(--wine)',
                marginBottom: '2px',
              }}
            >
              Usuarios operadores solicitados
            </div>
            <div className="lsub" style={{ marginTop: 0 }}>
              Cuentas de acceso al panel — no son personal de limpieza. El
              administrador de Poppins enviará una invitación a cada correo tras
              validar la empresa.
            </div>

            <div className="auth-lf">
              <label htmlFor="reg-op-count">Cantidad de usuarios</label>
              <div className="auth-inpw" style={{ maxWidth: '96px' }}>
                <input
                  id="reg-op-count"
                  type="number"
                  min={1}
                  max={10}
                  value={operatorEmails.length}
                  onChange={(e) => handleOperatorCountChange(e.target.value)}
                />
              </div>
            </div>

            {operatorEmails.map((opEmail, idx) => (
              <div key={idx} className="auth-lf">
                <label htmlFor={`reg-op-${idx}`}>Correo del usuario {idx + 1}</label>
                <div className="auth-inpw">
                  <span aria-hidden="true">✉️</span>
                  <input
                    id={`reg-op-${idx}`}
                    type="email"
                    value={opEmail}
                    onChange={(e) => handleOperatorEmailChange(idx, e.target.value)}
                    placeholder={`operaciones${idx + 1}@cleanpro.do`}
                    required={idx === 0}
                  />
                </div>
              </div>
            ))}

            <div style={{ marginTop: '-4px', marginBottom: '16px', textAlign: 'left' }}>
              <button
                type="button"
                className="auth-link"
                style={{ fontSize: '11.5px', fontWeight: 500 }}
                onClick={handleAddOperator}
              >
                + agregar otro correo
              </button>
            </div>

            <button type="submit" className="auth-lbtn" disabled={submitting}>
              {submitting ? 'Enviando solicitud…' : 'Enviar solicitud'}
            </button>
          </form>

          <div className="auth-lhint">
            <button
              type="button"
              onClick={() => navigate('/empresa/login')}
              style={{
                background: 'none',
                border: 0,
                font: 'inherit',
                color: 'var(--sub)',
                cursor: 'pointer',
              }}
            >
              ‹ Volver a iniciar sesión
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CompanyRegisterView;
