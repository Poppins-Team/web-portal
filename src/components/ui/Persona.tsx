import React from 'react';
import { iniciales, normalizar } from '@/utils/formato';

interface AvatarProps {
  nombre: string;
  color?: string;
  tamano?: number;
  /** Esquinas redondeadas en px (las empresas llevan un cuadro de 9 px; sin esto, el círculo de las personas). */
  redondeo?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ nombre, color = '#720026', tamano = 32, redondeo }) => {
  return (
    <span className="pav" style={{ background: color, width: tamano, height: tamano, ...(redondeo !== undefined ? { borderRadius: redondeo } : {}) }}>
      {iniciales(nombre)}
    </span>
  );
};

interface PersonaProps {
  nombre: string;
  subtitulo?: string;
  color?: string;
  resaltar?: string;
}

export const Persona: React.FC<PersonaProps> = ({ nombre, subtitulo, color, resaltar }) => {
  return (
    <div className="person">
      <Avatar nombre={nombre} color={color} />
      <div style={{ minWidth: 0 }}>
        <div className="n">{resaltar ? <Resaltado texto={nombre} buscado={resaltar} /> : nombre}</div>
        {subtitulo && (
          <div className="e">
            {resaltar ? (
              <Resaltado texto={subtitulo} buscado={resaltar} />
            ) : (
              subtitulo
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface ResaltadoProps {
  texto: string;
  buscado: string;
}

export const Resaltado: React.FC<ResaltadoProps> = ({ texto, buscado }) => {
  const textoNormalizado = normalizar(texto);
  const buscadoNormalizado = normalizar(buscado);
  const indice = textoNormalizado.indexOf(buscadoNormalizado);

  // Sin búsqueda no hay nada que resaltar (un `<mark>` vacío dejaba una raya fina al inicio del texto).
  if (!buscadoNormalizado || indice === -1) {
    return <>{texto}</>;
  }

  return (
    <>
      {texto.slice(0, indice)}
      <mark>{texto.slice(indice, indice + buscado.length)}</mark>
      {texto.slice(indice + buscado.length)}
    </>
  );
};