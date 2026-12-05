import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#720026]/10 text-[#720026] flex items-center justify-center mb-4 shadow-sm">
        <FileQuestion className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-bold text-[#4F000B] mb-2">404</h1>
      <h2 className="text-base font-semibold text-gray-800 mb-2">
        Página no encontrada
      </h2>
      <p className="text-xs text-gray-500 max-w-sm mb-6 leading-relaxed">
        La ruta solicitada no forma parte del mapa de navegación empresarial de Poppins.
      </p>
      <Link to="/empresa/dashboard">
        <Button variant="primary" icon={<ArrowLeft className="w-4 h-4" />}>
          Volver al panel principal
        </Button>
      </Link>
    </div>
  );
};
