import React from 'react';
import type { StaffSchedule } from '@/types';
import { hora12 } from '@/utils/formato';
import { Avatar, Resaltado } from '@/components/ui/Persona';
import { DIAS } from './comun';

/** El resumen del horario de la ficha: un renglón por bloque, ordenado por día. */
export const ResumenHorario: React.FC<{ horario: StaffSchedule[] }> = ({ horario }) => {
  if (horario.length === 0) return <span className="faint">Sin horario cargado.</span>;
  const ordenado = [...horario].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {ordenado.map((h, i) => (
        <div key={`${h.day}-${h.start}-${i}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          <span>{DIAS[h.day - 1]}</span>
          <span className="muted">
            {hora12(h.start)} – {hora12(h.end)}
          </span>
        </div>
      ))}
    </div>
  );
};

/** Persona de la lista: su foto si la tiene (si no, las iniciales), nombre y correo con la búsqueda resaltada. */
export const PersonaConFoto: React.FC<{
  nombre: string;
  correo: string;
  fotoUrl: string | null;
  resaltar?: string;
}> = ({ nombre, correo, fotoUrl, resaltar }) => (
  <div className="person">
    {fotoUrl ? <img className="pav" src={fotoUrl} alt="" style={{ objectFit: 'cover' }} /> : <Avatar nombre={nombre} color="#CE4257" />}
    <div style={{ minWidth: 0 }}>
      <div className="n">{resaltar ? <Resaltado texto={nombre} buscado={resaltar} /> : nombre}</div>
      <div className="e">{resaltar ? <Resaltado texto={correo} buscado={resaltar} /> : correo}</div>
    </div>
  </div>
);
