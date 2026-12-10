import { create } from 'zustand';
import { avisosRepo } from './servicios';

interface EstadoAvisos {
  /** Contador real de `GET /notificaciones` (`sinLeer`); `null` mientras no se conoce. */
  sinLeer: number | null;
  error: boolean;
  /** Pide la primera página con un solo aviso: basta para leer `sinLeer`. */
  refrescar: () => Promise<void>;
  fijar: (sinLeer: number) => void;
  reiniciar: () => void;
}

export const useAvisosStore = create<EstadoAvisos>((set) => ({
  sinLeer: null,
  error: false,
  refrescar: async () => {
    try {
      const { sinLeer } = await avisosRepo.listar(1, 1);
      set({ sinLeer, error: false });
    } catch {
      set({ error: true });
    }
  },
  fijar: (sinLeer) => set({ sinLeer, error: false }),
  reiniciar: () => set({ sinLeer: null, error: false }),
}));
