import React, { useEffect, useRef, useState } from 'react';
import { Clock, Image, Info, Landmark, Lock, Sparkles, User, UserPlus } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { VERSION_POLITICA } from '@/config/politica';
import { getErrorMessage } from '@/lib/api';
import { CompanyRepository, TIPOS_LOGO } from '@/repositories/companyRepository';
import { StaffRepository } from '@/repositories/staffRepository';
import { iniciales } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminCatalogRepo } from '../services';
import { PATRON_CORREO } from '../usuarios/comun';
import { DIAS } from '@/features/staff/comun';
import { colorEmpresa } from './comun';

/** Tamaño máximo del logo (el prototipo dice «hasta 2 MB»). */
const MAX_LOGO = 2 * 1024 * 1024;

/** Bancos del selector del prototipo (M08-P05). Si el de la empresa no está en la lista, se agrega para no perderlo. */
const BANCOS = ['Banco Popular Dominicano', 'Banreservas', 'Banco BHD', 'Scotiabank', 'Asociación Popular de Ahorros y Préstamos'];
const PATRON_NUMERO_CUENTA = '^\\d{6,20}$';

/** Repositorio de la empresa en el backoffice cuyo motivo es el que escribió la persona en el panel (un solo campo, sin diálogo aparte). */
function useRepoConMotivo<T>(crear: (destino: { tipo: 'admin'; idEmpresa: string; pedirMotivo: () => Promise<string> }) => T, idEmpresa: string) {
  const motivoRef = useRef('');
  const repo = useRef<T | null>(null);
  if (repo.current === null) repo.current = crear({ tipo: 'admin', idEmpresa, pedirMotivo: async () => motivoRef.current });
  return { repo: repo.current, ponerMotivo: (m: string) => (motivoRef.current = m) };
}

/**
 * M08-P04 · «Subir logo» (A08, `PUT /admin/empresas/{id}/logo`, `manage_companies`). JPG o PNG, hasta 2 MB; la API quita los metadatos. Se guarda al
 * momento y lleva su propio motivo (5 a 500).
 */
