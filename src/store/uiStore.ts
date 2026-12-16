import { create } from 'zustand';
import type { Miga } from '@/components/layout/navegacion';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface UIState {
  toasts: ToastItem[];
  migas: Miga[] | null;
  paginaConEncabezado: boolean;
  setMigas: (m: Miga[] | null) => void;
  setPaginaConEncabezado: (estado: boolean) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  migas: null,
  paginaConEncabezado: false,
  setMigas: (m) => set({ migas: m }),
  setPaginaConEncabezado: (estado) => set({ paginaConEncabezado: estado }),
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));

    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
