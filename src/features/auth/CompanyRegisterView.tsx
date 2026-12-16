import React, { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Landmark, Store, IdCard, Mail, Phone, MapPin, User, AtSign, Smartphone, Lock, Circle, CircleCheck } from 'lucide-react';
import { PaginaAcceso } from '@/features/auth/componentes/PaginaAcceso';
import { BotonOjo, CampoAcceso } from '@/features/auth/componentes/CampoAcceso';
import { useContrasenaVisible } from '@/features/auth/componentes/useContrasenaVisible';
import { SelectorZonas } from '@/features/auth/componentes/SelectorZonas';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { companyRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import { validatePasswordRules } from '@/features/account/passwordUtils';
import { VERSION_POLITICA } from '@/config/politica';
import type { Sector } from '@/types';
import { useUIStore } from '@/store/uiStore';

/**
 * Registro de empresa (/empresa/registro).
 * Envía solicitud hacia POST /api/v1/registro/empresa (multipart/form-data).
 * La empresa queda en estado `pendiente` hasta certificación administrativa.
 */
export const CompanyRegisterView: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  // Datos de la empresa
  const [razon, setRazon] = useState('');
  const [comercial, setComercial] = useState('');
  const [rnc, setRnc] = useState('');
  const [correoE, setCorreoE] = useState('');
  const [tel, setTel] = useState('');
  const [dir, setDir] = useState('');
  const [desc, setDesc] = useState('');
  const [zonas, setZonas] = useState<Sector[]>([]);

  // Datos del responsable principal
  const [nom, setNom] = useState('');
  const [ape, setApe] = useState('');
  const [correoR, setCorreoR] = useState('');
  const [telR, setTelR] = useState('');

  // Contraseñas
  const [clave, setClave] = useState('');
  const [clave2, setClave2] = useState('');

  // Documentos
  const [docRnc, setDocRnc] = useState<File | null>(null);
  const [docPoliza, setDocPoliza] = useState<File | null>(null);
  const [docRepLegal, setDocRepLegal] = useState<File | null>(null);

  // Política
  const [pol, setPol] = useState(false);

  // Errores de validación por campo
  const [errores, setErrores] = useState<Record<string, boolean>>({});
  const [errZonas, setErrZonas] = useState(false);
  const [errReg, setErrReg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Visibilidad de contraseña
  const { visible, alternar } = useContrasenaVisible();

  // Reglas de contraseña en vivo
  const reglas = validatePasswordRules(clave, clave2);

  const marcarError = (campo: string, error: boolean) => {
    setErrores((prev) => ({ ...prev, [campo]: error }));
  };

  const limpiarErrores = () => {
    setErrores({});
    setErrZonas(false);
    setErrReg(null);
  };

  const validarCampo = (valor: string, regex?: RegExp): boolean => !valor.trim() || (regex !== undefined && !regex.test(valor.trim()));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    limpiarErrores();

    let ok = true;

    // 1. Campos requeridos vacíos
    const camposRequeridos = [
      { nombre: 'razon', valor: razon, regex: undefined },
      { nombre: 'comercial', valor: comercial, regex: undefined },
      { nombre: 'rnc', valor: rnc, regex: /^(\d{9}|\d{11})$/ },
      { nombre: 'correoE', valor: correoE, regex: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/ },
      { nombre: 'tel', valor: tel, regex: /^\+?[0-9 ()-]{7,20}$/ },
      { nombre: 'dir', valor: dir, regex: undefined },
      { nombre: 'nom', valor: nom, regex: undefined },
      { nombre: 'ape', valor: ape, regex: undefined },
      { nombre: 'correoR', valor: correoR, regex: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/ },
      { nombre: 'clave', valor: clave, regex: undefined },
      { nombre: 'clave2', valor: clave2, regex: undefined },
    ];

    camposRequeridos.forEach(({ nombre, valor, regex }) => {
      const error = validarCampo(valor, regex);
      marcarError(nombre, error);
      if (error) ok = false;
    });

    // Teléfono responsable (opcional pero si tiene valor, validar)
    if (telR.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(telR.trim())) {
      marcarError('telR', true);
      ok = false;
    }

    // Contraseña: reglas
    if (!reglas.isValid) {
      marcarError('clave', true);
      marcarError('clave2', true);
      ok = false;
    }

    // 2. Sin zonas
    if (zonas.length === 0) {
      setErrZonas(true);
      ok = false;
    }

    // 3. Política no marcada
    if (!pol) {
      setErrReg('Para continuar, acepta los Términos y la Política de Privacidad.');
      return;
    }

    // 4. Si hay errores de campos
    if (!ok) {
      setErrReg('Revisa los campos marcados. El RNC lleva 9 u 11 dígitos, sin guiones.');
      return;
    }

    // 5. Todo bien → llamar a la API
    setSubmitting(true);
    try {
      const creada = await companyRepository.registerCompany({
        empresa: {
          razonSocial: razon.trim(),
          nombreComercial: comercial.trim(),
          rnc: rnc.replace(/\D/g, ''),
          correoEmpresarial: correoE.trim(),
          telefono: tel.trim(),
          direccionFiscal: dir.trim(),
          descripcion: desc.trim() || undefined,
        },
        zonas: zonas.map((z) => ({ idSector: z.id })),
        responsable: {
          nombres: nom.trim(),
          apellidos: ape.trim(),
          correo: correoR.trim(),
          telefono: telR.trim() || undefined,
          contrasena: clave,
        },
        versionPolitica: VERSION_POLITICA,
        documentos: {
          rnc: docRnc,
          poliza: docPoliza,
          representanteLegal: docRepLegal,
        },
      });
      addToast({
        title: 'Solicitud de registro enviada',
        description: `Tu empresa "${comercial.trim()}" quedó registrada en estado pendiente de certificación.`,
        type: 'success',
      });
      navigate('/empresa/registro/enviado', { replace: true, state: { idEmpresa: creada.id } });
    } catch (err) {
      setErrReg(getErrorMessage(err, 'No se pudo completar el registro.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PaginaAcceso
      etiqueta="SOLICITAR ALIANZA"
      titulo="Únete como empresa aliada de Poppins"
      texto="Regístrate y un administrador validará tu empresa antes de habilitar la operación en el panel."
      registro
    >
      <form className="lcard wide edit-reg" noValidate onSubmit={handleSubmit}>
        <h3>Datos de la empresa</h3>
        <div className="lsub">Esta información identifica a tu empresa dentro de Poppins.</div>

        <div className="lgrid">
          <CampoAcceso id="reg-razon" etiqueta="Razón social" icono={Landmark} error={errores.razon}>
            <input name="razon" id="reg-razon" placeholder="Servicios de Limpieza XYZ, SRL" required value={razon} onChange={(e) => setRazon(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-comercial" etiqueta="Nombre comercial" icono={Store} error={errores.comercial}>
            <input name="comercial" id="reg-comercial" placeholder="CleanPro RD" required value={comercial} onChange={(e) => setComercial(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-rnc" etiqueta="RNC" icono={IdCard} error={errores.rnc}>
            <input
              name="rnc"
              id="reg-rnc"
              placeholder="9 u 11 dígitos, sin guiones"
              inputMode="numeric"
              required
              value={rnc}
              onChange={(e) => setRnc(e.target.value.replace(/\D/g, '').slice(0, 11))}
            />
          </CampoAcceso>
          <CampoAcceso id="reg-correoE" etiqueta="Correo empresarial" icono={Mail} error={errores.correoE}>
            <input type="email" name="correoE" id="reg-correoE" placeholder="contacto@cleanpro.do" required value={correoE} onChange={(e) => setCorreoE(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-tel" etiqueta="Teléfono" icono={Phone} error={errores.tel}>
            <input name="tel" id="reg-tel" placeholder="(809) 555-0134" inputMode="tel" required value={tel} onChange={(e) => setTel(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-dir" etiqueta="Dirección fiscal" icono={MapPin} error={errores.dir}>
            <input name="dir" id="reg-dir" placeholder="Av. Winston Churchill 12, Piantini" required value={dir} onChange={(e) => setDir(e.target.value)} />
          </CampoAcceso>
        </div>

        <div className="lf">
          <label htmlFor="reg-desc">Descripción <span className="opt">opcional</span></label>
          <textarea
            className="ltext"
            id="reg-desc"
            name="desc"
            maxLength={2000}
            placeholder="Qué hace distinta a tu empresa, años de experiencia…"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>

        <div className="lsec">Zonas de cobertura</div>
        <div className="lsub" style={{ marginBottom: 10 }}>
          Los sectores donde trabajas. Solo verás reservas de hogares en esas zonas.
        </div>
        <SelectorZonas zonas={zonas} onCambiar={setZonas} />
        {errZonas && (
          <div className="lerr" id="err-zonas" role="alert">
            Agrega al menos una zona.
          </div>
        )}

        <div className="lsec">Responsable principal</div>
        <div className="lsub" style={{ marginBottom: 10 }}>
          La persona que entra al panel en nombre de la empresa. Los demás responsables se invitan después, desde Usuarios del portal.
        </div>
        <div className="lgrid">
          <CampoAcceso id="reg-nom" etiqueta="Nombres" icono={User} error={errores.nom}>
            <input name="nom" id="reg-nom" required value={nom} onChange={(e) => setNom(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-ape" etiqueta="Apellidos" icono={User} error={errores.ape}>
            <input name="ape" id="reg-ape" required value={ape} onChange={(e) => setApe(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-correoR" etiqueta="Correo de acceso" icono={AtSign} error={errores.correoR}>
            <input type="email" name="correoR" id="reg-correoR" placeholder="tucorreo@cleanpro.do" autoComplete="email" required value={correoR} onChange={(e) => setCorreoR(e.target.value)} />
          </CampoAcceso>
          <CampoAcceso id="reg-telR" etiqueta={<>Teléfono <span className="opt">opcional</span></>} icono={Smartphone} error={errores.telR}>
            <input name="telR" id="reg-telR" inputMode="tel" value={telR} onChange={(e) => setTelR(e.target.value)} />
          </CampoAcceso>
        </div>

        <CampoAcceso id="reg-clave" etiqueta="Contraseña" icono={Lock} error={errores.clave} extra={<BotonOjo visible={visible} onAlternar={alternar} />}>
          <input
            type={visible ? 'text' : 'password'}
            name="clave"
            id="reg-clave"
            autoComplete="new-password"
            maxLength={72}
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        </CampoAcceso>
        <CampoAcceso id="reg-clave2" etiqueta="Repite la contraseña" icono={Lock} error={errores.clave2}>
          <input
            type="password"
            name="clave2"
            id="reg-clave2"
            autoComplete="new-password"
            maxLength={72}
            required
            value={clave2}
            onChange={(e) => setClave2(e.target.value)}
          />
        </CampoAcceso>

        <ul className="rules" style={{ margin: '-4px 0 14px' }}>
          <li className={reglas.hasMinLength ? 'ok' : ''} data-r="len">
            {reglas.hasMinLength ? <CircleCheck className="i14" /> : <Circle className="i14" />}Al menos 8 caracteres
          </li>
          <li className={reglas.hasLettersAndNumbers ? 'ok' : ''} data-r="mix">
            {reglas.hasLettersAndNumbers ? <CircleCheck className="i14" /> : <Circle className="i14" />}Letras y números
          </li>
          <li className={reglas.matches ? 'ok' : ''} data-r="eq">
            {reglas.matches ? <CircleCheck className="i14" /> : <Circle className="i14" />}Las dos coinciden
          </li>
        </ul>

        <div className="lsec">Documentación de certificación</div>
        <div className="lsub" style={{ marginBottom: 10 }}>
          Adjunta los tres documentos en PDF o imagen, de hasta 5 MB cada uno.
        </div>
        <div className="lgrid">
          <div className="lf" role="group" aria-labelledby="lbl-rnc">
            <label id="lbl-rnc">Certificado RNC</label>
            <SelectorArchivo name="rnc" accept=".pdf,image/*" onElegir={setDocRnc} />
          </div>
          <div className="lf" role="group" aria-labelledby="lbl-poliza">
            <label id="lbl-poliza">Póliza de seguro</label>
            <SelectorArchivo name="poliza" accept=".pdf,image/*" onElegir={setDocPoliza} />
          </div>
          <div className="lf" role="group" aria-labelledby="lbl-rep-legal">
            <label id="lbl-rep-legal">Representante legal</label>
            <SelectorArchivo name="representante_legal" accept=".pdf,image/*" onElegir={setDocRepLegal} />
          </div>
        </div>

        <label className="lcheck">
          <input
            type="checkbox"
            name="pol"
            checked={pol}
            onChange={(e) => setPol(e.target.checked)}
          />
          Acepto los Términos y la Política de Privacidad de Poppins (Ley 172-13 sobre protección de datos).
        </label>

        {errReg && (
          <div className="lerr" id="err-reg" role="alert">
            {errReg}
          </div>
        )}
        <button className="lbtn" type="submit" id="pwbtn" disabled={submitting}>
          Enviar solicitud
        </button>
        <div className="lhint">
          <Link className="llink" to="/empresa/login">
            ‹ Volver a iniciar sesión
          </Link>
        </div>
      </form>
    </PaginaAcceso>
  );
};

export default CompanyRegisterView;