import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Las pantallas con varias peticiones encadenadas superan 1 s cuando la máquina está cargada (vitest corre
// los archivos en paralelo): `findBy` y `waitFor` esperan hasta 4 s antes de dar la prueba por fallida.
configure({ asyncUtilTimeout: 4000 });

// jsdom no implementa `scrollIntoView` (la reserva de la empresa baja hasta «Asignar personal»).
Element.prototype.scrollIntoView = () => {};

// Polyfill for matchMedia in jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Las pruebas nunca salen a la red (Y0, ORDEN-ALAN-WEB-5). Vitest carga `.env.local`, así que `VITE_API_URL` apunta
// al backend real. Una petición que siga viva cuando la prueba ya restauró `fetch` (un reintento, un refresco)
// llegaba a ese backend, que respondía 401 y cerraba la sesión simulada de la prueba siguiente. Solo se deja pasar
// `localhost`, que usan las pruebas de `scripts/probar-api.mjs`.
const fetchDeLaPlataforma = globalThis.fetch;
globalThis.fetch = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada), 'http://localhost');
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return fetchDeLaPlataforma(entrada, init);
  throw new TypeError(`Las pruebas no salen a la red (${url.origin}). Usa instalarApiFalsa.`);
}) as typeof fetch;
