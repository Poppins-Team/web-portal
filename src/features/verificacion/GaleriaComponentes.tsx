import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Download,
  Landmark,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  TriangleAlert,
  User,
  UserCheck,
  UserRoundX,
  Wallet,
  CalendarDays,
  History,
  Flag,
} from 'lucide-react';
import { BarraLateral } from '@/components/layout/BarraLateral';
import { EncabezadoSuperior } from '@/components/layout/EncabezadoSuperior';
import { MENU_ADMIN, MENU_EMPRESA } from '@/components/layout/navegacion';
import { Button } from '@/components/ui/Button';
import { BotonIcono, BotonQuitar } from '@/components/ui/BotonIcono';
import { Badge } from '@/components/ui/Badge';
import { PageHead } from '@/components/ui/PageHead';
import {
  BotonLimpiar,
  CampoFiltro,
  FechaFiltro,
  InterruptorFiltro,
  SelectFiltro,
  TarjetaFiltros,
} from '@/components/ui/TarjetaFiltros';
import { Buscador } from '@/components/ui/Buscador';
import { FiltrosEstado } from '@/components/ui/FiltrosEstado';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Paginador } from '@/components/ui/Paginador';
import { Persona } from '@/components/ui/Persona';
import { Mosaicos, Conteos } from '@/components/ui/Mosaicos';
import { Tarjeta, ListaDatos, Mono } from '@/components/ui/Tarjeta';
import { EmptyState } from '@/components/ui/EmptyState';
import { Hero, PastillaHero } from '@/components/ui/Hero';
import { Pestanas } from '@/components/ui/Pestanas';
import { GraficoBarras } from '@/components/ui/graficos/GraficoBarras';
import { GraficoLinea } from '@/components/ui/graficos/GraficoLinea';
import { Dona } from '@/components/ui/graficos/Dona';
import { Anillo } from '@/components/ui/graficos/Anillo';
import { FilasAlerta } from '@/components/ui/graficos/FilasAlerta';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { VisorDocumento } from '@/components/ui/VisorDocumento';
import { ToastContainer } from '@/components/ui/Toast';
import { ESTADO_RESERVA, ESTADO_TICKET } from '@/components/ui/estadosInsignia';
import { showToast } from '@/utils/toast';
import { dineroRD, kRD } from '@/utils/formato';

/**
 * Galería interna de verificación (solo en desarrollo, sin enlace en ningún menú): arma las vistas M00-V01 a
 * M00-V09 y abre los paneles M00-P01 a M00-P05 con los componentes reales, para compararlas con el HTML
 * aprobado. Los datos de ejemplo son los del HTML y no salen de este archivo.
 */

type Seccion = 'V01' | 'V02' | 'V03' | 'V04' | 'V05' | 'V06' | 'V07' | 'V08' | 'V09' | 'PANELES';

const TITULOS: Record<Exclude<Seccion, 'PANELES'>, [string, string]> = {
  V01: ['(marco)', 'Barra lateral · empresa'],
  V02: ['(marco)', 'Barra lateral · administración'],
  V03: ['(marco)', 'Encabezado superior · empresa'],
  V04: ['(marco)', 'Encabezado superior · administración'],
  V05: ['(componentes)', 'Galería de componentes compartidos'],
  V06: ['(esqueleto)', 'Carga · tabla'],
  V07: ['(esqueleto)', 'Carga · perfil'],
  V08: ['(esqueleto)', 'Carga · dashboard'],
  V09: ['(componentes)', 'Avisos (toast): ok, error y advertencia'],
};

const estiloH3: React.CSSProperties = { margin: '22px 0 8px', fontSize: 12, color: 'var(--muted)' };

function Vista({ id, children }: { id: Exclude<Seccion, 'PANELES'>; children: React.ReactNode }) {
  return (
    <section id={`M00-${id}`} className="frag-v">
      <h3 className="frag-h3" style={estiloH3}>
        M00-{id} · {TITULOS[id][0]} · {TITULOS[id][1]}
      </h3>
      <div className="main">
        <main className="content">{children}</main>
      </div>
    </section>
  );
}

const sinEnlaces = (e: React.MouseEvent) => e.preventDefault();

interface FilaReserva {
  codigo: string;
  cliente: string;
  zona: string;
  estado: keyof typeof ESTADO_RESERVA;
  total: number;
}

