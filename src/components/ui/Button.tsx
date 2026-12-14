import { Loader2 } from 'lucide-react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import clsx from 'clsx'

type Variant = 'primary' | 'ghost' | 'danger'
const V: Record<Variant, string> = { primary: 'btn-primary', ghost: 'btn-ghost', danger: 'btn-danger' }

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  small?: boolean
  loading?: boolean
  icon?: ReactNode
}

export function Button({ variant = 'primary', small, loading, icon, className, children, disabled, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} className={clsx('btn', V[variant], small && 'btn-sm', className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: Variant
  small?: boolean
  icon?: ReactNode
  external?: boolean
}

export function LinkButton({ variant = 'primary', small, icon, external, className, children, ...rest }: LinkProps) {
  return (
    <a
      className={clsx('btn', V[variant], small && 'btn-sm', className)}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {icon}
      {children}
    </a>
  )
}
