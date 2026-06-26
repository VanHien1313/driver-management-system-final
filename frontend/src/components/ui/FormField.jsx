export default function FormField({ label, error, help, required = false, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1 block text-sm text-gray-600">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      {children}
      {help && !error && <p className="mt-1 text-xs text-gray-500">{help}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
