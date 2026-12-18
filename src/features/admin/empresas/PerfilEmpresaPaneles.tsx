import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote, CircleAlert, Clock, ExternalLink, Eye, FileText, FolderOpen, History, Landmark, Map as MapaIcono, MapPin, Pencil, Percent,
  Store, Undo2, Wallet, X, Check,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, FormError } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { Avatar } from '@/components/ui/Persona';
import { Estrellas } from '@/components/ui/Estrellas';
import { Paginador } from '@/components/ui/Paginador';
import { ListaDatos, Tarjeta } from '@/components/ui/Tarjeta';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { ESTADO_RESERVA, LIQUIDACION, MODERACION, VERIFICACION } from '@/components/ui/estadosInsignia';
import { useConsulta } from '@/hooks/useConsulta';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';
import { getErrorMessage } from '@/lib/api';
import { CatalogRepository } from '@/repositories/catalogRepository';
import { ResponsablesRepository } from '@/repositories/responsablesRepository';
import { StaffRepository } from '@/repositories/staffRepository';
import { dineroRD, fechaLarga } from '@/utils/formato';
import { fechaSD } from '@/utils/dates';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { fechaDeReserva, fechaHoraDeReserva, horaDeReserva } from '@/features/reservas/formato';
import { adminAuditRepo, adminBookingRepo, adminFinanceRepo, adminReviewRepo, adminVerificationRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import { etiquetaAccion } from '../components/acciones';
import { mensajeError } from '../components/Lista';
import { useListaServidor, useParamsUrl } from '../hooks';
import { MOTIVO_MIN } from '../gestion/motivo';
import type { AdminBookingRow, AdminCompanyDetail, AdminPayment, AuditEvent, VerificationRow } from '../types';
import { DISPONIBILIDAD_ETIQUETA } from '../usuarios/comun';
import { iconoAccion } from '../usuarios/PerfilPaneles';
import { TONO_RESPONSABLE } from './comun';
import { etiquetaDocumento } from './PanelesEmpresa';

const COLOR_PERSONAL = '#CE4257';
const COLOR_RESPONSABLE = '#720026';

/** «Cargando / error / vacío» de una tarjeta de tabla (el patrón de las pestañas del perfil). */
function EstadoCuerpo({ cargando, error, vacio, alReintentar, mensaje, children }: {
  cargando: boolean;
  error: unknown;
  vacio: { titulo: string; descripcion: string } | null;
  alReintentar: () => void;
  mensaje: string;
  children: React.ReactNode;
}) {
  if (cargando) return <TarjetaTablaEsqueleto filas={4} />;
  if (error) return <ErrorState message={mensajeError(error, mensaje)} onRetry={alReintentar} />;
  if (vacio) return <EmptyState title={vacio.titulo} description={vacio.descripcion} />;
  return <>{children}</>;
}

/* ------------------------------ V02 y V04 · Información general ------------------------------ */

/** M08-V02 y V04 · Datos legales, datos comerciales, comisión, cuenta para liquidaciones (enmascarada) y zonas. */
export const PestanaGeneral: React.FC<{ empresa: AdminCompanyDetail; tasaGeneral: number | null; alAjustarComision: () => void }> = ({
  empresa,
  tasaGeneral,
  alAjustarComision,
}) => {
  const puede = usePuede();
  const gestiona = puede('manage_companies');
  const base = `/admin/empresas/${empresa.id}`;
  const tasa = empresa.commissionRate ?? tasaGeneral;

  return (
    <div className="grid2">
      <Tarjeta
        titulo="Datos legales"
        icono={<Landmark />}
        derecha={
          gestiona && (
            <Link className="btn sm" to={`${base}/gestion/datos`}>
              <Pencil className="i14" />
              Editar
            </Link>
          )
        }
      >
        <ListaDatos
          filas={[
            ['Razón social', empresa.legalName],
            ['RNC', <span className="mono" key="rnc">{empresa.rnc}</span>],
            ['Correo empresarial', empresa.email],
            ['Dirección fiscal', empresa.address],
            ['Alta', fechaLarga(fechaSD(empresa.createdAt))],
            ['Certificada', empresa.certifiedAt ? fechaLarga(fechaSD(empresa.certifiedAt)) : null],
          ]}
        />
      </Tarjeta>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Tarjeta titulo="Datos comerciales" icono={<Store />}>
          <ListaDatos
            filas={[
              ['Nombre comercial', empresa.name],
              ['Teléfono', empresa.phone],
              ['Descripción', empresa.description || null],
            ]}
          />
        </Tarjeta>
        <Tarjeta
          titulo="Comisión"
          icono={<Percent />}
          derecha={
            puede('finance_operations') && (
              <button type="button" className="btn sm" onClick={alAjustarComision}>
                <Pencil className="i14" />
                Ajustar
              </button>
            )
          }
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--wine)' }}>{tasa === null ? '—' : `${tasa}%`}</span>
            <span className="muted">{empresa.commissionRate === null ? 'Usa la comisión general de la plataforma.' : 'Tasa propia vigente.'}</span>
          </div>
        </Tarjeta>
        <Tarjeta titulo="Cuenta para liquidaciones" icono={<Wallet />}>
          <ListaDatos
            filas={[
              ['Banco', empresa.bank],
              ['Número de cuenta', empresa.maskedAccountNumber ? <span className="mono" key="cta">{empresa.maskedAccountNumber}</span> : null],
            ]}
          />
        </Tarjeta>
      </div>
      <div className="span2">
        <Tarjeta
          titulo="Zonas de cobertura"
          icono={<MapaIcono />}
          derecha={
            gestiona && (
              <Link className="btn sm" to={`${base}/gestion/datos`}>
                <Pencil className="i14" />
                Gestionar zonas
              </Link>
            )
          }
        >
          {empresa.zones.length === 0 ? (
            <span className="faint">Sin zonas de cobertura.</span>
          ) : (
            <div className="chips">
              {empresa.zones.map((z) => (
                <span className="chip" key={z.id}>
                  <MapPin className="i14" />
                  {z.zone} · {z.province}
                </span>
              ))}
            </div>
          )}
        </Tarjeta>
      </div>
    </div>
  );
};

