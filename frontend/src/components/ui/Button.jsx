const VARIANT_CLASSES = {
  primary: 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-200',
  secondary: 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-200',
  danger: 'border-red-600 bg-red-600 text-white hover:bg-red-700 focus:ring-red-200',
  success: 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-200',
  ghost: 'border-transparent bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:ring-gray-200'
}

const SIZE_CLASSES = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-base'
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  type,
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-xl border font-medium transition-colors',
    'focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-55',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className
  ].join(' ')

  return (
    <button
      type={type || 'button'}
      disabled={disabled || loading}
      className={classes}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </button>
  )
}
