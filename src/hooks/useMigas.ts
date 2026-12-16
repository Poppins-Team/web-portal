import { useEffect } from 'react';
import type { Miga } from '@/components/layout/navegacion';
import { useUIStore } from '@/store/uiStore';

export function useMigas(migas: Miga[] | null): void {
  const setMigas = useUIStore((s) => s.setMigas);

  useEffect(() => {
    setMigas(migas);
    return () => setMigas(null);
  }, [migas, setMigas]);
}