const FILAS: FilaReserva[] = [
  { codigo: 'POP-2135', cliente: 'María Báez', zona: 'Piantini', estado: 'confirmada', total: 2600 },
  { codigo: 'POP-2129', cliente: 'Luis Peña', zona: 'Piantini', estado: 'completada', total: 4100 },
];

const COLUMNAS: ColumnaTabla<FilaReserva>[] = [
  { clave: 'codigo', titulo: 'Reserva', celda: (f) => <Mono><b>{f.codigo}</b></Mono> },
  { clave: 'cliente', titulo: 'Cliente', celda: (f) => <Persona nombre={f.cliente} subtitulo={f.zona} color="#CE4257" /> },
  {
    clave: 'estado',
    titulo: 'Estado',
    celda: (f) => <Badge tono={ESTADO_RESERVA[f.estado][1]}>{ESTADO_RESERVA[f.estado][0]}</Badge>,
  },
  { clave: 'total', titulo: 'Total', num: true, celda: (f) => dineroRD(f.total) },
];

function GaleriaComponentesV05() {
  const [chip, setChip] = useState('b');
  const [pestana, setPestana] = useState('general');
  const [revision, setRevision] = useState(true);

  return (
    <>
      <PageHead titulo="Título de página" subtitulo="Subtítulo de la página">
        <Button variant="secondary" icon={<Download />}>
          Secundario
        </Button>
        <Button variant="primary" icon={<Plus />}>
          Principal
        </Button>
      </PageHead>

      <h3 className="frag-h3" style={estiloH3}>Botones</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="secondary" icon={<Download />}>Botón</Button>
        <Button variant="primary" icon={<Plus />}>Principal</Button>
        <Button variant="wine" icon={<Save />}>Guardar</Button>
        <Button variant="ghost" iconAfter={<ChevronRight />}>Fantasma</Button>
        <Button variant="secondary" size="sm" icon={<Pencil />}>Pequeño</Button>
        <Button variant="danger" icon={<Trash2 />}>Peligro</Button>
        <Button variant="dangerSolid" icon={<Trash2 />}>Peligro sólido</Button>
        <BotonIcono etiqueta="Ícono"><Bell /></BotonIcono>
        <BotonQuitar />
        <Button variant="secondary" disabled>Deshabilitado</Button>
      </div>

      <h3 className="frag-h3" style={estiloH3}>Insignias de estado</h3>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['agendada', 'confirmada', 'en_camino', 'en_ejecucion', 'completada', 'cancelada'] as const).map((k) => (
          <Badge key={k} tono={ESTADO_RESERVA[k][1]}>{ESTADO_RESERVA[k][0]}</Badge>
        ))}
        {(['abierto', 'en_proceso', 'respondido', 'resuelto'] as const).map((k) => (
          <Badge key={k} tono={ESTADO_TICKET[k][1]}>{ESTADO_TICKET[k][0]}</Badge>
        ))}
      </div>

      <h3 className="frag-h3" style={estiloH3}>Tarjeta de filtros, chips y buscador</h3>
      <TarjetaFiltros
        campos={
          <>
            <CampoFiltro etiqueta="Buscar" ancho2>
              <Buscador valor="" onBuscar={() => {}} etiqueta="Buscar" placeholder="Código o nombre…" />
            </CampoFiltro>
            <CampoFiltro etiqueta="Servicio">
              <SelectFiltro
                valor=""
                opciones={[['', 'Todos los servicios'], ['a', 'Limpieza Profunda']]}
                onCambiar={() => {}}
                etiquetaAria="Servicio"
              />
            </CampoFiltro>
            <CampoFiltro etiqueta="Desde">
              <FechaFiltro valor="" onCambiar={() => {}} />
            </CampoFiltro>
          </>
        }
        fila2={
          <>
            <FiltrosEstado
              opciones={[
                { valor: '', etiqueta: 'Todas', contador: 16 },
                { valor: 'a', etiqueta: 'Confirmadas', contador: 5 },
                { valor: 'b', etiqueta: 'En camino', contador: 1 },
                { valor: 'c', etiqueta: 'Completadas', contador: 7 },
                { valor: 'd', etiqueta: 'Canceladas', contador: 1 },
              ]}
              valor={chip}
              onCambiar={setChip}
            />
            <InterruptorFiltro
              activo={revision}
              etiqueta="Requieren revisión"
              icono={<Flag className="i14" />}
              onCambiar={setRevision}
            />
            <span className="sp" />
            <BotonLimpiar onClick={() => { setChip(''); setRevision(false); }} />
          </>
        }
      />

      <h3 className="frag-h3" style={estiloH3}>Tabla y paginador</h3>
      <section className="card">
        <Tabla columnas={COLUMNAS} filas={FILAS} idFila={(f) => f.codigo} />
        <Paginador pagina={1} limite={25} total={2} unidad="reservas" onCambiar={() => {}} />
      </section>

      <h3 className="frag-h3" style={estiloH3}>Mosaicos y conteos</h3>
      <Mosaicos
        items={[
          { icono: <CalendarCheck />, color: 'wine', valor: '8', etiqueta: 'Servicios hoy', sub: '2 sin personal', tonoSub: 'bad' },
          { icono: <Wallet />, color: 'ok', valor: dineroRD(48250), etiqueta: 'Ingresos del mes', sub: `${dineroRD(41012.5)} netos` },
          { icono: <Star />, color: 'warn', valor: '4.6', etiqueta: 'Calificación', sub: '38 reseñas' },
        ]}
      />
      <Conteos
        items={[
          { valor: '5', etiqueta: 'Confirmadas', tono: 'info' },
          { valor: '1', etiqueta: 'Requieren revisión', tono: 'bad' },
          { valor: '7', etiqueta: 'Completadas', tono: 'ok' },
        ]}
      />

      <h3 className="frag-h3" style={estiloH3}>Tarjetas, lista de datos y vacío</h3>
      <div className="grid2">
        <Tarjeta
          titulo="Tarjeta con lista de datos"
          descripcion="Descripción corta"
          icono={<Landmark />}
          derecha={<Button variant="secondary" size="sm">Editar</Button>}
        >
          <ListaDatos
            filas={[
              ['Razón social', 'RanDynamics SRL'],
              ['RNC', <Mono key="rnc">131234567</Mono>],
              ['Teléfono', null],
            ]}
          />
        </Tarjeta>
        <Tarjeta titulo="Vacío">
          <EmptyState title="Sin resultados" description="Prueba con otros filtros." />
        </Tarjeta>
      </div>

      <h3 className="frag-h3" style={estiloH3}>Encabezado de perfil y pestañas</h3>
      <Hero
        avatar="RM"
        titulo="POP-1888 · Limpieza Express"
        meta={['Brillo Hogar', 'Piantini', '16 dic 2026 · 10:00 a. m.']}
        acciones={
          <>
            <Button variant="wine" icon={<UserCheck />}>Asignar personal</Button>
            <Button variant="secondary" icon={<Pencil />}>Editar</Button>
          </>
        }
        pastilla={<PastillaHero tono="ok" icono={<CircleCheck className="i14" />}>Confirmada</PastillaHero>}
        estadisticas={[
          ['Fecha y hora', '16 dic'],
          ['Total', dineroRD(2600)],
          ['Pago', 'Aprobado'],
          ['Personal', 'Sin asignar'],
        ]}
      />
      <div onClick={(e) => {
        const enlace = (e.target as HTMLElement).closest('a');
        if (!enlace) return;
        e.preventDefault();
        const clave = new URL(enlace.href, window.location.href).searchParams.get('tab');
        if (clave) setPestana(clave);
      }}>
        <Pestanas
          activa={pestana}
          items={[
            { clave: 'general', etiqueta: 'General', icono: <User /> },
            { clave: 'reservas', etiqueta: 'Reservas', icono: <CalendarDays />, contador: 12 },
            { clave: 'historial', etiqueta: 'Historial', icono: <History /> },
          ]}
        />
      </div>

      <h3 className="frag-h3" style={estiloH3}>Gráficos</h3>
      <div className="grid2">
        <Tarjeta titulo="barChart">
          <GraficoBarras
            datos={[
              { etiqueta: 'Profunda', valor: 50500 },
              { etiqueta: 'Express', valor: 11400 },
              { etiqueta: 'Mudanza', valor: 5200 },
            ]}
            formato={kRD}
          />
        </Tarjeta>
        <Tarjeta titulo="lineChart">
          <GraficoLinea
            datos={[
              { etiqueta: 'oct', valor: 4.4 },
              { etiqueta: 'nov', valor: 4.6 },
              { etiqueta: 'dic', valor: 4.5 },
            ]}
            formato={(v) => v.toFixed(1)}
            max={5}
          />
        </Tarjeta>
        <Tarjeta titulo="donut">
          <Dona
            segmentos={[
              { etiqueta: 'Completada', valor: 7, color: '#2E7D4F' },
              { etiqueta: 'Confirmada', valor: 5, color: '#2F5E8C' },
              { etiqueta: 'Cancelada', valor: 1, color: '#B8304A' },
            ]}
          />
        </Tarjeta>
        <Tarjeta titulo="ring y alertRows">
          <Anillo porcentaje={92} titulo="Puntualidad" subtitulo="23 de 25 a tiempo" />
          <FilasAlerta
            filas={[
              { texto: 'Reservas sin personal', cantidad: 2, tono: 'bad', ruta: '/x', icono: <UserRoundX className="i14" /> },
              { texto: 'Avisos sin leer', cantidad: 3, tono: 'info', ruta: '/x', icono: <Bell className="i14" /> },
            ]}
          />
        </Tarjeta>
      </div>
    </>
  );
}

