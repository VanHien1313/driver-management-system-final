export default function PageHeader({ title, subtitle, eyebrow, actions, backAction }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
      <div className="min-w-0">
        {backAction && <div className="mb-3">{backAction}</div>}
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{eyebrow}</p>
        )}
        <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
