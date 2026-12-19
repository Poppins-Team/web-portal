import React, { useEffect, useState } from 'react';
import { CircleAlert, Image, Lock, Save, Store, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { companyRepository, esCancelado } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import type { CompanyProfile } from '@/types';
import { formatDateShort } from '@/utils/format';
import { iniciales } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { MAX_DESCRIPCION, MAX_NOMBRE, MIN_NOMBRE, PATRON_TELEFONO } from './comun';
import { PanelLogoEmpresa } from './PanelLogoEmpresa';

const ESTADO = {
  certificada: ['Empresa certificada en Poppins', 'ok'],
  pendiente: ['Verificación pendiente', 'warn'],
  suspendida: ['Cuenta suspendida', 'bad'],
} as const;

type Errores = Partial<Record<'nombre' | 'telefono', string>>;

/**
 * M15-V04 · «Perfil de la empresa» (`/empresa/configuracion?tab=perfil`). Logo (P01), datos comerciales editables (`PATCH /empresa/perfil`:
 * nombre, teléfono y descripción) y datos legales de solo lectura. «Guardar cambios» (A02) espera cambios y solo envía lo que cambió. Con la
 * empresa pendiente o suspendida el perfil se ve pero no se cambia (D-30, WEB-012).
 */
export const PestanaPerfil: React.FC<{
  perfil: CompanyProfile;
  soloLectura: boolean;
  alCambiar: (perfil: CompanyProfile) => void;
}> = ({ perfil, soloLectura, alCambiar }) => {
  const inicial = { nombre: perfil.commercialName, telefono: perfil.phone, descripcion: perfil.description ?? '' };
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [logo, setLogo] = useState(false);

  useEffect(() => {
    setValores(inicial);
    setErrores({});
    setErrorEnvio(null);
    // Se vuelve a leer solo cuando el servidor devuelve otro perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil]);

  const sucio = valores.nombre !== inicial.nombre || valores.telefono !== inicial.telefono || valores.descripcion !== inicial.descripcion;
  const poner = (campo: keyof typeof inicial) => (valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    if (campo !== 'descripcion') setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const guardar = async (e: React.MouseEvent) => {
    e.preventDefault();
    const faltas: Errores = {};
    const nombre = valores.nombre.trim();
    const telefono = valores.telefono.trim();
    if (nombre.length < MIN_NOMBRE || nombre.length > MAX_NOMBRE) faltas.nombre = `El nombre comercial lleva entre ${MIN_NOMBRE} y ${MAX_NOMBRE} caracteres.`;
    if (!PATRON_TELEFONO.test(telefono)) faltas.telefono = 'Escribe un teléfono válido: de 7 a 20 números, con +, espacios, paréntesis o guiones.';
    setErrores(faltas);
    if (Object.keys(faltas).length > 0) {
      showToast('Revisa los campos marcados.', 'error');
      return;
    }
    const cambios: { nombreComercial?: string; telefonoContacto?: string; descripcion?: string | null } = {};
    if (nombre !== inicial.nombre) cambios.nombreComercial = nombre;
    if (telefono !== inicial.telefono) cambios.telefonoContacto = telefono;
    if (valores.descripcion !== inicial.descripcion) cambios.descripcion = valores.descripcion.trim() === '' ? null : valores.descripcion.trim();
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const nuevo = await companyRepository.guardarPerfil(cambios);
      showToast('Los datos de la empresa se guardaron correctamente.', 'success');
      alCambiar(nuevo);
    } catch (err) {
      if (!esCancelado(err)) setErrorEnvio(getErrorMessage(err, 'No se pudieron guardar los datos de la empresa.'));
    } finally {
      setEnviando(false);
    }
  };

  const [textoEstado, tonoEstado] = ESTADO[perfil.status] ?? ([perfil.status, 'warn'] as const);
  const notas = [
    perfil.certifiedAt ? `Certificada el ${formatDateShort(perfil.certifiedAt.slice(0, 10))}` : null,
    perfil.totalReviews > 0 ? `${perfil.rating.toFixed(1)} ★ · ${perfil.totalReviews} reseñas` : null,
  ].filter(Boolean);

  return (
    <div className="cfgcard">
      <div className="cfgsec">
        <Image className="i14" />
        Logo
      </div>
      <div className="logo-up">
        <div className="lg" style={{ overflow: 'hidden' }}>
          {perfil.logoUrl ? (
            <img src={perfil.logoUrl} alt={`Logo de ${perfil.commercialName}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            iniciales(perfil.commercialName)
          )}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{perfil.commercialName}</div>
          <div className="help">Los hogares ven el logo en la app. JPG o PNG, hasta 2 MB.</div>
          {!soloLectura && (
            <div style={{ marginTop: 8 }}>
              <button type="button" className="btn sm" onClick={() => setLogo(true)}>
                <Upload className="i14" />
                Subir logo
              </button>
            </div>
          )}
        </div>
        <span style={{ marginLeft: 'auto' }}>
          <Badge tono={tonoEstado}>{textoEstado}</Badge>
          {notas.length > 0 && (
            <div className="help" style={{ marginTop: 4, textAlign: 'right' }}>
              {notas.join(' · ')}
            </div>
          )}
        </span>
      </div>

      <div className="cfgsec">
        <Store className="i14" />
        Datos comerciales
      </div>
      <form className="edit-form" noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="cfg-nombre">
            Nombre comercial <span className="req">*</span>
          </label>
          <input className={cn('inp', errores.nombre && 'err')} id="cfg-nombre" value={valores.nombre} maxLength={MAX_NOMBRE} readOnly={soloLectura} aria-invalid={errores.nombre ? true : undefined} onChange={(e) => poner('nombre')(e.target.value)} />
          {errores.nombre && (
            <div className="ferr">
              <CircleAlert className="i14" />
              {errores.nombre}
            </div>
          )}
        </div>
        <div className="frow">
          <div className="field">
            <label htmlFor="cfg-telefono">
              Teléfono de contacto <span className="req">*</span>
            </label>
            <input className={cn('inp', errores.telefono && 'err')} id="cfg-telefono" inputMode="tel" value={valores.telefono} readOnly={soloLectura} aria-invalid={errores.telefono ? true : undefined} onChange={(e) => poner('telefono')(e.target.value)} />
            {errores.telefono && (
              <div className="ferr">
                <CircleAlert className="i14" />
                {errores.telefono}
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor="cfg-correo">Correo empresarial</label>
            <input className="inp" id="cfg-correo" value={perfil.email} readOnly />
          </div>
        </div>
        <div className="field">
          <label htmlFor="cfg-descripcion">
            Descripción{' '}
            <span className="hint" id="desc-ct">
              {valores.descripcion.length} / {MAX_DESCRIPCION}
            </span>
          </label>
          <textarea
            className="inp"
            id="cfg-descripcion"
            maxLength={MAX_DESCRIPCION}
            readOnly={soloLectura}
            placeholder="Qué hace distinta a tu empresa, años de experiencia, qué incluye cada visita…"
            value={valores.descripcion}
            onChange={(e) => poner('descripcion')(e.target.value)}
          />
        </div>
      </form>

      <div className="cfgsec">
        <Lock className="i14" />
        Datos legales <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>· no se editan desde el portal; si cambiaron, abre un ticket</span>
      </div>
      <div className="frow c3">
        <div className="field">
          <label htmlFor="cfg-razon">Razón social</label>
          <input className="inp" id="cfg-razon" value={perfil.legalName} readOnly />
        </div>
        <div className="field">
          <label htmlFor="cfg-rnc">RNC</label>
          <input className="inp mono" id="cfg-rnc" value={perfil.rnc} readOnly />
        </div>
        <div className="field">
          <label htmlFor="cfg-comision">Comisión de Poppins</label>
          <input className="inp" id="cfg-comision" value={perfil.commissionRate === null ? 'Tasa general de la plataforma' : `${perfil.commissionRate}%`} readOnly />
        </div>
      </div>
      <div className="field" style={{ marginTop: 12 }}>
        <label htmlFor="cfg-direccion">Dirección fiscal</label>
        <input className="inp" id="cfg-direccion" value={perfil.address} readOnly />
      </div>

      {errorEnvio && (
        <div className="ferr" role="alert" style={{ marginTop: 12 }}>
          <CircleAlert className="i14" />
          {errorEnvio}
        </div>
      )}
      {soloLectura ? (
        <div className="cfgfoot">
          <span className="muted" style={{ fontSize: 11.5 }}>
            {perfil.status === 'pendiente'
              ? 'Podrás editar estos datos, subir tu logo y gestionar tus zonas cuando Poppins certifique tu empresa.'
              : 'Solo lectura'}
          </span>
        </div>
      ) : (
        <div className="cfgfoot">
          <span className={cn('dirty', sucio && 'on')}>Cambios sin guardar</span>
          <button type="submit" className="btn wine" disabled={!sucio || enviando} onClick={(e) => void guardar(e)}>
            <Save className="i14" />
            Guardar cambios
          </button>
        </div>
      )}

      {logo && (
        <PanelLogoEmpresa
          perfil={perfil}
          alCerrar={() => setLogo(false)}
          alSubir={(nuevo) => {
            setLogo(false);
            alCambiar(nuevo);
          }}
        />
      )}
    </div>
  );
};
