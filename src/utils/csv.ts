/**
 * Exportación local a CSV (sin servidor). Genera un archivo en el navegador.
 */
function escapeCell(value: unknown): string {
  let text = String(value ?? '');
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
