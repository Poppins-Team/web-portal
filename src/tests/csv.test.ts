/**
 * Los CSV que arma el portal llevan los montos como número simple (-1234.50): sin «RD$», sin separador de miles, con el guion normal y sin
 * comillas ni apóstrofo, para que Excel los reconozca como números. Los textos siguen protegidos contra fórmulas.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { downloadCSV, montoCSV } from '@/utils/csv';

let creado: Blob | null = null;
afterEach(() => {
  vi.restoreAllMocks();
  creado = null;
});

async function contenido(headers: string[], rows: unknown[][]): Promise<string> {
  URL.createObjectURL = vi.fn((b: Blob) => {
    creado = b;
    return 'blob:x';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  downloadCSV('x.csv', headers, rows);
  const leido = await new Promise<string>((resolver) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result));
    lector.readAsText(creado!);
  });
  return leido.replace(/^\uFEFF/, '');
}

describe('CSV del portal', () => {
  it('montoCSV: dos decimales, punto, sin miles ni moneda y con el guion normal', () => {
    expect(montoCSV(-1234.5)).toBe('-1234.50');
    expect(montoCSV(1234567.891)).toBe('1234567.89');
    expect(montoCSV(0)).toBe('0.00');
    expect(montoCSV(-0.001)).toBe('0.00');
    expect(montoCSV(2200)).toBe('2200.00');
  });

  it('un monto negativo sale como número: sin comillas, sin apóstrofo y sin «RD$»', async () => {
    const texto = await contenido(['Reserva', 'Neto'], [['POP-1', montoCSV(-1234.5)], ['POP-2', montoCSV(2200)]]);
    expect(texto.split('\r\n')).toEqual(['"Reserva","Neto"', '"POP-1",-1234.50', '"POP-2",2200.00']);
    expect(texto).not.toContain('RD$');
    expect(texto).not.toContain("'-");
  });

  it('un texto que empieza como fórmula sigue protegido', async () => {
    const texto = await contenido(['Motivo'], [['=1+1'], ['-cmd'], ['@x']]);
    expect(texto.split('\r\n').slice(1)).toEqual([`"'=1+1"`, `"'-cmd"`, `"'@x"`]);
  });
});
