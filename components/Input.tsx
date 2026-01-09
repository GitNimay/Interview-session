import React, { InputHTMLAttributes } from 'react';
import { LucideIcon } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: LucideIcon;
}

export const Input: React.FC<InputProps> = ({ label, icon: Icon, className = '', ...props }) => {
  return (
    <div className="w-full space-y-2">
      {label && <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider ml-1">{label}</label>}
      <div className="relative group">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-blue-500 transition-colors">
            <Icon size={18} />
          </div>
        )}
        <input
          className={`w-full bg-zinc-900/50 border border-zinc-800 text-zinc-100 rounded-lg py-3 px-4 ${
            Icon ? 'pl-10' : ''
          } outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder:text-zinc-600 ${className}`}
          {...props}
        />
      </div>
    </div>
  );
};