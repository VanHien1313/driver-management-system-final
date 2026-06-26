export default function ErrorState({ title, message, actions }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50 px-6 py-8 text-center">
      {title && <h2 className="text-lg font-semibold text-red-900">{title}</h2>}
      {message && <p className="mt-2 text-sm text-red-700">{message}</p>}
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
}
