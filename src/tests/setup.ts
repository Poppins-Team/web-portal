import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Las pantallas con varias peticiones encadenadas superan 1 s cuando la máquina está cargada (vitest corre
// los archivos en paralelo): `findBy` y `waitFor` esperan hasta 4 s antes de dar la prueba por fallida.
configure({ asyncUtilTimeout: 4000 });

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
