import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  id: string;
  title: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  iconColor: string;
  bgColor: string;
  borderColor?: string;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  id,
  title,
  value,
  subtext,
  icon: Icon,
  iconColor,
  bgColor,
  borderColor = 'border-slate-800/80',
  onClick,
}) => {
  return (
    <div
      id={id}
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl border ${borderColor} ${bgColor} p-5 transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:border-slate-700 hover:shadow-lg hover:shadow-slate-900/30' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            {title}
          </p>
          <h3 className="mt-2 text-3xl font-bold text-slate-100 tracking-tight">
            {value}
          </h3>
          {subtext && (
            <p className="mt-1 text-xs text-slate-400">
              {subtext}
            </p>
          )}
        </div>
        <div className={`rounded-lg p-3 ${iconColor} bg-slate-850 border border-slate-700/30`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      
      {/* Decorative gradient background glow */}
      <div className="absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-slate-500/5 blur-xl pointer-events-none" />
    </div>
  );
};
