import React, { useEffect, useRef, useState } from 'react';
import { CircleAlert, Eye, FileText, FolderOpen, Landmark, MapPin, Pencil, Plus, Store, Upload, Wallet, X } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState';
import { useConsulta } from '@/hooks/useConsulta';
import { CompanyRepository } from '@/repositories/companyRepository';
import { sectorRepository } from '@/repositories/sectorRepository';
import { getErrorMessage } from '@/lib/api';
import { fechaLarga, iniciales } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { cn } from '@/utils/cn';
import { usePuede } from '../capacidades';
import { PATRON_CORREO } from '../usuarios/comun';
import { LARGO_DESCRIPCION_EMPRESA, PATRON_RNC, etiquetaDocumento, PATRON_TELEFONO_EMPRESA, colorEmpresa, destinoAdmin, type ControlSeccion, type Operacion, type PropsSeccion } from './comun';
import { PanelCuenta, PanelLogo } from './PanelesGestion';
import { PanelSubirDocumentos } from './PanelesEmpresa';
import { useVisorDocumento } from './useVisorDocumento';

interface Campos {
  razon: string;
  rnc: string;
  correo: string;
  dir: string;
  nombre: string;
  tel: string;
  desc: string;
  banco: string;
}

interface ZonaItem {
  /** Clave de la fila en pantalla (las nuevas no tienen `idZona`). */
  clave: string;
  idZona?: string;
  sectorId: string;
  /** Nombre de la zona que ya existía (para el aviso de borrado). */
  nombre?: string;
  tienePersonal?: boolean;
}

const TIPOS_DOCUMENTO = ['poliza', 'representante_legal', 'rnc'] as const;
let contador = 0;