/* ------------------------------------ V09 · Reservas ------------------------------------ */

const ESTADOS_RESERVA_EMPRESA: Array<[string, string]> = [
  ['confirmada', 'Confirmadas'],
  ['completada', 'Completadas'],
  ['cancelada', 'Canceladas'],
];

/** M08-V09 · Reservas de la empresa (`GET /admin/reservas?idEmpresa`), con chips de estado reales, búsqueda por código y «Abrir en Reservas». */
export const PestanaReservas: React.FC<{ idEmpresa: string }> = ({ idEmpresa }) => {
  const url = useParamsUrl();
  const navigate = useNavigate();
  const estado = url.get('estado');
  const codigo = url.get('codigo');

  const pedir = (e: string, pagina: number, limite: number) =>
    adminBookingRepo.list({ idEmpresa, estado: (e || undefined) as AdminBookingRow['status'] | undefined, codigo: codigo || undefined, pagina, limite });

  const lista = useListaServidor(() => pedir(estado, url.pagina, TAMANO_PAGINA_ADMIN), `${idEmpresa}|${estado}|${codigo}|${url.pagina}`);
  const { contadores } = useContadoresEstado({
    estados: ['', ...ESTADOS_RESERVA_EMPRESA.map(([v]) => v)],
    clave: `empresa-reservas|${idEmpresa}|${codigo}`,
    consultar: async (e) => (await pedir(e, 1, 1)).total,
  });
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: contadores[''] ?? null },
    ...ESTADOS_RESERVA_EMPRESA.map(([valor, etiqueta]) => ({ valor, etiqueta, contador: contadores[valor] ?? null })),
  ];
  const items = lista.data?.items ?? [];

  const columnas: ColumnaTabla<AdminBookingRow>[] = [
    { clave: 'reserva', titulo: 'Reserva', celda: (b) => <b className="mono">{b.code}</b> },
    { clave: 'empresa', titulo: 'Empresa', celda: (b) => b.companyName },
    { clave: 'servicio', titulo: 'Servicio', celda: (b) => b.category },
    { clave: 'sector', titulo: 'Sector', celda: (b) => b.sector },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      celda: (b) => (
        <>
          {fechaDeReserva(b.dateTime)} <span className="muted">· {horaDeReserva(b.dateTime)}</span>
        </>
      ),
    },
    { clave: 'estado', titulo: 'Estado', celda: (b) => <Badge tono={ESTADO_RESERVA[b.status][1]}>{ESTADO_RESERVA[b.status][0]}</Badge> },
    { clave: 'total', titulo: 'Total', num: true, celda: (b) => <b>{dineroRD(b.totalRD)}</b> },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (b) => (
        <Link className="btn sm" to={`/admin/reservas/${b.id}`} onClick={(e) => e.stopPropagation()}>
          <Eye className="i14" />
          Revisar
        </Link>
      ),
    },
  ];

  return (
    <section className="card">
      <div className="ch" style={{ flexWrap: 'wrap', gap: 10 }}>
        <FiltrosEstado opciones={opciones} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} etiquetaAria="Filtrar reservas por estado" />
        <div className="r" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Buscador valor={codigo} onBuscar={(t) => url.set({ codigo: t })} etiqueta="Buscar reservas" placeholder="Código de reserva…" ocupado={lista.loading && Boolean(codigo)} />
          <Link className="btn sm" to={`/admin/reservas?idEmpresa=${idEmpresa}`}>
            <ExternalLink className="i14" />
            Abrir en Reservas
          </Link>
        </div>
      </div>
      <div className="cb flush">
        <EstadoCuerpo
          cargando={lista.loading && !lista.data}
          error={lista.error || (!lista.data && !lista.loading ? new Error() : null)}
          alReintentar={() => void lista.recargar()}
          mensaje="No se pudieron cargar las reservas."
          vacio={items.length === 0 ? { titulo: 'No se encontraron reservas', descripcion: 'Esta empresa no tiene reservas con este filtro.' } : null}
        >
          <Tabla columnas={columnas} filas={items} idFila={(b) => b.id} alAbrir={(b) => navigate(`/admin/reservas/${b.id}`)} />
          {lista.data && <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="reservas" onCambiar={url.setPagina} />}
        </EstadoCuerpo>
      </div>
    </section>
  );
};

