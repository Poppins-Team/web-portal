import { useUIStore } from '@/store/uiStore';

export const showToast = (
  title: string,
  type: 'success' | 'info' | 'warning' | 'error' = 'info',
  description?: string
) => {
  useUIStore.getState().addToast({ title, type, description });
};