export const PanelLogo: React.FC<{
  empresa: { id: string; name: string; logoUrl: string | null };
  alCerrar: () => void;
  alSubir: () => void;
}> = ({ empresa, alCerrar, alSubir }) => {
  const { repo, ponerMotivo } = useRepoConMotivo((d) => new CompanyRepository(d), empresa.id);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [falta, setFalta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const subir = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (!archivo) {
      setFalta(true);
      showToast('Elige la imagen.', 'error');
      return false;
    }
    if (!TIPOS_LOGO.includes(archivo.type)) {
      setError('El logo debe ser una imagen JPG o PNG.');
      return false;
    }
    if (archivo.size > MAX_LOGO) {
      setError('El logo pesa más de 2 MB. Elige uno más liviano.');
      return false;
    }
    ponerMotivo(motivo);
    setEnviando(true);
    try {
      await repo.uploadLogo(archivo);
      showToast(`Subimos el logo de ${empresa.name}.`, 'success');
      alSubir();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo subir el logo.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Subir logo"
      description={empresa.name}
      icon={<Image />}
      confirmLabel="Subir"
      motivo
      isLoading={enviando}
      onConfirm={subir}
    >
      <div className="logo-up">
        <div className="lg" style={{ background: colorEmpresa(empresa.id), overflow: 'hidden' }}>
          {empresa.logoUrl ? <img src={empresa.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : iniciales(empresa.name)}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{empresa.name}</div>
          <div className="help">JPG o PNG, hasta 2 MB.</div>
        </div>
      </div>
      <div className="field">
        <label>
          Archivo <span className="req">*</span>
        </label>
        <SelectorArchivo
          name="logo"
          accept={TIPOS_LOGO.join(',')}
          etiqueta="Elegir imagen"
          className={cn(falta && !archivo && 'err')}
          onElegir={(f) => {
            setArchivo(f);
            if (f) setFalta(false);
          }}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Se quitan los metadatos de la imagen.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M08-P05 · «Cambiar cuenta para liquidaciones» (A09, `PATCH /admin/empresas/{id}` con `banco` y `numeroCuenta`, `manage_companies`). El número se escribe
 * dos veces y viaja completo; al guardar solo se vuelve a mostrar enmascarado. Lleva motivo (5 a 500).
 */
export const PanelCuenta: React.FC<{
  empresa: { id: string; name: string; bank: string | null; maskedAccountNumber: string | null };
  alCerrar: () => void;
  alGuardar: () => void;
}> = ({ empresa, alCerrar, alGuardar }) => {
  const [banco, setBanco] = useState(empresa.bank ?? '');
  const [numero, setNumero] = useState('');
  const [repetido, setRepetido] = useState('');
  const [distintos, setDistintos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const bancos = empresa.bank && !BANCOS.includes(empresa.bank) ? [empresa.bank, ...BANCOS] : BANCOS;

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (numero !== repetido) {
      setDistintos(true);
      showToast('Los dos números no coinciden.', 'error');
      return false;
    }
    setEnviando(true);
    try {
      await new CompanyRepository({ tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: async () => motivo }).guardarPerfil({ banco, numeroCuenta: numero, motivo });
      showToast('Guardamos la cuenta para liquidaciones.', 'success');
      alGuardar();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar la cuenta.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={alCerrar}
      title="Cambiar cuenta para liquidaciones"
      description={`${empresa.name} · hoy: ${empresa.bank ?? 'sin banco'} ${empresa.maskedAccountNumber ?? ''}`.trim()}
      icon={<Landmark />}
      confirmLabel="Guardar cuenta"
      motivo
      isLoading={enviando}
      conCambios={Boolean(numero || repetido)}
      onConfirm={guardar}
    >
      <div className="field">
        <label htmlFor="pc-banco">
          Banco <span className="req">*</span>
        </label>
        <select className="inp" id="pc-banco" name="banco" required value={banco} onChange={(e) => setBanco(e.target.value)}>
          <option value="" disabled>
            Elige el banco
          </option>
          {bancos.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="pc-num">
          Número de cuenta nuevo <span className="req">*</span>
        </label>
        <input
          className="inp"
          id="pc-num"
          name="num"
          required
          data-pattern={PATRON_NUMERO_CUENTA}
          placeholder="Solo números"
          inputMode="numeric"
          autoComplete="off"
          value={numero}
          onChange={(e) => {
            setNumero(e.target.value);
            setDistintos(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="pc-num2">
          Repite el número <span className="req">*</span>
        </label>
        <input
          className={cn('inp', distintos && 'err')}
          id="pc-num2"
          name="num2"
          required
          inputMode="numeric"
          autoComplete="off"
          value={repetido}
          onChange={(e) => {
            setRepetido(e.target.value);
            setDistintos(false);
          }}
        />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Lock />
        <span>Por seguridad, después de guardar solo se muestran los últimos 4 dígitos.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * M08-P08 · «Dar de alta personal» (A19, `POST /admin/empresas/{id}/personal`, `manage_staff`). Nace sin contraseña (le llega un correo) y queda
 * pendiente de verificación; la cédula y los antecedentes se suben desde su ficha. Lleva motivo (5 a 500).
 */
export const PanelAltaPersonal: React.FC<{
  empresa: { id: string; name: string; zones: { id: string; zone: string; province: string }[] };
  alCerrar: () => void;
  alCrear: (nombre: string, correoEnviado: boolean | null) => void;
}> = ({ empresa, alCerrar, alCrear }) => {
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [zona, setZona] = useState('');
  const [categorias, setCategorias] = useState<string[]>([]);
  const [dia, setDia] = useState('1');
  const [inicio, setInicio] = useState('08:00');
  const [fin, setFin] = useState('17:00');
  const [finMalo, setFinMalo] = useState(false);
  const [catalogo, setCatalogo] = useState<{ id: string; name: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vigente = true;
    adminCatalogRepo
      .listActiveForFilter()
      .then((lista) => vigente && setCatalogo(lista))
      .catch((err) => vigente && setError(getErrorMessage(err, 'No se pudieron cargar los servicios.')));
    return () => {
      vigente = false;
    };
  }, []);

  const crear = async (motivo: string): Promise<boolean> => {
    setError(null);
    if (categorias.length === 0) {
      showToast('Elige al menos un servicio.', 'error');
      return false;
    }
    if (fin <= inicio) {
      setFinMalo(true);
      return false;
    }
    setEnviando(true);
    try {
      const repo = new StaffRepository({ tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: async () => motivo });
      const { correoEnviado } = await repo.create(
        {
          firstName: nombres,
          lastName: apellidos,
          email: correo,
          zoneId: zona,
          categoryIds: categorias,
          schedule: [{ day: Number(dia), start: inicio, end: fin }],
          policyVersion: VERSION_POLITICA,
          idCard: null,
          criminalRecord: null,
        },
        motivo
      );
      alCrear(nombres.trim(), correoEnviado);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo crear al personal.'));
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Drawer
      isOpen
      wide
      onClose={alCerrar}
      title="Dar de alta personal"
      description={`${empresa.name} · nace sin contraseña y queda pendiente de verificación`}
      icon={<UserPlus />}
      confirmLabel="Crear personal"
      motivo
      isLoading={enviando}
      conCambios={Boolean(nombres || apellidos || correo || categorias.length)}
      onConfirm={crear}
    >
      <div className="dsec">
        <User className="i14" />
        Datos
      </div>
      <div className="frow">
        <div className="field">
          <label htmlFor="ap-nom">
            Nombres <span className="req">*</span>
          </label>
          <input className="inp" id="ap-nom" name="nom" required maxLength={100} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-ape">
            Apellidos <span className="req">*</span>
          </label>
          <input className="inp" id="ap-ape" name="ape" required maxLength={100} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ap-mail">
          Correo para la app <span className="req">*</span>
        </label>
        <input className="inp" id="ap-mail" name="mail" type="email" required maxLength={254} data-pattern={PATRON_CORREO} value={correo} onChange={(e) => setCorreo(e.target.value)} />
        <span className="help">Le llega un correo para crear su contraseña.</span>
      </div>
      <div className="field">
        <label htmlFor="ap-zona">
          Zona <span className="req">*</span>
        </label>
        <select className="inp" id="ap-zona" name="zona" required value={zona} onChange={(e) => setZona(e.target.value)}>
          <option value="" disabled>
            Elige la zona
          </option>
          {empresa.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.zone} · {z.province}
            </option>
          ))}
        </select>
      </div>

      <div className="dsec">
        <Sparkles className="i14" />
        Servicios que atiende
      </div>
      <div className="checks">
        {(catalogo ?? []).map((c) => (
          <label className="ck" key={c.id}>
            <input
              type="checkbox"
              name="cat"
              value={c.id}
              checked={categorias.includes(c.id)}
              onChange={(e) => setCategorias((lista) => (e.target.checked ? [...lista, c.id] : lista.filter((x) => x !== c.id)))}
            />
            <span>
              <span className="t">{c.name}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="dsec">
        <Clock className="i14" />
        Horario semanal
      </div>
      <div className="frow c3">
        <div className="field">
          <label htmlFor="ap-dia">Día</label>
          <select className="inp" id="ap-dia" name="dia" value={dia} onChange={(e) => setDia(e.target.value)}>
            {DIAS.map((d, i) => (
              <option key={d} value={i + 1}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ap-ini">Inicio</label>
          <input className="inp" id="ap-ini" name="ini" type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-fin">Fin</label>
          <input
            className={cn('inp', finMalo && 'err')}
            id="ap-fin"
            name="fin"
            type="time"
            value={fin}
            onChange={(e) => {
              setFin(e.target.value);
              setFinMalo(false);
            }}
          />
        </div>
      </div>
      <span className="help">Puedes agregar más bloques después, desde su ficha.</span>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>La cédula y los antecedentes se suben desde su ficha mientras no esté verificada.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