/* ------------------------------------- V06 · Pagos ------------------------------------- */

const ESTADO_PAGO: Record<AdminPayment['status'], readonly [string, 'ok' | 'warn' | 'bad' | 'tang']> = {
  aprobado: ['Aprobado', 'ok'],
  pendiente: ['Pendiente', 'warn'],
  rechazado: ['Rechazado', 'bad'],
  reembolsado: ['Reembolsado', 'tang'],
};

/** M08-P09 · «Reembolsar {código}»: monto en RD$ (hasta lo que queda sin reembolsar) y motivo; `finance_operations`. */
const DialogoReembolso: React.FC<{ pago: AdminPayment; alCerrar: () => void; alTerminar: () => void }> = ({ pago, alCerrar, alTerminar }) => {
  const maximo = Math.max(0, Math.round((pago.chargedRD - pago.refundedRD) * 100) / 100);
  const [monto, setMonto] = useState(String(maximo));
  const [motivo, setMotivo] = useState('');
  const [errorMonto, setErrorMonto] = useState(false);
  const [errorMotivo, setErrorMotivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  const confirmar = async () => {
    const valor = Number(monto);
    const montoMalo = !(valor > 0 && valor <= maximo);
    const motivoMalo = motivo.trim().length < MOTIVO_MIN;
    setErrorMonto(montoMalo);
    setErrorMotivo(motivoMalo);
    if (montoMalo || motivoMalo) return;
    setTrabajando(true);
    setError(null);
    try {
      await adminFinanceRepo.refundPayment(pago.id, { montoRD: valor, motivo: motivo.trim() });
      showToast(`Enviamos el reembolso de ${dineroRD(valor)} a la pasarela.`, 'warning');
      alTerminar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo procesar el reembolso.'));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<Undo2 />}
      variant="danger"
      title={`Reembolsar ${pago.bookingCode}`}
      description={`Pago aprobado por ${dineroRD(pago.chargedRD)}. La comisión y el neto se recalculan sobre lo que quede retenido.`}
      confirmLabel="Confirmar reembolso"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={() => !trabajando && alCerrar()}
    >
      <div className="field">
        <label htmlFor="rf-monto">
          Monto a reembolsar en RD$ <span className="req">*</span>
        </label>
        <input
          id="rf-monto"
          className={cn('inp', errorMonto && 'err')}
          type="number"
          min={1}
          max={maximo}
          step="0.01"
          value={monto}
          onChange={(e) => {
            setMonto(e.target.value);
            setErrorMonto(false);
          }}
        />
        {errorMonto && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe un monto entre 1 y {dineroRD(maximo)}.
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor="rf-motivo">
          Motivo del reembolso <span className="req">*</span>
        </label>
        <textarea
          id="rf-motivo"
          className={cn('inp', errorMotivo && 'err')}
          maxLength={500}
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value);
            setErrorMotivo(false);
          }}
        />
        {errorMotivo && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe el motivo: al menos {MOTIVO_MIN} caracteres.
          </div>
        )}
      </div>
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  );
};

