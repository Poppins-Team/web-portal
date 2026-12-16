import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';

export const RegistroEnviadoView: React.FC = () => {
  const location = useLocation();
  const state = location.state as { idEmpresa?: string } | null;

  return (
    <PaginaAcceso
      etiqueta="SOLICITAR ALIANZA"
      titulo="Solicitud enviada"
      texto="Tu empresa quedó pendiente de validación por el equipo de Poppins."
    >
      <div className="lcard" style={{ textAlign: 'center' }}>
        <div className="lbig">
          <MailCheck />
        </div>
        <h3>Gracias por registrar tu empresa</h3>
        <div className="lsub">
          Ya puedes entrar con tu correo y contraseña. Mientras Poppins revisa tu empresa, el panel te pedirá subir los documentos de verificación: RNC, póliza de seguro y representante legal.
        </div>
        {state?.idEmpresa && (
          <div className="lhint">Número de expediente: {state.idEmpresa}</div>
        )}
        <Link
          className="lbtn"
          to="/empresa/login"
          style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: 18 }}
        >
          Ir a iniciar sesión
        </Link>
      </div>
    </PaginaAcceso>
  );
};

export default RegistroEnviadoView;