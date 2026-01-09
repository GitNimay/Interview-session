import React from 'react';

export const CyberBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Dark Gradient Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black opacity-80" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

      {/* Decorative SVG Circuit Lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="50%" stopColor="#3b82f6" /> {/* Blue-500 */}
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>
        
        {/* Top Left Connection */}
        <path d="M 100 100 L 200 100 L 300 300" stroke="url(#line-gradient)" strokeWidth="1" fill="none" className="hidden md:block" />
        <circle cx="100" cy="100" r="3" fill="#3b82f6" className="hidden md:block" />
        
        {/* Top Right Connection */}
        <path d="M calc(100% - 100px) 100 L calc(100% - 200px) 100 L calc(100% - 300px) 300" stroke="url(#line-gradient)" strokeWidth="1" fill="none" className="hidden md:block" />
        <circle cx="calc(100% - 100px)" cy="100" r="3" fill="#3b82f6" className="hidden md:block" />

        {/* Bottom Left Connection */}
        <path d="M 100 calc(100% - 100px) L 200 calc(100% - 100px) L 300 calc(100% - 300px)" stroke="url(#line-gradient)" strokeWidth="1" fill="none" className="hidden md:block" />
        <circle cx="100" cy="calc(100% - 100px)" r="3" fill="#3b82f6" className="hidden md:block" />

        {/* Bottom Right Connection */}
        <path d="M calc(100% - 100px) calc(100% - 100px) L calc(100% - 200px) calc(100% - 100px) L calc(100% - 300px) calc(100% - 300px)" stroke="url(#line-gradient)" strokeWidth="1" fill="none" className="hidden md:block" />
        <circle cx="calc(100% - 100px)" cy="calc(100% - 100px)" r="3" fill="#3b82f6" className="hidden md:block" />
      </svg>
    </div>
  );
};