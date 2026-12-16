import { useState } from 'react';

/** Estado `visible` para un campo de contraseña con ojo (M01-A05). */
export function useContrasenaVisible(): { visible: boolean; alternar: () => void } {
  const [visible, setVisible] = useState(false);
  return { visible, alternar: () => setVisible((v) => !v) };
}
