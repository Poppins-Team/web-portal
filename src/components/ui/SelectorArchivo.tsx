import React, { useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

interface SelectorArchivoProps {
  name: string;
  accept?: string;
  etiqueta?: string;
  onElegir?: (archivo: File | null) => void;
  className?: string;
}

export const SelectorArchivo: React.FC<SelectorArchivoProps> = ({
  name,
  accept = '.pdf,.jpg,.jpeg,.png',
  etiqueta = 'Elegir archivo',
  onElegir,
  className,
}) => {
  const [archivo, setArchivo] = React.useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;

    if (file && file.size > MAX_FILE_SIZE) {
      showToast('El archivo pesa más de 5 MB. Elige uno más liviano.', 'error');
      if (inputRef.current) {
        inputRef.current.value = '';
      }
      setArchivo(null);
      onElegir?.(null);
      return;
    }

    setArchivo(file);
    onElegir?.(file);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setArchivo(null);
    onElegir?.(null);
  };

  return (
    <label className={cn('fpick', archivo && 'has', className)}>
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept={accept}
        onChange={handleChange}
        data-testid="file-input"
      />
      <Upload className="i14" />
      <span>{archivo ? archivo.name : etiqueta}</span>
      {archivo && (
        <button type="button" className="ibtn" aria-label="Quitar archivo" onClick={handleRemove}>
          <X className="i14" />
        </button>
      )}
    </label>
  );
};