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
    safe: 'bg-green-50 text-green-800 border-green-200',
    caution: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
    neutral: 'bg-gray-100 text-gray-700 border-gray-200',
    info: 'bg-gray-800 text-white border-gray-800',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 rounded gap-1 font-medium',
    md: 'text-xs px-2.5 py-1 rounded-md gap-1.5 font-medium',
    lg: 'text-sm px-3 py-1 rounded-md gap-1.5 font-semibold',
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
