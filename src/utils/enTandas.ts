/**
 * Ejecuta tareas con un tope de concurrencia y devuelve los resultados en el mismo orden.
 * Lo usa el dashboard del administrador para no lanzar todas sus consultas a la vez.
 */
/** Como mucho tres consultas a la vez: el resto espera turno (el dashboard sacaba 13 juntas). */
export const MAXIMO_EN_PARALELO = 3;

export async function enTandas<T>(tareas: (() => Promise<T>)[], limite = MAXIMO_EN_PARALELO): Promise<T[]> {
  const resultados: T[] = new Array(tareas.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < tareas.length) {
      const i = siguiente++;
      resultados[i] = await tareas[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, tareas.length) }, trabajador));
  return resultados;
}

