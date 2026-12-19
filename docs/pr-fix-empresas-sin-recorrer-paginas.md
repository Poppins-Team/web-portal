# fix: ninguna pantalla recorre todas las páginas de empresas (M10)

Rama `fix/empresas-sin-recorrer-paginas`, sacada de `origin/dev` (`a019adc`).

## Qué pasaba

El filtro «Empresa» de Pagos y el panel «Nuevo ajuste» armaban su lista con `useEmpresas`, que pedía `GET /admin/empresas` de 50 en 50
(hasta 20 páginas) al entrar en la pantalla.

## Qué cambia

- Los dos usan la barra de búsqueda de empresas de M12: `GET /admin/empresas?q=&limite=8`, desde 2 caracteres, 300 ms después de la última
  tecla y cancelando la consulta anterior. Al entrar no se pide ninguna empresa.
- Con `idEmpresa` en la URL, el nombre sale de los pagos cargados; solo si no vienen se pide `GET /admin/empresas/{id}`.
- `useEmpresas.ts` se borra: no le quedaba ningún uso.
- En la barra: `atajo={false}` en estas dos pantallas (en Pagos, `/` sigue enfocando la búsqueda por código); `id` y `required` para que el
  panel marque el campo vacío; Escape cierra las sugerencias sin cerrar el panel.
- Estilos: la barra ocupa el ancho del campo dentro de un formulario y se marca en rojo si falta.

No cambia permisos ni reglas de negocio.

## Comprobaciones

`tsc -b` sin errores; lint sin errores (las 2 advertencias de `Lista.tsx` ya estaban); 937 pruebas en 50 archivos; `vite build` correcto.
Pagos y el panel revisados a 1440 y 390 px en un navegador sin interfaz, con datos falsos.

Pruebas nuevas: al entrar en Pagos y al abrir «Nuevo ajuste» no se piden empresas; consulta desde 2 caracteres con `q` y `limite=8`; nombre
desde los pagos; `/`; Escape y campo obligatorio en el panel.

## Queda fuera

El panel de nueva reserva (`PanelNuevaReserva.tsx`) pide una sola página de empresas certificadas (`limite: 100`, que el servidor deja en 50):
no recorre páginas, pero solo ofrece las primeras 50.