function CuerpoPanelEjemplo() {
    return (
    <>
      <div className="dsec"><User className="i14" />Sección</div>
      <div className="frow">
        <div className="field">
          <label>Nombres</label>
          <input className="inp" name="n" type="text" required />
        </div>
        <div className="field">
          <label>Apellidos</label>
          <input className="inp" name="a" type="text" required />
        </div>
      </div>
      <div className="field">
        <label>Correo</label>
        <input className="inp" name="c" type="email" placeholder="nombre@empresa.do" required />
        <span className="help">Texto de ayuda.</span>
      </div>
      <div className="field">
        <label>Tipo</label>
        <select className="inp" name="t" defaultValue="1">
          <option value="1">Opción 1</option>
          <option value="2">Opción 2</option>
        </select>
      </div>
      <div className="field">
        <label>Notas</label>
        <textarea className="inp" name="x" maxLength={500} placeholder="Opcional" />
      </div>
      <div className="field">
        <label>Documento</label>
        <SelectorArchivo name="d" />
      </div>
    </>
  );
}

type PanelId = 'P01' | 'P02' | 'P03' | 'P04' | 'P05';

function Paneles({ abrirAlInicio }: { abrirAlInicio: PanelId | null }) {
  const [abierto, setAbierto] = useState<PanelId | null>(abrirAlInicio);
  const cerrar = () => setAbierto(null);

  // P02 abre con los errores a la vista: pulsa «Guardar» una vez abierto el panel.
  useEffect(() => {
    if (abierto !== 'P02') return;
    const t = setTimeout(() => {
      document.querySelector<HTMLButtonElement>('.drw-f .btn.wine')?.click();
    }, 100);
    return () => clearTimeout(t);
  }, [abierto]);

  return (
    <section id="M00-PANELES" className="frag-v">
      <h3 className="frag-h3" style={estiloH3}>Paneles y diálogos</h3>
      <div className="main">
        <main className="content">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={() => setAbierto('P01')}>Abrir panel de ejemplo</button>
            <button type="button" className="btn" onClick={() => setAbierto('P02')}>Abrir panel con errores</button>
            <button type="button" className="btn" onClick={() => setAbierto('P03')}>Abrir diálogo de confirmación peligrosa</button>
            <button type="button" className="btn" onClick={() => setAbierto('P04')}>Abrir diálogo de motivo</button>
            <button type="button" className="btn" onClick={() => setAbierto('P05')}>Abrir visor de documento</button>
          </div>
        </main>
      </div>

      <Drawer
        isOpen={abierto === 'P01' || abierto === 'P02'}
        onClose={cerrar}
        icon={<Pencil />}
        title="Panel de ejemplo"
        description="Crear o editar se hace en este panel"
        motivo
        motivoAuto="Personal elegido por su capacidad y profesionalismo"
        onConfirm={() => {
          showToast('Guardamos los cambios.', 'success');
        }}
      >
        <CuerpoPanelEjemplo />
      </Drawer>

      <ConfirmDialog
        isOpen={abierto === 'P03'}
        variant="danger"
        icon={<Trash2 />}
        title="¿Eliminar la cuenta de María Báez?"
        description="Esta acción es irreversible. Si la cuenta tiene historial, se anonimizan sus datos personales."
        confirmLabel="Sí, eliminar cuenta"
        onConfirm={() => {
          cerrar();
          showToast('Cuenta eliminada.', 'success');
        }}
        onCancel={cerrar}
      />

      <PedirMotivo
        isOpen={abierto === 'P04'}
        accion="Vas a desactivar Piantini"
        onGuardar={() => {
          cerrar();
          showToast('Guardamos los cambios.', 'success');
        }}
        onCancelar={cerrar}
      />

      <VisorDocumento isOpen={abierto === 'P05'} nombre="Póliza de seguro" descripcion="PDF · 1.2 MB" onClose={cerrar} />
    </section>
  );
}

