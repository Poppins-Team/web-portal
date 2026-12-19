# fix: la empresa se busca en el servidor (M10 y «Nueva reserva» de M03)

Rama `fix/empresas-sin-recorrer-paginas`, sacada de `origin/dev` (`a019adc`).

## Qué pasaba

El filtro «Empresa» de Pagos y el panel «Nuevo ajuste» armaban su lista con `useEmpresas`, que pedía `GET /admin/empresas` de 50 en 50
(hasta 20 páginas) al entrar en la pantalla.

## Qué cambia

- Los dos usan la barra de búsqueda de empresas de M12: `GET /admin/empresas?q=&limite=8`, desde 2 caracteres, 300 ms después de la última
  tecla y cancelando la consulta anterior. Al entrar no se pide ninguna empresa.
- Con `idEmpresa` en la URL, el nombre sale de los pagos cargados; solo si no vienen se pide `GET /admin/empresas/{id}`.
- El panel «Nueva reserva» usa la misma barra con `estado=certificada` (antes ofrecía solo las primeras 50 certificadas). La empresa es
  obligatoria y Escape cierra las sugerencias sin cerrar el panel.
- El filtro «Empresa» de Reservas usa la barra sin filtro de estado, porque puede haber reservas de empresas suspendidas; la sugerencia de una
  empresa no certificada muestra su estado. El filtro sigue en la URL (`idEmpresa`).
- `useEmpresas.ts` se borra: no le quedaba ningún uso.
- En la barra: filtro opcional `estado`; al escoger entrega también el nombre; `atajo={false}` en estos cuatro sitios; `conEstado` en Reservas (en Pagos, `/` sigue enfocando la búsqueda por código); `id` y `required` para que el
  panel marque el campo vacío; Escape cierra las sugerencias sin cerrar el panel.
- Estilos: la barra ocupa el ancho del campo dentro de un formulario y se marca en rojo si falta.

No cambia permisos ni reglas de negocio.

## Comprobaciones

`tsc -b` sin errores; lint sin errores (las 2 advertencias de `Lista.tsx` ya estaban); 941 pruebas en 50 archivos; `vite build` correcto.
Pagos, «Nuevo ajuste», «Nueva reserva» y Reservas revisados a 1440 y 390 px en un navegador sin interfaz, con datos falsos.

Pruebas nuevas: al entrar en Pagos y al abrir «Nuevo ajuste» no se piden empresas; consulta desde 2 caracteres con `q` y `limite=8`; nombre
desde los pagos; `/`; Escape y campo obligatorio en «Nuevo ajuste» y en «Nueva reserva»; filtro de Reservas (estados, URL y nombre).

## Queda fuera

Otros selectores de empresas que no muestran todas (ninguno recorre páginas):

- Destinatario «Empresa» en «Nuevo ticket» y «Enviar aviso» (`BuscarDestinatario.tsx`): busca en el servidor, pero muestra como máximo 10
  resultados; con el texto vacío, las primeras 10.
