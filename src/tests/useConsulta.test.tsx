import { describe, it, expect, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useConsulta } from '@/hooks/useConsulta';

describe('useConsulta', () => {
  it('pasa de cargando a dato', async () => {
    const { result } = renderHook(() => useConsulta(() => Promise.resolve(7)));
    expect(result.current.cargando).toBe(true);
    await waitFor(() => expect(result.current.dato).toBe(7));
    expect(result.current.cargando).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('si falla guarda el error, no deja un dato viejo y «recargar» vuelve a pedir', async () => {
    const consulta = vi.fn().mockRejectedValueOnce(new Error('falla')).mockResolvedValueOnce('listo');
    const { result } = renderHook(() => useConsulta<string>(consulta));
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.dato).toBeNull();
    act(() => result.current.recargar());
    await waitFor(() => expect(result.current.dato).toBe('listo'));
    expect(result.current.error).toBeNull();
    expect(consulta).toHaveBeenCalledTimes(2);
  });

  it('inactiva no pide nada', () => {
    const consulta = vi.fn().mockResolvedValue(1);
    renderHook(() => useConsulta(consulta, false));
    expect(consulta).not.toHaveBeenCalled();
  });

  it('en cola nunca hay más de tres en vuelo', async () => {
    let enVuelo = 0;
    let maximo = 0;
    const lenta = () => async () => {
      enVuelo += 1;
      maximo = Math.max(maximo, enVuelo);
      await new Promise((r) => setTimeout(r, 10));
      enVuelo -= 1;
      return true;
    };
    const resultados = Array.from({ length: 8 }, () => renderHook(() => useConsulta(lenta(), true, true)));
    await waitFor(() => expect(resultados.every((r) => r.result.current.dato === true)).toBe(true));
    expect(maximo).toBe(3);
  });
});