export function GaleriaComponentes() {
  const [params] = useSearchParams();
  const solo = params.get('solo')?.toUpperCase() ?? null;
  // ?abrir=P01…P05 deja el panel abierto desde el inicio (para las capturas de comparación).
  const pedido = params.get('abrir')?.toUpperCase() ?? '';
  const abrir = (['P01', 'P02', 'P03', 'P04', 'P05'] as const).find((p) => p === pedido) ?? null;
  const ver = (s: Seccion) => !solo || solo === s || (s === 'PANELES' && /^P0[1-5]$/.test(solo));

  return (
    <div className="galeria" onClickCapture={(e) => {
      // Los enlaces de la galería son de muestra: no navegan.
      if ((e.target as HTMLElement).closest('a')) sinEnlaces(e);
    }}>
      <style>{`
        .galeria-lateral .side{position:relative;height:auto;min-height:640px}
        .galeria-avisos .toasts{position:static;pointer-events:auto}
      `}</style>

      {ver('V01') && (
        <Vista id="V01">
          <div className="galeria-lateral">
            <BarraLateral
              id="menu-portal"
              etiquetaAria="Navegación principal"
              rotulo="PANEL EMPRESA"
              items={MENU_EMPRESA}
              pathname="/empresa/dashboard"
              quien={{ iniciales: 'R', nombre: 'RanDynamics', detalle: 'Empresa certificada' }}
              onSalir={() => {}}
            />
          </div>
        </Vista>
      )}

      {ver('V02') && (
        <Vista id="V02">
          <div className="galeria-lateral">
            <BarraLateral
              id="menu-admin"
              etiquetaAria="Navegación de administración"
              rotulo="PANEL ADMINISTRADOR"
              items={MENU_ADMIN}
              pathname="/admin/dashboard"
              quien={{ iniciales: 'RM', nombre: 'Randy Made', detalle: 'Superadministrador' }}
              onSalir={() => {}}
            />
          </div>
        </Vista>
      )}

      {ver('V03') && (
        <Vista id="V03">
          <EncabezadoSuperior
            rol="empresa"
            migas={[{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Dashboard' }]}
            menuAbierto={false}
            onAlternarMenu={() => {}}
            usuario={{ iniciales: 'RM', nombre: 'Randy', rol: 'Responsable · RanDynamics' }}
            campana={<Link className="ibtn" to="/empresa/avisos" aria-label="Avisos (0 sin leer)"><Bell /></Link>}
            idMenu="menu-portal"
          />
        </Vista>
      )}

      {ver('V04') && (
        <Vista id="V04">
          <EncabezadoSuperior
            rol="admin"
            migas={[{ etiqueta: 'Inicio', ruta: '/admin/dashboard' }, { etiqueta: 'Dashboard' }]}
            menuAbierto={false}
            onAlternarMenu={() => {}}
            usuario={{ iniciales: 'RM', nombre: 'Randy', rol: 'Superadministrador' }}
            campana={<Link className="ibtn" to="/admin/avisos" aria-label="Avisos (0 sin leer)"><Bell /></Link>}
            idMenu="menu-admin"
          />
        </Vista>
      )}

      {ver('V05') && (
        <Vista id="V05">
          <GaleriaComponentesV05 />
        </Vista>
      )}

      {ver('V06') && <Vista id="V06"><EsqueletoPagina tipo="tabla" /></Vista>}
      {ver('V07') && <Vista id="V07"><EsqueletoPagina tipo="perfil" /></Vista>}
      {ver('V08') && <Vista id="V08"><EsqueletoPagina tipo="dashboard" /></Vista>}

      {ver('V09') && (
        <Vista id="V09">
          <div className="galeria-avisos" style={{ position: 'relative', height: 190 }}>
            <div className="toasts">
              <div className="toast"><CircleCheck /><span>Guardamos los cambios.</span></div>
              <div className="toast err"><CircleAlert /><span>Revisa el RNC.</span></div>
              <div className="toast warn"><TriangleAlert /><span>Esa zona ya está en tu lista.</span></div>
            </div>
          </div>
        </Vista>
      )}

      {ver('PANELES') && <Paneles abrirAlInicio={abrir} />}

      <ToastContainer />
    </div>
  );
}

export default GaleriaComponentes;
