import { describe, it, expect } from 'vitest';
import { RUTAS } from '@/lib/api';
import { ejemplo, ejemploPagina, operacionesDelContrato, plantillaDe, uuid, validarContrato } from './contrato';

describe('PW-22 · Tipos generados y validador del contrato', () => {
  it('una respuesta fuera del esquema hace fallar la validación (falta un campo, enum inválido, tipo erróneo)', () => {
    const buena = ejemplo('GET', '/empresa/perfil');
    expect(() => validarContrato('GET', '/empresa/perfil', { respuesta: buena })).not.toThrow();

    const sinCampo = { ...buena } as Record<string, unknown>;
    delete sinCampo.razonSocial;
    expect(() => validarContrato('GET', '/empresa/perfil', { respuesta: sinCampo })).toThrow(/no cumple el contrato/);

    expect(() => validarContrato('GET', '/empresa/perfil', { respuesta: { ...buena, estado: 'inventado' } })).toThrow(
      /no cumple el contrato/
    );
    expect(() => validarContrato('GET', '/empresa/perfil', { respuesta: { ...buena, totalResenas: 'muchas' } })).toThrow(
      /no cumple el contrato/
    );
  });

  it('un cuerpo o una consulta fuera del contrato hacen fallar la validación', () => {
    expect(() =>
      validarContrato('PATCH', '/empresa/perfil', { cuerpo: { nombreComercial: 'Limpieza Brillante' } })
    ).not.toThrow();
    expect(() => validarContrato('PATCH', '/empresa/perfil', { cuerpo: { campoInventado: 1 } })).toThrow(/no cumple el contrato/);
    expect(() => validarContrato('GET', '/empresa/reservas', { consulta: { busqueda: 'x' } })).toThrow(/no acepta el parámetro/);
    expect(() => validarContrato('GET', '/empresa/reservas', { consulta: { estado: 'volando' } })).toThrow(/no cumple el contrato/);
  });

  it('las listas paginadas de ejemplo cumplen el contrato', () => {
    const lista = ejemploPagina('GET', '/empresa/reservas');
    expect(() => validarContrato('GET', '/empresa/reservas', { respuesta: lista })).not.toThrow();
  });

  it('cada ruta de RUTAS existe en el contrato con su método', () => {
    const operaciones = new Set(operacionesDelContrato());
    for (const ruta of Object.values(RUTAS)) {
      expect(operaciones.has(`${ruta.metodo} ${ruta.plantilla}`)).toBe(true);
      expect(plantillaDe(ruta.plantilla.replace(/\{[^}]+\}/g, uuid(1)), ruta.metodo)).toBe(ruta.plantilla);
    }
  });
});
