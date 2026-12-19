import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { companyRepository } from '@/repositories';
import type { CompanySetupStatus } from '@/types';

interface Paso {
  clave: string;
  titulo: string;
  listo: boolean;
  detalle: string;
  ruta: string;
  accion: string;
}

function pasos(e: CompanySetupStatus): Paso[] {
  return [
    {
      clave: 'zonas',
      titulo: 'Zonas donde trabajas',
      listo: e.zones > 0,
      detalle: e.zones > 0 ? `${e.zones} ${e.zones === 1 ? 'zona' : 'zonas'}` : 'Los hogares solo te ven en tus zonas.',
      ruta: '/empresa/configuracion?tab=zonas',
      accion: 'Agregar zonas',
    },
    {
      clave: 'servicios',
      titulo: 'Servicios con precio',
      listo: e.activeServices > 0,
      detalle:
        e.activeServices > 0
          ? `${e.activeServices} ${e.activeServices === 1 ? 'servicio activo' : 'servicios activos'}`
          : 'Elige qué ofreces y a qué precio.',
      ruta: '/empresa/servicios',
      accion: 'Ofrecer servicios',
    },
    {
      clave: 'personal',
      titulo: 'Personal aprobado',
      listo: e.approvedStaff > 0,
      detalle:
        e.approvedStaff > 0
          ? `${e.approvedStaff} de ${e.staff} aprobado${e.approvedStaff === 1 ? '' : 's'}`
          : e.staff > 0
            ? `${e.staff} registrado${e.staff === 1 ? '' : 's'}, esperando la verificación de Poppins.`
            : 'Registra a quienes atienden las reservas.',
      ruta: '/empresa/personal',
      accion: e.staff > 0 ? 'Ver personal' : 'Agregar personal',
    },
    {
      clave: 'cupos',
      titulo: 'Cupos en la agenda',
      listo: e.upcomingSlots > 0,
      detalle:
        e.upcomingSlots > 0
          ? `${e.upcomingSlots} ${e.upcomingSlots === 1 ? 'cupo' : 'cupos'} en los próximos 30 días`
          : 'Abre los horarios que tu equipo puede cubrir.',
      ruta: '/empresa/agenda',
      accion: 'Abrir cupos',
    },
  ];
}

/**
 * Lista de primera configuración (X8) para una empresa certificada: zonas, servicios con precio,
 * personal aprobado y cupos. Desaparece cuando todo está listo. Si la consulta falla, no se muestra:
 * es una ayuda y no debe tapar el panel.
 */
export const PrimerosPasos: React.FC = () => {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<CompanySetupStatus | null>(null);

  useEffect(() => {
    let vigente = true;
    companyRepository
      .getSetupStatus()
      .then((e) => vigente && setEstado(e))
      .catch(() => vigente && setEstado(null));
    return () => {
      vigente = false;
    };
  }, []);

  if (!estado) return null;
  const lista = pasos(estado);
  const hechos = lista.filter((p) => p.listo).length;
  if (hechos === lista.length) return null;

  return (
    <section className="proto-card" aria-label="Primeros pasos" style={{ marginBottom: 16 }}>
      <div className="cardhead">
        <div className="t">Primeros pasos para recibir reservas</div>
        <span className="proto-muted" style={{ fontSize: 12 }}>
          {hechos} de {lista.length} listos
        </span>
      </div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {lista.map((p) => (
          <li
            key={p.clave}
            data-testid={`paso-${p.clave}`}
            data-listo={p.listo}
            style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}
          >
            <span
              aria-hidden
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: p.listo ? 'var(--ok)' : 'transparent',
                border: p.listo ? 'none' : '1.5px solid var(--line)',
                color: '#fff',
                fontSize: 12,
                flexShrink: 0,
              }}
            >
              {p.listo ? '✓' : ''}
            </span>
            <span style={{ flex: 1 }}>
              <b>{p.titulo}</b>
              <span className="sr-only">{p.listo ? ' (listo)' : ' (pendiente)'}</span>
              <span className="proto-muted" style={{ display: 'block', fontSize: 11.5 }}>
                {p.detalle}
              </span>
            </span>
            {!p.listo && (
              <button className="tbtn" onClick={() => navigate(p.ruta)}>
                {p.accion}
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
};
