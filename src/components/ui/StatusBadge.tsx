import React from 'react';
import { LucideIcon } from 'lucide-react';

export type BadgeVariant = 'critical' | 'warning' | 'confirmed' | 'neutral';

const variantStyles: Record<BadgeVariant, string> = {
  critical: 'bg-red-50 text-red-700 border-red-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

const dotStyles: Record<BadgeVariant, string> = {
  critical: 'bg-red-600',
  warning: 'bg-amber-500',
  confirmed: 'bg-emerald-600',
  neutral: 'bg-slate-400',
};

export function StatusBadge({
  variant,
  label,
  pulse = false,
}: {
  variant: BadgeVariant;
  label: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variantStyles[variant]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotStyles[variant]} ${
          pulse ? 'animate-pulse' : ''
        }`}
      />
      {label}
    </span>
  );
}

export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 animate-pulse">
      <div className="h-4 bg-slate-200 rounded w-1/3" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-3 bg-slate-100 rounded w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-lg p-8 text-center flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
