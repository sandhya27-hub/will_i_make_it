import React from 'react';

export type BadgeVariant = 'safe' | 'caution' | 'danger' | 'neutral' | 'info';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}) => {
  const variantStyles: Record<BadgeVariant, string> = {
    safe: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    caution: 'bg-amber-50 text-amber-900 border-amber-300',
    danger: 'bg-rose-50 text-rose-900 border-rose-200',
    neutral: 'bg-stone-100 text-stone-700 border-stone-200',
    info: 'bg-emerald-950 text-emerald-50 border-emerald-800',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 rounded-md gap-1 font-medium',
    md: 'text-xs px-2.5 py-1 rounded-lg gap-1.5 font-semibold tracking-wide',
    lg: 'text-sm px-3.5 py-1.5 rounded-xl gap-2 font-bold tracking-wider',
  };

  return (
    <span
      className={`inline-flex items-center border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
