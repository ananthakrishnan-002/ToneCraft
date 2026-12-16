import React, { useEffect } from 'react';
import { X } from 'lucide-react';

// ---------------------------------------------------------------------------
// 1. Button
// ---------------------------------------------------------------------------
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#8570B5]/50 disabled:cursor-not-allowed disabled:opacity-50';

  const variantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#8570B5] text-white hover:bg-[#745FA4] shadow-sm active:scale-[0.99]',
    secondary:
      'bg-[#E9E1D5] text-[#252525] hover:bg-[#DFD4C4] dark:bg-[#2E2E34] dark:text-[#F5F3EF] dark:hover:bg-[#3A3A42]',
    outline:
      'border border-[#DDD5C8] bg-white text-[#252525] hover:bg-[#F8F6F2] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF] dark:hover:bg-[#2F2F35]',
    ghost:
      'text-[#252525] hover:bg-[#EEE9F6]/70 dark:text-[#E4E4E7] dark:hover:bg-[#2E293D]',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 shadow-sm active:scale-[0.99]',
  };

  const sizeStyles: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      type={type}
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// ---------------------------------------------------------------------------
// 2. Card
// ---------------------------------------------------------------------------
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  hover = false,
  className = '',
  children,
  ...props
}) => {
  const paddingStyles: Record<NonNullable<CardProps['padding']>, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={`rounded-2xl border border-[#E5DFD5] bg-white shadow-sm dark:border-[#323238] dark:bg-[#252529] ${
        hover
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8570B5]/50 hover:shadow-md'
          : ''
      } ${paddingStyles[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Badge
// ---------------------------------------------------------------------------
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'violet'
    | 'beige'
    | 'success'
    | 'warning'
    | 'danger'
    | 'outline';
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  className = '',
  children,
  ...props
}) => {
  const variantStyles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default:
      'bg-[#F3EFE8] text-[#252525] dark:bg-[#32323A] dark:text-[#E4E4E7]',
    violet:
      'bg-[#EEE9F6] text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]',
    beige:
      'bg-[#E9E1D5] text-[#3F372C] dark:bg-[#38332B] dark:text-[#E9E1D5]',
    success:
      'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    warning:
      'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    danger:
      'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    outline:
      'border border-[#DDD5C8] text-[#666666] dark:border-[#3E3E46] dark:text-[#A1A1AA]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

// ---------------------------------------------------------------------------
// 4. Input
// ---------------------------------------------------------------------------
export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#252525] placeholder:text-[#999999] transition-colors focus:border-[#8570B5] focus:outline-none focus:ring-2 focus:ring-[#8570B5]/20 dark:bg-[#1E1E22] dark:text-[#F5F3EF] dark:placeholder:text-[#71717A] ${
          error
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
            : 'border-[#DDD5C8] dark:border-[#383840]'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">{hint}</p>
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Modal
// ---------------------------------------------------------------------------
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
}) => {
  // Close on Escape key and lock background page scroll while open
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizeStyles: Record<NonNullable<ModalProps['size']>, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tonecraft-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${sizeStyles[size]} overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] shadow-xl dark:border-[#323238] dark:bg-[#222226]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5DFD5] bg-white px-6 py-4 dark:border-[#323238] dark:bg-[#252529]">
          <div>
            <h3
              id="tonecraft-modal-title"
              className="font-serif text-lg font-semibold text-[#252525] dark:text-[#F5F3EF]"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#858585] dark:text-[#A1A1AA]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#858585] transition-colors hover:bg-[#F3EFE8] hover:text-[#252525] dark:hover:bg-[#323238] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>

        {/* Optional Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E5DFD5] bg-white px-6 py-3.5 dark:border-[#323238] dark:bg-[#252529]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};