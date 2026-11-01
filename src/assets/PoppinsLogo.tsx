import React from 'react';

interface PoppinsLogoProps {
  variant?: 'color' | 'white' | 'iconOnly';
  iconOnly?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const PoppinsLogo: React.FC<PoppinsLogoProps> = ({
  variant = 'color',
  iconOnly = false,
  className = '',
  size = 'md',
}) => {
  const isDark = variant === 'white';
  const showIconOnly = variant === 'iconOnly' || iconOnly;

  const heights = {
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-11',
  };

  if (showIconOnly) {
    const src = isDark
      ? '/brand/poppins-isotipo-dark.png'
      : '/brand/poppins-isotipo-color.png';
    return (
      <img
        src={src}
        alt="Poppins"
        className={`${heights[size]} w-auto object-contain select-none ${className}`}
        loading="eager"
      />
    );
  }

  const src = isDark
    ? '/brand/poppins-imagotipo-dark.png'
    : '/brand/poppins-imagotipo-color.png';

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src={src}
        alt="Poppins - Limpieza · Organización · Ayuda"
        className={`${heights[size]} w-auto max-w-[210px] object-contain`}
        loading="eager"
      />
    </div>
  );
};

export default PoppinsLogo;