/** M08-V06 · Pagos de la empresa: totales de BE-015 (`resumen`, de todo el filtro) y la tabla; «Reembolsar» con `finance_operations`. */
export const PestanaPagos: React.FC<{ idEmpresa: string; alCambiar: () => void }> = ({ idEmpresa, alCambiar }) => {
  const url = useParamsUrl();
  const navigate = useNavigate();
  const puede = usePuede();
  const [reembolsando, setReembolsando] = useState<AdminPayment | null>(null);
  const lista = useListaServidor(() => adminFinanceRepo.listPayments({ idEmpresa, pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }), `${idEmpresa}|${url.pagina}`);
  const resumen = lista.data?.summary;
  const items = lista.data?.items ?? [];
  const reembolsa = puede('finance_operations');

  const columnas: ColumnaTabla<AdminPayment>[] = [
    { clave: 'reserva', titulo: 'Reserva', celda: (p) => <b className="mono">{p.bookingCode}</b> },
    { clave: 'empresa', titulo: 'Empresa', celda: (p) => p.companyName },
    { clave: 'fecha', titulo: 'Fecha', celda: (p) => fechaLarga(fechaSD(p.transactionAt ?? p.createdAt)) },
    { clave: 'cobrado', titulo: 'Cobrado', num: true, celda: (p) => dineroRD(p.chargedRD) },
    { clave: 'comision', titulo: 'Comisión', num: true, celda: (p) => dineroRD(p.commissionRD) },
    { clave: 'neto', titulo: 'Neto', num: true, celda: (p) => <b>{dineroRD(p.netRD)}</b> },
    { clave: 'reembolsado', titulo: 'Reembolsado', num: true, celda: (p) => dineroRD(p.refundedRD) },
    { clave: 'estado', titulo: 'Estado', celda: (p) => <Badge tono={ESTADO_PAGO[p.status][1]}>{ESTADO_PAGO[p.status][0]}</Badge> },
    { clave: 'liquidacion', titulo: 'Liquidación', celda: (p) => <Badge tono={LIQUIDACION[p.settlement][1]}>{LIQUIDACION[p.settlement][0]}</Badge> },
    {
      clave: 'accion',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (p) =>
        reembolsa && p.status === 'aprobado' ? (
          <button
            type="button"
            className="btn sm"
            onClick={(e) => {
              e.stopPropagation();
              setReembolsando(p);
            }}
          >
            <Undo2 className="i14" />
            Reembolsar
          </button>
        ) : null,
    },
  ];

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Mosaicos
          items={[
            { icono: <Banknote />, color: 'wine', valor: resumen ? dineroRD(resumen.grossRD) : '—', etiqueta: 'Cobrado', sub: resumen ? `${resumen.count} ${resumen.count === 1 ? 'pago' : 'pagos'}` : undefined, tonoSub: 'neu', cargando: lista.loading && !lista.data, error: Boolean(lista.error) && !lista.data, alReintentar: () => void lista.recargar() },
            { icono: <Percent />, color: 'tang', valor: resumen ? dineroRD(resumen.commissionRD) : '—', etiqueta: 'Comisión de Poppins', cargando: lista.loading && !lista.data, error: Boolean(lista.error) && !lista.data, alReintentar: () => void lista.recargar() },
            { icono: <Wallet />, color: 'ok', valor: resumen ? dineroRD(resumen.netRD) : '—', etiqueta: 'Neto para la empresa', cargando: lista.loading && !lista.data, error: Boolean(lista.error) && !lista.data, alReintentar: () => void lista.recargar() },
            { icono: <Undo2 />, color: 'bad', valor: resumen ? dineroRD(resumen.refundedRD) : '—', etiqueta: 'Reembolsado', cargando: lista.loading && !lista.data, error: Boolean(lista.error) && !lista.data, alReintentar: () => void lista.recargar() },
          ]}
        />
      </div>
      <Tarjeta
        titulo="Pagos de esta empresa"
        plana
        derecha={
          <Link className="btn sm" to="/admin/pagos">
            <ExternalLink className="i14" />
            Abrir en Finanzas
          </Link>
        }
      >
        <EstadoCuerpo
          cargando={lista.loading && !lista.data}
          error={lista.error || (!lista.data && !lista.loading ? new Error() : null)}
          alReintentar={() => void lista.recargar()}
          mensaje="No se pudieron cargar los pagos."
          vacio={items.length === 0 ? { titulo: 'Sin pagos', descripcion: 'Esta empresa todavía no tiene pagos.' } : null}
        >
          <Tabla columnas={columnas} filas={items} idFila={(p) => p.id} alAbrir={(p) => navigate(`/admin/reservas/${p.bookingId}`)} />
          {lista.data && <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="pagos" onCambiar={url.setPagina} />}
        </EstadoCuerpo>
      </Tarjeta>
      {reembolsando && (
        <DialogoReembolso
          pago={reembolsando}
          alCerrar={() => setReembolsando(null)}
          alTerminar={() => {
            setReembolsando(null);
            void lista.recargar();
            alCambiar();
          }}
        />
      )}
    </>
  );
};

/* ---------------------------------- V03 · Verificación ---------------------------------- */

const ESTADO_VERIFICACION_EMPRESA = {
  pendiente: ['En revisión', 'warn'],
  aprobada: ['Aprobada', 'ok'],
  rechazada: ['Rechazada', 'bad'],
} as const;

const ICONO_VERIFICACION = { pendiente: Clock, aprobada: Check, rechazada: X } as const;

