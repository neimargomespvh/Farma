import React from 'react';

interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'horizontal';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showSlogan?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  className = '',
  showSlogan = true
}) => {
  // Emblem component matching icone.png and logo.png exactly
  const Emblem = ({ width = 40, height = 40 }: { width?: number; height?: number }) => (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 500 500" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-sm select-none"
    >
      <defs>
        <linearGradient id="embGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3cd070"/>
          <stop offset="60%" stopColor="#1db954"/>
          <stop offset="100%" stopColor="#148a3c"/>
        </linearGradient>
        <linearGradient id="embBlue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00a3ff"/>
          <stop offset="60%" stopColor="#0066cc"/>
          <stop offset="100%" stopColor="#0047a5"/>
        </linearGradient>
        <linearGradient id="embSwoosh" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8ce62d"/>
          <stop offset="40%" stopColor="#22c55e"/>
          <stop offset="70%" stopColor="#06b6d4"/>
          <stop offset="100%" stopColor="#0084ff"/>
        </linearGradient>
        <linearGradient id="embPillBlue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00a0ff"/>
          <stop offset="60%" stopColor="#0062e3"/>
          <stop offset="100%" stopColor="#003eaf"/>
        </linearGradient>
      </defs>

      {/* Cross Left/Top (Green) */}
      <path 
        d="M 215 80 A 20 20 0 0 1 285 80 L 285 160 L 365 160 A 20 20 0 0 1 365 230 L 285 230 L 285 310 A 20 20 0 0 1 215 310 L 215 230 L 135 230 A 20 20 0 0 1 135 160 L 215 160 Z" 
        fill="url(#embGreen)" 
      />

      {/* Cross Right/Bottom Overlay (Blue) */}
      <path 
        d="M 250 80 L 285 80 L 285 160 L 365 160 A 20 20 0 0 1 365 230 L 285 230 L 285 310 A 20 20 0 0 1 250 310 Z" 
        fill="url(#embBlue)" 
      />

      {/* Orbital Swoosh Ring */}
      <path 
        d="M 100 290 C 70 340 180 375 290 330 C 380 295 435 210 430 160 C 425 145 400 148 375 165 C 405 210 350 280 260 305 C 170 330 100 315 100 290 Z" 
        fill="url(#embSwoosh)" 
      />

      {/* 3D Capsule Pill */}
      <g transform="translate(250, 195) rotate(-45)">
        <path d="M -35 0 L 35 0 L 35 -40 A 35 35 0 0 0 -35 -40 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2"/>
        <path d="M -18 -45 A 15 15 0 0 1 -3 -60 L -3 -35 A 8 8 0 0 1 -18 -30 Z" fill="#ffffff" opacity="0.9"/>
        <path d="M -35 0 L 35 0 L 35 40 A 35 35 0 0 1 -35 40 Z" fill="url(#embPillBlue)"/>
        <ellipse cx="-10" cy="20" rx="6" ry="18" fill="#38bdf8" opacity="0.6"/>
        <line x1="-35" y1="0" x2="35" y2="0" stroke="#003eaf" strokeWidth="2" opacity="0.4"/>
      </g>
    </svg>
  );

  // App Icon box style (matches icone.png)
  if (variant === 'icon') {
    const iconDim = size === 'sm' ? 'w-8 h-8' : size === 'md' ? 'w-10 h-10' : size === 'lg' ? 'w-14 h-14' : 'w-20 h-20';

    return (
      <div className={`relative flex items-center justify-center shrink-0 ${iconDim} ${className}`}>
        <img 
          src="/icone.png" 
          alt="UbjFarma Ícone" 
          className="w-full h-full object-contain rounded-xl drop-shadow-sm select-none"
          onError={(e) => {
            // Fallback to SVG emblem if PNG not loaded
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
    );
  }

  // Full Stacked Logo (matches logo.png directly)
  if (variant === 'full') {
    const logoHeight = size === 'xl' ? 'h-32' : size === 'lg' ? 'h-24' : 'h-18';

    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <img 
          src="/logo.png" 
          alt="UbjFarma Logotipo" 
          className={`object-contain max-w-full ${logoHeight} drop-shadow-sm select-none`}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
    );
  }

  // Horizontal Header Logo (Emblem/icone on left, UbjFarma text on right)
  const emblemDim = size === 'sm' ? 28 : size === 'md' ? 36 : size === 'lg' ? 44 : 56;
  const textSize = size === 'sm' ? 'text-lg' : size === 'md' ? 'text-xl' : size === 'lg' ? 'text-2xl' : 'text-3xl';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative shrink-0 flex items-center justify-center">
        <img 
          src="/icone.png" 
          alt="Ícone UbjFarma" 
          style={{ width: emblemDim, height: emblemDim }}
          className="object-contain rounded-lg drop-shadow-2xs select-none"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
      <div className="flex flex-col justify-center">
        <div className={`flex items-center tracking-tight leading-none ${textSize}`}>
          <span className="font-black text-[#0057b8] relative">
            Ubj
            <svg 
              className="absolute -top-2 right-0 w-2.5 h-2.5" 
              viewBox="0 0 24 24" 
              fill="#22c55e"
            >
              <path d="M17 8C8 10 5 16 5 21C11 21 17 18 19 12C20 9 19 8 17 8Z" />
            </svg>
          </span>
          <span className="font-black text-[#15803d]">
            Farma
          </span>
        </div>
        {showSlogan && (
          <span className="text-[9px] font-bold text-[#0f2b5c] tracking-normal leading-tight mt-0.5 whitespace-nowrap">
            Mais saúde para você!
          </span>
        )}
      </div>
    </div>
  );
};
