import { useSearchParams } from 'react-router-dom';

export function usePestana(validas: string[], porDefecto: string): string {
  const [searchParams] = useSearchParams();
  const valor = searchParams.get('tab') || '';

  if (validas.includes(valor)) {
    return valor;
  }

  return porDefecto;
}