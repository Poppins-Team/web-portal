/**
 * Exportación local a CSV (sin servidor). Genera un archivo en el navegador.
 */
/** Monto como número simple para una celda de CSV: sin «RD$», sin separador de miles y con punto decimal (p. ej. `-1234.50`). */
export function montoCSV(valor: number): string {
  return (Math.round(Number(valor) * 100) / 100).toFixed(2);
}

/** Un número simple (`-1234.50`) no puede ser una fórmula: va sin comillas ni apóstrofo para que la hoja de cálculo lo lea como número. */
const NUMERO_SIMPLE = /^-?\d+(\.\d+)?$/;

function escapeCell(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  let text = String(value ?? '');
  if (NUMERO_SIMPLE.test(text)) return text;
  // Evita inyección de fórmulas al abrir el CSV en hojas de cálculo
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function downloadCSV(filename: string, headers: string[], rows: unknown[][]): void {
  const content = [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Descarga un texto ya armado (p. ej. el CSV que entrega la API con `formato=csv`). */
export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