/** M08-V03 · Expediente de la empresa (envíos con sus documentos, P06/P07 al abrir uno) y verificaciones del personal. */
export const PestanaVerificacion: React.FC<{
  empresa: AdminCompanyDetail;
  alVerDocumento: (idDocumento: string, tipo: string) => void;
  alSubirDocumentos: () => void;
}> = ({ empresa, alVerDocumento, alSubirDocumentos }) => {
  const puede = usePuede();
  const verPersonal = puede('certify_companies');
  const verDocumentos = puede('view_verification_documents');
  const personal = useListaServidor(
    () => adminVerificationRepo.list({ tipo: 'personal', idEmpresa: empresa.id, pagina: 1, limite: 20 }),
    empresa.id,
    false,
    verPersonal
  );
  const filas = personal.data?.items ?? [];
  const porRevisar = filas.filter((v) => v.status === 'pendiente').length;
  const envios = [...empresa.verifications].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const columnas: ColumnaTabla<VerificationRow>[] = [
    {
      clave: 'persona',
      titulo: 'Persona',
      sinEtiqueta: true,
      celda: (v) => (
        <div className="person">
          <Avatar nombre={v.name} color={COLOR_PERSONAL} />
          <div>
            <div className="n">{v.name}</div>
          </div>
        </div>
      ),
    },
    { clave: 'estado', titulo: 'Estado', celda: (v) => <Badge tono={VERIFICACION[v.status][1]}>{VERIFICACION[v.status][0]}</Badge> },
    { clave: 'enviada', titulo: 'Enviada', celda: (v) => fechaLarga(fechaSD(v.submittedAt)) },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (v) => (
        <Link className="btn sm" to={`/admin/verificaciones/${v.id}`}>
          <Eye className="i14" />
          Revisar
        </Link>
      ),
    },
  ];

  return (
    <div className="grid2">
      <Tarjeta
        titulo="Expediente de la empresa"
        icono={<FolderOpen />}
        derecha={
          empresa.status === 'pendiente' &&
          puede('manage_companies') && (
            <button type="button" className="btn sm pri" onClick={alSubirDocumentos}>
              <FileText className="i14" />
              Subir documentos
            </button>
          )
        }
      >
        {envios.length === 0 ? (
          <span className="faint">Todavía no ha enviado documentos.</span>
        ) : (
          <ul className="tl">
            {envios.map((v) => {
              const Icono = ICONO_VERIFICACION[v.status];
              const [etiqueta, tono] = ESTADO_VERIFICACION_EMPRESA[v.status];
              return (
                <li key={v.id}>
                  <span className="dotc">
                    <Icono />
                  </span>
                  <div>
                    <div className="t">
                      <Badge tono={tono}>{etiqueta}</Badge>
                    </div>
                    <div className="s">
                      Enviado {fechaHoraDeReserva(v.submittedAt)}
                      {v.decidedAt && <> · Decidido {fechaHoraDeReserva(v.decidedAt)}</>}
                    </div>
                    {v.observations && (
                      <div className="s">
                        Observaciones: <i>“{v.observations}”</i>
                      </div>
                    )}
                    <div className="chips" style={{ marginTop: 8 }}>
                      {v.documents.map((d) =>
                        verDocumentos ? (
                          <button type="button" className="btn sm" key={d.id} onClick={() => alVerDocumento(d.id, d.type)}>
                            <FileText className="i14" />
                            Ver {etiquetaDocumento(d.type).toLowerCase()}
                          </button>
                        ) : (
                          <span className="chip" key={d.id}>
                            <FileText className="i14" />
                            {etiquetaDocumento(d.type)}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>
      <Tarjeta
        titulo="Verificaciones del personal"
        plana
        derecha={porRevisar > 0 ? <Badge tono="warn">{porRevisar} por revisar</Badge> : undefined}
      >
        {!verPersonal ? (
          <EmptyState title="Sin acceso" description="Las verificaciones del personal las revisan operaciones y el superadministrador." />
        ) : (
          <EstadoCuerpo
            cargando={personal.loading && !personal.data}
            error={personal.error}
            alReintentar={() => void personal.recargar()}
            mensaje="No se pudieron cargar las verificaciones del personal."
            vacio={filas.length === 0 ? { titulo: 'Sin envíos del personal', descripcion: '' } : null}
          >
            <Tabla columnas={columnas} filas={filas} idFila={(v) => v.id} />
          </EstadoCuerpo>
        )}
      </Tarjeta>
    </div>
  );
};

/* ------------------------------------ V07 · Personal ------------------------------------ */

/** M08-V07 · Personal de la empresa (`GET /admin/empresas/{id}/personal`, `view_accounts`). */
export const PestanaPersonal: React.FC<{ empresa: AdminCompanyDetail }> = ({ empresa }) => {
  const puede = usePuede();
  const personal = useConsulta(
    () => new StaffRepository({ tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) }).list(),
    true
  );
  const lista = personal.dato ?? [];
  const columnas: ColumnaTabla<(typeof lista)[number]>[] = [
    {
      clave: 'persona',
      titulo: 'Persona',
      sinEtiqueta: true,
      celda: (p) => (
        <div className="person">
          <Avatar nombre={p.name} color={COLOR_PERSONAL} />
          <div>
            <div className="n">{p.name}</div>
            <div className="e">{p.email}</div>
          </div>
        </div>
      ),
    },
    { clave: 'zona', titulo: 'Zona', celda: (p) => p.zone },
    { clave: 'verificacion', titulo: 'Verificación', celda: (p) => <Badge tono={VERIFICACION[p.status][1]}>{VERIFICACION[p.status][0]}</Badge> },
    { clave: 'disponibilidad', titulo: 'Disponibilidad', celda: (p) => DISPONIBILIDAD_ETIQUETA[p.availability] ?? p.availability },
    { clave: 'cuenta', titulo: 'Cuenta', celda: (p) => (p.accountStatus === 'activa' ? <Badge tono="ok">Activa</Badge> : <Badge tono="bad">Suspendida</Badge>) },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (p) => (
        <Link className="btn sm" to={`/admin/usuarios/personal/${p.id}`}>
          <Eye className="i14" />
          Ver cuenta
        </Link>
      ),
    },
  ];
  return (
    <Tarjeta
      titulo="Personal"
      plana
      derecha={
        puede('manage_companies') && (
          <Link className="btn sm" to={`/admin/empresas/${empresa.id}/gestion/personal`}>
            <Pencil className="i14" />
            Gestionar personal
          </Link>
        )
      }
    >
      <EstadoCuerpo
        cargando={personal.cargando && !personal.dato}
        error={personal.error}
        alReintentar={personal.recargar}
        mensaje="No se pudo cargar el personal."
        vacio={lista.length === 0 ? { titulo: 'Sin personal', descripcion: 'Esta empresa todavía no tiene personal registrado.' } : null}
      >
        <Tabla columnas={columnas} filas={lista} idFila={(p) => p.id} />
      </EstadoCuerpo>
    </Tarjeta>
  );
};

/* ---------------------------------- V10 · Responsables ---------------------------------- */

/** M08-V10 · Responsables del portal (`GET /admin/empresas/{id}/responsables`). */
export const PestanaResponsables: React.FC<{ empresa: AdminCompanyDetail; alCargar?: (total: number) => void }> = ({ empresa, alCargar }) => {
  const puede = usePuede();
  const responsables = useConsulta(
    () => new ResponsablesRepository({ tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) }).list(),
    true
  );
  const lista = responsables.dato ?? [];
  useEffect(() => {
    if (responsables.dato) alCargar?.(responsables.dato.length);
  }, [responsables.dato, alCargar]);
  const columnas: ColumnaTabla<(typeof lista)[number]>[] = [
    {
      clave: 'nombre',
      titulo: 'Nombre',
      sinEtiqueta: true,
      celda: (r) => (
        <div className="person">
          <Avatar nombre={`${r.firstName} ${r.lastName}`} color={COLOR_RESPONSABLE} />
          <div>
            <div className="n">
              {r.firstName} {r.lastName}
            </div>
            <div className="e">{r.phone || 'Sin teléfono'}</div>
          </div>
        </div>
      ),
    },
    { clave: 'correo', titulo: 'Correo', celda: (r) => r.email },
    { clave: 'estado', titulo: 'Estado', celda: (r) => <Badge tono={(TONO_RESPONSABLE[r.status] ?? ['', 'neu'])[1]}>{(TONO_RESPONSABLE[r.status] ?? [r.status])[0]}</Badge> },
    { clave: 'desde', titulo: 'Activo desde', celda: (r) => (r.activatedAt ? fechaLarga(fechaSD(r.activatedAt)) : <span className="faint">Pendiente</span>) },
    {
      clave: 'ver',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (r) =>
        puede('view_accounts') ? (
          <Link className="btn sm" to={`/admin/usuarios/responsable/${r.id}`}>
            <Eye className="i14" />
            Ver cuenta
          </Link>
        ) : null,
    },
  ];
  return (
    <Tarjeta
      titulo="Responsables del portal"
      plana
      derecha={
        puede('manage_companies') && (
          <Link className="btn sm" to={`/admin/empresas/${empresa.id}/gestion/responsables`}>
            <Pencil className="i14" />
            Gestionar
          </Link>
        )
      }
    >
      <EstadoCuerpo
        cargando={responsables.cargando && !responsables.dato}
        error={responsables.error}
        alReintentar={responsables.recargar}
        mensaje="No se pudieron cargar los responsables."
        vacio={lista.length === 0 ? { titulo: 'Sin responsables', descripcion: '' } : null}
      >
        <Tabla columnas={columnas} filas={lista} idFila={(r) => r.id} />
      </EstadoCuerpo>
    </Tarjeta>
  );
};

/* ----------------------------------- V11 · Servicios ----------------------------------- */

const horas = (minutos: number) => `${Number((minutos / 60).toFixed(2))} h`;

/** M08-V11 · Servicios del catálogo y adicionales de la empresa, en solo lectura (se editan en Gestionar). */
export const PestanaServicios: React.FC<{ empresa: AdminCompanyDetail }> = ({ empresa }) => {
  const puede = usePuede();
  const destino = { tipo: 'admin', idEmpresa: empresa.id, pedirMotivo: () => Promise.reject(new Error('Falta el motivo.')) } as const;
  const servicios = useConsulta(() => new CatalogRepository(destino).list(), true);
  const adicionales = useConsulta(() => new CatalogRepository(destino).listAddons(), true);
  const estado = (ofrecido: boolean, pausado: boolean) =>
    ofrecido ? (pausado ? <Badge tono="warn">Pausado</Badge> : <Badge tono="ok">Ofrecido</Badge>) : <Badge tono="neu">No ofrecido</Badge>;
  const listaS = servicios.dato ?? [];
  const listaA = adicionales.dato ?? [];

  return (
    <div className="grid2">
      <Tarjeta
        titulo="Servicios del catálogo"
        plana
        derecha={
          puede('manage_companies') && (
            <Link className="btn sm" to={`/admin/empresas/${empresa.id}/gestion/servicios`}>
              <Pencil className="i14" />
              Editar
            </Link>
          )
        }
      >
        <EstadoCuerpo
          cargando={servicios.cargando && !servicios.dato}
          error={servicios.error}
          alReintentar={servicios.recargar}
          mensaje="No se pudieron cargar los servicios."
          vacio={listaS.length === 0 ? { titulo: 'Sin servicios', descripcion: 'El catálogo no tiene servicios.' } : null}
        >
          <Tabla
            columnas={[
              { clave: 'servicio', titulo: 'Servicio', celda: (s) => <b>{s.name}</b> },
              { clave: 'estado', titulo: 'Estado', celda: (s) => estado(s.offered, s.paused) },
              { clave: 'precio', titulo: 'Precio base', num: true, celda: (s) => (s.price ? dineroRD(s.price) : '—') },
              { clave: 'duracion', titulo: 'Duración', num: true, celda: (s) => (s.durationMinutes ? horas(s.durationMinutes) : '—') },
            ]}
            filas={listaS}
            idFila={(s) => s.id}
          />
        </EstadoCuerpo>
      </Tarjeta>
      <Tarjeta titulo="Adicionales" plana>
        <EstadoCuerpo
          cargando={adicionales.cargando && !adicionales.dato}
          error={adicionales.error}
          alReintentar={adicionales.recargar}
          mensaje="No se pudieron cargar los adicionales."
          vacio={listaA.length === 0 ? { titulo: 'Sin adicionales', descripcion: 'El catálogo no tiene servicios adicionales.' } : null}
        >
          <Tabla
            columnas={[
              { clave: 'adicional', titulo: 'Adicional', celda: (a) => <b>{a.name}</b> },
              { clave: 'estado', titulo: 'Estado', celda: (a) => estado(a.offered, a.paused) },
              { clave: 'precio', titulo: 'Precio', num: true, celda: (a) => (a.price ? dineroRD(a.price) : '—') },
            ]}
            filas={listaA}
            idFila={(a) => a.id}
          />
        </EstadoCuerpo>
      </Tarjeta>
    </div>
  );
};

/* ------------------------------------ V08 · Reseñas ------------------------------------ */

/**
 * M08-V08 · Reseñas de la empresa. El promedio y el total salen del detalle de la empresa; la distribución, de una consulta por estrella
 * (`total` con `calificacion`); las últimas, de `GET /admin/resenas?idEmpresa` (`support_operations`).
 */
export const PestanaResenas: React.FC<{ empresa: AdminCompanyDetail }> = ({ empresa }) => {
  const puede = usePuede();
  const navigate = useNavigate();
  const n = empresa.totalReviews;
  const ultimas = useConsulta(() => adminReviewRepo.list({ idEmpresa: empresa.id, pagina: 1, limite: 6 }), n > 0);
  const distribucion = useConsulta(
    async () => Promise.all([5, 4, 3, 2, 1].map(async (estrellas) => [estrellas, (await adminReviewRepo.list({ idEmpresa: empresa.id, calificacion: estrellas, pagina: 1, limite: 1 })).total] as const)),
    n > 0
  );

  if (n === 0) {
    return (
      <Tarjeta titulo="Reseñas" plana>
        <EmptyState title="Sin reseñas todavía" description="Aparecen cuando los hogares califican un servicio completado." />
      </Tarjeta>
    );
  }
  const items = ultimas.dato?.items ?? [];

  return (
    <div className="grid3">
      <section className="card">
        <div className="cb" style={{ padding: 20 }}>
          <div className="muted" style={{ fontSize: 11.5 }}>
            Promedio
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--wine)', lineHeight: 1.1 }}>{empresa.rating.toFixed(1)}</div>
          <Estrellas valor={empresa.rating} />
          <div className="muted" style={{ margin: '6px 0 14px' }}>
            {n} {n === 1 ? 'reseña' : 'reseñas'}
          </div>
          {(distribucion.dato ?? [5, 4, 3, 2, 1].map((s) => [s, null] as const)).map(([estrellas, cantidad]) => (
            <div key={estrellas} style={{ display: 'grid', gridTemplateColumns: '14px 1fr 20px', gap: 8, alignItems: 'center', fontSize: 11.5, marginBottom: 6 }}>
              <span>{estrellas}</span>
              <div className="bar">
                <span style={{ width: `${cantidad === null ? 0 : (cantidad / n) * 100}%` }} />
              </div>
              <span className="muted">{cantidad ?? '—'}</span>
            </div>
          ))}
        </div>
      </section>
      <div style={{ gridColumn: 'span 2' }}>
        <Tarjeta
          titulo="Últimas reseñas"
          plana
          derecha={
            puede('support_operations') && (
              <Link className="btn sm" to={`/admin/resenas`}>
                <ExternalLink className="i14" />
                Moderar
              </Link>
            )
          }
        >
          {!puede('support_operations') ? (
            <EmptyState title="Sin acceso" description="Las reseñas las consultan soporte, operaciones y el superadministrador." />
          ) : (
            <EstadoCuerpo
              cargando={ultimas.cargando && !ultimas.dato}
              error={ultimas.error}
              alReintentar={ultimas.recargar}
              mensaje="No se pudieron cargar las reseñas."
              vacio={items.length === 0 ? { titulo: 'Sin reseñas visibles', descripcion: '' } : null}
            >
              {items.map((r) => (
                <div className="review" key={r.id}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <Estrellas valor={r.rating} />
                      {puede('view_bookings') && (
                        <button type="button" className="btn sm" onClick={() => navigate(`/admin/reservas/${r.bookingId}`)}>
                          <Eye className="i14" />
                          Ver reserva
                        </button>
                      )}
                      <span className="muted" style={{ fontSize: 11.5 }}>
                        {fechaLarga(fechaSD(r.createdAt))}
                      </span>
                    </div>
                    <Badge tono={MODERACION[r.status][1]}>{MODERACION[r.status][0]}</Badge>
                  </div>
                  <p style={{ margin: '8px 0 0' }}>{r.comment ? r.comment : <span className="faint">Sin comentario.</span>}</p>
                </div>
              ))}
            </EstadoCuerpo>
          )}
        </Tarjeta>
      </div>
    </div>
  );
};

/* ----------------------------------- V05 · Historial ----------------------------------- */

/** M08-V05 · Historial (bitácora) de la empresa: `GET /admin/bitacora?entidad=empresa&idEntidad`, con `view_audit_log`. */
export const PestanaHistorial: React.FC<{ idEmpresa: string }> = ({ idEmpresa }) => {
  const [eventos, setEventos] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEventos(null);
    setError(null);
    adminAuditRepo
      .list({ entidad: 'empresa', idEntidad: idEmpresa, limite: 20 })
      .then((res) => vigente && setEventos(res.items))
      .catch((err) => vigente && setError(err));
    return () => {
      vigente = false;
    };
  }, [idEmpresa, intento]);

  return (
    <Tarjeta titulo="Historial (bitácora)" icono={<History />}>
      {error ? (
        <ErrorState message={mensajeError(error, 'No se pudo cargar el historial.')} onRetry={() => setIntento((x) => x + 1)} />
      ) : !eventos ? (
        <TarjetaTablaEsqueleto filas={3} />
      ) : eventos.length === 0 ? (
        <EmptyState title="Sin cambios registrados" description="Las acciones de los administradores sobre esta empresa aparecen aquí." />
      ) : (
        <ul className="tl">
          {eventos.map((e) => {
            const Icono = iconoAccion(e.action);
            return (
              <li key={e.id}>
                <span className="dotc">
                  <Icono />
                </span>
                <div>
                  <div className="t">{etiquetaAccion(e.action)}</div>
                  <div className="s">
                    {e.adminName} · {fechaHoraDeReserva(e.date)}
                    {e.reason && (
                      <>
                        {' '}
                        · <i>“{e.reason}”</i>
                      </>
                    )}
                  </div>
                  {(e.before || e.after) && (
                    <div className="s">
                      {e.before ? `Antes: ${e.before}` : ''}
                      {e.before && e.after ? ' · ' : ''}
                      {e.after ? `Después: ${e.after}` : ''}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
};

