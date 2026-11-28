import { Link } from 'react-router-dom'

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 focus-visible:ring-2 focus-visible:ring-iitblue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const variants = {
  primary:
    'bg-iitblue text-white shadow-sm hover:bg-iitblue-dark hover:shadow-md active:translate-y-px',
  secondary:
    'bg-white text-navy ring-1 ring-slate-200 hover:ring-iitblue hover:text-iitblue',
  ghost: 'text-iitblue hover:bg-iitblue-light',
  gold: 'bg-gold text-navy shadow-sm hover:bg-gold-dark hover:text-white',
  outlineLight:
    'border border-white/70 text-white hover:bg-white hover:text-navy',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
}

const sizes = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-base',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  className = '',
  ...props
}) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`

  if (to && !props.disabled) {
    return (
      <Link to={to} className={cls} {...props}>
        {children}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={cls} {...props}>
        {children}
      </a>
    )
  }
  return (
    <button className={cls} {...props}>
      {children}
    </button>
  )
}
