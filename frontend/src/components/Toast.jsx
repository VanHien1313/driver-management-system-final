import { useI18n } from '../i18n'

export default function Toast({ type = 'success', message, onClose }) {
  const { t } = useI18n()
  if (!message) return null

  const isError = type === 'error'
  const baseClass = 'fixed top-4 right-4 z-50 flex items-start gap-3 border rounded-lg px-4 py-3 shadow'
  const colorClass = isError
    ? 'bg-red-50 text-red-700 border-red-200'
    : 'bg-green-50 text-green-700 border-green-200'

  return (
    <div className={`${baseClass} ${colorClass}`}>
      <span className="text-sm">{message}</span>
      {isError && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium px-2 py-1 rounded border border-red-200 hover:bg-red-100"
        >
          {t('common.close')}
        </button>
      )}
    </div>
  )
}
