import { describe, it, expect } from 'vitest';
import {
  dineroRD,
  fechaLarga,
  fechaCorta,
  hora12,
  fechaHora,
  iniciales,
  kRD,
  escalaRedonda,
  normalizar,
  fechaConDia,
  primerNombre,
} from '@/utils/formato';

describe('formato', () => {
  describe('dineroRD', () => {
    it('formatea correctamente números grandes', () => {
      expect(dineroRD(2600)).toBe('RD$2,600.00');
    });

    it('formatea correctamente números pequeños', () => {
      expect(dineroRD(800)).toBe('RD$800.00');
    });
  });

  describe('fechaLarga', () => {
    it('formatea correctamente una fecha ISO', () => {
      expect(fechaLarga('2026-12-16')).toBe('16 dic 2026');
    });

    it('devuelve guion para valor nulo', () => {
      expect(fechaLarga(null)).toBe('—');
    });

    it('devuelve guion para valor undefined', () => {
      expect(fechaLarga(undefined)).toBe('—');
    });
  });

  describe('fechaCorta', () => {
    it('formatea correctamente una fecha corta', () => {
      expect(fechaCorta('2026-12-16')).toBe('16 dic');
    });
  });

  describe('hora12', () => {
    it('convierte hora de mañana', () => {
      expect(hora12('10:00')).toBe('10:00 a. m.');
    });

    it('convierte hora de tarde', () => {
      expect(hora12('15:30')).toBe('03:30 p. m.');
    });

    it('maneja medianoche', () => {
      expect(hora12('00:05')).toBe('12:05 a. m.');
    });

    it('maneja mediodía', () => {
      expect(hora12('12:00')).toBe('12:00 p. m.');
    });
  });

  describe('fechaHora', () => {
    it('formatea fecha y hora completa', () => {
      expect(fechaHora('2026-12-16T10:00:00')).toBe('16 dic 2026, 10:00 a. m.');
    });
  });

  describe('iniciales', () => {
    it('extrae iniciales correctamente', () => {
      expect(iniciales('María Báez')).toBe('MB');
    });

    it('maneja espacios extra', () => {
      expect(iniciales('  ana  ')).toBe('A');
    });
  });

  describe('kRD', () => {
    it('formatea valores grandes en miles', () => {
      expect(kRD(50500)).toBe('RD$50.5k');
    });

    it('formatea valores pequeños', () => {
      expect(kRD(800)).toBe('RD$800');
    });

    it('formatea 1000 exacto', () => {
      expect(kRD(1000)).toBe('RD$1k');
    });
  });

  describe('escalaRedonda', () => {
    it('redondea correctamente valores grandes', () => {
      expect(escalaRedonda(50500)).toBe(15000);
    });
  });

  describe('normalizar', () => {
    it('quita tildes y pone minúsculas', () => {
      expect(normalizar('ÁrBol')).toBe('arbol');
    });
  });

  describe('fechaConDia', () => {
    it('escribe el día de la semana, el mes completo y el año', () => {
      expect(fechaConDia('2026-12-14')).toBe('Lunes, 14 de diciembre de 2026');
      expect(fechaConDia('2027-01-01')).toBe('Viernes, 1 de enero de 2027');
    });
  });

  describe('primerNombre', () => {
    it('toma la primera palabra y tolera valores vacíos', () => {
      expect(primerNombre('Randy Alan')).toBe('Randy');
      expect(primerNombre('  Ana ')).toBe('Ana');
      expect(primerNombre(undefined)).toBe('');
    });
  });
});