/** M08-V13 · «Datos, logo y zonas»: datos legales y comerciales, logo (P04), cuenta (P05), documentos (P06, P07, P12) y zonas, con los cambios pendientes hasta «Guardar cambios». */
export const GestionDatos: React.FC<PropsSeccion> = ({ empresa, recargarEmpresa, registrar, alSucio }) => {
  const puede = usePuede();
  const [edicion, setEdicion] = useState<Partial<Campos>>({});
  const [errores, setErrores] = useState(false);
  const [panel, setPanel] = useState<'logo' | 'cuenta' | 'documentos' | null>(null);
  const visor = useVisorDocumento(empresa.name);

  const original: Campos = {
    razon: empresa.legalName,
    rnc: empresa.rnc,
    correo: empresa.email,
    dir: empresa.address,
    nombre: empresa.name,
    tel: empresa.phone,
    desc: empresa.description ?? '',
    banco: empresa.bank ?? '',
  };
  const valor = (k: keyof Campos): string => edicion[k] ?? original[k];
  const poner = (k: keyof Campos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setEdicion((prev) => ({ ...prev, [k]: v }));
  };
  const cambiados = (Object.keys(original) as Array<keyof Campos>).filter((k) => edicion[k] !== undefined && edicion[k] !== original[k]);

  const zonasServidor = useConsulta(() => new CompanyRepository(destinoAdmin(empresa.id)).listZones(), true);
  const sectores = useConsulta(() => sectorRepository.buscar(), true);
  const [zonas, setZonas] = useState<ZonaItem[] | null>(null);
  const zonasOriginales = useRef<ZonaItem[]>([]);
  useEffect(() => {
    if (!zonasServidor.dato) return;
    const lista = zonasServidor.dato.map<ZonaItem>((z) => ({ clave: z.id, idZona: z.id, sectorId: z.sectorId ?? '', nombre: z.zone, tienePersonal: z.staffCount > 0 }));
    zonasOriginales.current = lista;
    setZonas(lista);
  }, [zonasServidor.dato]);

  const firma = (lista: ZonaItem[]) => lista.map((z) => `${z.idZona ?? 'nueva'}:${z.sectorId}`).join('|');
  const zonasSucias = zonas !== null && firma(zonas) !== firma(zonasOriginales.current);
  const sucio = cambiados.length > 0 || zonasSucias;
  useEffect(() => {
    alSucio(sucio);
  }, [sucio, alSucio]);

  const nombreSector = (id: string) => (sectores.dato ?? []).find((s) => s.id === id)?.name ?? '';

  const validar = (): string | null => {
    setErrores(true);
    const rnc = valor('rnc').trim();
    if (!new RegExp(PATRON_RNC).test(rnc)) return 'Revisa el RNC.';
    if (!valor('razon').trim()) return 'Escribe la razón social.';
    if (!new RegExp(PATRON_CORREO).test(valor('correo').trim())) return 'Escribe un correo empresarial válido.';
    if (!valor('dir').trim()) return 'Escribe la dirección fiscal.';
    if (valor('nombre').trim().length < 2) return 'Escribe el nombre comercial.';
    if (!new RegExp(PATRON_TELEFONO_EMPRESA).test(valor('tel').trim())) return 'Escribe un teléfono de contacto válido.';
    if (valor('banco').trim() && valor('banco').trim().length < 2) return 'El banco necesita al menos 2 caracteres.';
    if ((zonas ?? []).some((z) => !z.sectorId && !z.idZona)) return 'Elige el sector de cada zona nueva.';
    return null;
  };

  const operaciones = (motivo: string): Operacion[] => {
    const ops: Operacion[] = [];
    if (cambiados.length > 0) {
      const cuerpo: Record<string, string | null> = {};
      if (cambiados.includes('razon')) cuerpo.razonSocial = valor('razon').trim();
      if (cambiados.includes('rnc')) cuerpo.rnc = valor('rnc').trim();
      if (cambiados.includes('correo')) cuerpo.correoEmpresarial = valor('correo').trim();
      if (cambiados.includes('dir')) cuerpo.direccionFiscal = valor('dir').trim();
      if (cambiados.includes('nombre')) cuerpo.nombreComercial = valor('nombre').trim();
      if (cambiados.includes('tel')) cuerpo.telefonoContacto = valor('tel').trim();
      if (cambiados.includes('desc')) cuerpo.descripcion = valor('desc').trim() || null;
      if (cambiados.includes('banco')) cuerpo.banco = valor('banco').trim() || null;
      ops.push({
        clave: `perfil:${JSON.stringify(cuerpo)}`,
        texto: 'Guardar los datos de la empresa',
        ejecutar: async () => {
          await new CompanyRepository(destinoAdmin(empresa.id, motivo)).guardarPerfil({ ...cuerpo, motivo } as Parameters<CompanyRepository['guardarPerfil']>[0]);
        },
      });
    }
    const repo = new CompanyRepository(destinoAdmin(empresa.id, motivo));
    const actuales = zonas ?? [];
    const originales = zonasOriginales.current;
    for (const o of originales) {
      if (!actuales.some((z) => z.idZona === o.idZona)) {
        ops.push({ clave: `zona-borrar:${o.idZona}`, texto: `Borrar la zona ${o.nombre ?? ''}`.trim(), ejecutar: () => repo.deleteZone(o.idZona as string, o.nombre) });
      }
    }
    for (const z of actuales) {
      const sector = nombreSector(z.sectorId);
      if (!z.idZona) {
        ops.push({ clave: `zona-nueva:${z.sectorId}`, texto: `Agregar la zona ${sector}`.trim(), ejecutar: async () => void (await repo.createZone({ sectorId: z.sectorId, sectorName: sector })) });
      } else {
        const antes = originales.find((o) => o.idZona === z.idZona);
        if (antes && z.sectorId && antes.sectorId !== z.sectorId) {
          ops.push({
            clave: `zona-cambiar:${z.idZona}:${z.sectorId}`,
            texto: `Cambiar la zona a ${sector}`.trim(),
            ejecutar: async () => void (await repo.updateZone(z.idZona as string, { sectorId: z.sectorId, sectorName: sector })),
          });
        }
      }
    }
    return ops;
  };

  const control: ControlSeccion = { validar, operaciones };
  const ref = useRef(control);
  ref.current = control;
  useEffect(() => {
    registrar(() => ref.current);
  }, [registrar]);

  const err = (campo: boolean) => errores && campo;
  const rncMalo = !new RegExp(PATRON_RNC).test(valor('rnc').trim());
  const ultimoEnvio = [...empresa.verifications].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  const verDocumentos = puede('view_verification_documents');
  const tasa = empresa.commissionRate === null ? 'Tasa general' : `${empresa.commissionRate}%`;

  if (zonasServidor.error || sectores.error) {
    return (
      <section className="card">
        <ErrorState
          message={getErrorMessage(zonasServidor.error ?? sectores.error, 'No se pudieron cargar las zonas.')}
          onRetry={() => {
            zonasServidor.recargar();
            sectores.recargar();
          }}
        />
      </section>
    );
  }

  return (
    <div className="grid2">
      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Landmark />
          </span>
          <h3>Datos legales</h3>
        </div>
        <div className="eb">
          <div className="field">
            <label htmlFor="gd-razon">
              Razón social <span className="req">*</span>
            </label>
            <input className={cn('inp', err(!valor('razon').trim()) && 'err')} id="gd-razon" maxLength={200} value={valor('razon')} onChange={poner('razon')} />
          </div>
          <div className="frow">
            <div className="field">
              <label htmlFor="gd-rnc">
                RNC <span className="req">*</span> <span className="hint">9 u 11 dígitos, sin guiones</span>
              </label>
              <input className={cn('inp mono', err(rncMalo) && 'err')} id="gd-rnc" inputMode="numeric" value={valor('rnc')} onChange={poner('rnc')} />
            </div>
            <div className="field">
              <label htmlFor="gd-com">Comisión de Poppins</label>
              <input className="inp" id="gd-com" value={tasa} readOnly />
            </div>
          </div>
          {err(rncMalo) && (
            <div className="ferr" id="rnc-err" role="alert">
              <CircleAlert className="i14" />
              El RNC debe tener 9 u 11 dígitos.
            </div>
          )}
          <div className="field">
            <label htmlFor="gd-correo">
              Correo empresarial <span className="req">*</span>
            </label>
            <input className={cn('inp', err(!new RegExp(PATRON_CORREO).test(valor('correo').trim())) && 'err')} id="gd-correo" type="email" maxLength={254} value={valor('correo')} onChange={poner('correo')} />
          </div>
          <div className="field">
            <label htmlFor="gd-dir">
              Dirección fiscal <span className="req">*</span>
            </label>
            <input className={cn('inp', err(!valor('dir').trim()) && 'err')} id="gd-dir" maxLength={300} value={valor('dir')} onChange={poner('dir')} />
          </div>
        </div>
      </section>

      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Store />
          </span>
          <h3>Datos comerciales</h3>
        </div>
        <div className="eb">
          <div className="frow">
            <div className="field">
              <label htmlFor="gd-nombre">
                Nombre comercial <span className="req">*</span>
              </label>
              <input className={cn('inp', err(valor('nombre').trim().length < 2) && 'err')} id="gd-nombre" maxLength={200} value={valor('nombre')} onChange={poner('nombre')} />
            </div>
            <div className="field">
              <label htmlFor="gd-tel">
                Teléfono de contacto <span className="req">*</span>
              </label>
              <input className={cn('inp', err(!new RegExp(PATRON_TELEFONO_EMPRESA).test(valor('tel').trim())) && 'err')} id="gd-tel" inputMode="tel" value={valor('tel')} onChange={poner('tel')} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="gd-desc">Descripción</label>
            <textarea className="inp" id="gd-desc" maxLength={LARGO_DESCRIPCION_EMPRESA} value={valor('desc')} onChange={poner('desc')} />
          </div>
          <div className="logo-up">
            <div className="lg" style={{ background: colorEmpresa(empresa.id), overflow: 'hidden' }}>
              {empresa.logoUrl ? <img src={empresa.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : iniciales(empresa.name)}
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Logo</div>
              <div className="help">JPG o PNG cuadrado, hasta 2 MB.</div>
              <div style={{ marginTop: 8 }}>
                <button type="button" className="btn sm" onClick={() => setPanel('logo')}>
                  <Upload className="i14" />
                  Subir logo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <Wallet />
          </span>
          <h3>Cuenta para liquidaciones</h3>
        </div>
        <div className="eb">
          <div className="field">
            <label htmlFor="gd-banco">Banco</label>
            <input className={cn('inp', err(valor('banco').trim().length === 1) && 'err')} id="gd-banco" maxLength={100} placeholder="Nombre del banco" value={valor('banco')} onChange={poner('banco')} />
          </div>
          <div className="field">
            <label>Número de cuenta</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: 14 }}>
                {empresa.maskedAccountNumber ?? 'Sin cuenta registrada'}
              </span>
              <button type="button" className="btn sm" onClick={() => setPanel('cuenta')}>
                <Pencil className="i14" />
                Cambiar cuenta
              </button>
            </div>
            <span className="help">Solo viaja si escribes una cuenta nueva; vacía no borra la actual.</span>
          </div>
        </div>
      </section>

      <section className="ecard">
        <div className="eh">
          <span className="ico">
            <FolderOpen />
          </span>
          <h3>Documentos de verificación</h3>
          {empresa.status === 'pendiente' && (
            <span className="r">
              <button type="button" className="btn sm pri" onClick={() => setPanel('documentos')}>
                <Upload className="i14" />
                Subir los tres
              </button>
            </span>
          )}
        </div>
        <div className="eb">
          {TIPOS_DOCUMENTO.map((tipo) => {
            const doc = ultimoEnvio?.documents.find((d) => d.type === tipo);
            return (
              <div className="drop" key={tipo}>
                <span className="fi">
                  <FileText />
                </span>
                <div>
                  <div className="n">{etiquetaDocumento(tipo)}</div>
                  <div className="s">{doc && ultimoEnvio ? `Enviado ${fechaLarga(fechaSD(ultimoEnvio.submittedAt))}` : 'Sin enviar'}</div>
                </div>
                <div className="r">
                  {doc && verDocumentos && (
                    <button type="button" className="btn sm" onClick={() => void visor.ver(doc.id, tipo)}>
                      <Eye className="i14" />
                      Ver
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ecard span2">
        <div className="eh">
          <span className="ico">
            <MapPin />
          </span>
          <h3>Zonas de cobertura</h3>
          <span className="r">
            {zonas?.length ?? 0} {zonas?.length === 1 ? 'zona' : 'zonas'}
          </span>
        </div>
        <div className="eb">
          <div className="grid3" id="zones">
            {(zonas ?? []).map((z, i) => (
              <div className="item" key={z.clave}>
                <div className="it">
                  <MapPin className="i14" />
                  Zona {i + 1}
                  <span className="r">
                    <button
                      type="button"
                      className="xbtn"
                      disabled={z.tienePersonal}
                      title={z.tienePersonal ? 'Tiene personal asignado: cámbialo de zona antes de borrarla.' : undefined}
                      onClick={() => setZonas((lista) => (lista ?? []).filter((x) => x.clave !== z.clave))}
                    >
                      <X />
                      Eliminar
                    </button>
                  </span>
                </div>
                <div className="field">
                  <label htmlFor={`gd-sector-${z.clave}`}>Sector</label>
                  <select
                    className={cn('inp', err(!z.sectorId && !z.idZona) && 'err')}
                    id={`gd-sector-${z.clave}`}
                    value={z.sectorId}
                    onChange={(e) => setZonas((lista) => (lista ?? []).map((x) => (x.clave === z.clave ? { ...x, sectorId: e.target.value } : x)))}
                  >
                    {!z.sectorId && (
                      <option value="" disabled={!z.idZona}>
                        {z.nombre ? `${z.nombre} (de antes de la lista)` : 'Elige el sector'}
                      </option>
                    )}
                    {(sectores.dato ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Provincia</label>
                  <input className="inp" value={(sectores.dato ?? []).find((s) => s.id === z.sectorId)?.province ?? empresa.zones.find((x) => x.id === z.idZona)?.province ?? ''} readOnly />
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="addbtn"
            onClick={() => setZonas((lista) => [...(lista ?? []), { clave: `nueva-${++contador}`, sectorId: '' }])}
          >
            <Plus className="i14" />
            Agregar zona
          </button>
        </div>
      </section>

      {panel === 'logo' && (
        <PanelLogo
          empresa={empresa}
          alCerrar={() => setPanel(null)}
          alSubir={() => {
            setPanel(null);
            recargarEmpresa();
          }}
        />
      )}
      {panel === 'cuenta' && (
        <PanelCuenta
          empresa={empresa}
          alCerrar={() => setPanel(null)}
          alGuardar={() => {
            setPanel(null);
            setEdicion((prev) => ({ ...prev, banco: undefined }));
            recargarEmpresa();
          }}
        />
      )}
      {panel === 'documentos' && (
        <PanelSubirDocumentos
          empresa={empresa}
          alCerrar={() => setPanel(null)}
          alSubir={() => {
            setPanel(null);
            recargarEmpresa();
          }}
        />
      )}
      {visor.visor}
    </div>
  );
};
