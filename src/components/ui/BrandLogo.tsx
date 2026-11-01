import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'color';
  type?: 'imagotipo' | 'isotipo' | 'logotipo';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  type = 'imagotipo',
  className = '',
  size = 'md',
}) => {
  const isDark = variant === 'dark';

  // Tamaños para el imagotipo completo
  const imagotipoHeights = {
    sm: 'h-8',
    md: 'h-10',
    lg: 'h-12',
  };

  // Tamaños para solo el isotipo
  const isotipoSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  if (type === 'isotipo') {
    const src = isDark
      ? '/brand/poppins-isotipo-dark.png'
      : '/brand/poppins-isotipo-color.png';

    return (
      <img
        src={src}
        alt="Poppins Isotipo"
        className={`${isotipoSizes[size]} object-contain select-none ${className}`}
        loading="eager"
      />
    );
  }

  if (type === 'logotipo') {
    const src = isDark
      ? '/brand/poppins-logotipo-dark.png'
      : '/brand/poppins-imagotipo-color.png';

    return (
      <img
        src={src}
        alt="Poppins Logotipo"
        className={`${imagotipoHeights[size]} w-auto object-contain select-none ${className}`}
        loading="eager"
      />
    );
  }

  // Imagotipo oficial (Isotipo + Wordmark + Tagline)
  const imagotipoSrc = isDark
    ? '/brand/poppins-imagotipo-dark.png'
    : '/brand/poppins-imagotipo-color.png';

  return (
    <div className={`flex items-center select-none ${className}`}>
      <img
        src={imagotipoSrc}
        alt="Poppins - Limpieza · Organización · Ayuda"
        className={`${imagotipoHeights[size]} w-auto max-w-[210px] object-contain`}
        loading="eager"
      />
    </div>
  );
};

export default BrandLogo;
