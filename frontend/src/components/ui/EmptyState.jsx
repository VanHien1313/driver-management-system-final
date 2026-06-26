export default function EmptyState({ title, message, actions }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
      {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
      {message && <p className="mt-2 text-sm text-gray-500">{message}</p>}
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
}
