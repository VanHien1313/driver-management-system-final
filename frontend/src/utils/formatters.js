export function getLocale(language) {
  return language === 'vi' ? 'vi-VN' : 'en-US'
}

export function formatDate(value, language) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat(getLocale(language)).format(date)
}

export function formatDateTime(value, language) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat(getLocale(language), {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(date)
}

export function formatTime(value, language) {
  if (!value) return '-'
  const date = new Date(value)
  if (!Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat(getLocale(language), {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  return typeof value === 'string' ? value.slice(0, 5) : '-'
}

export function formatNumber(value, language) {
  if (value === null || value === undefined || value === '') return '-'
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  return new Intl.NumberFormat(getLocale(language), { maximumFractionDigits: 2 }).format(number)
}

export function formatCurrency(value, language) {
  if (value === null || value === undefined || value === '') return '-'
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  return new Intl.NumberFormat(getLocale(language), {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  }).format(number)
}

export function formatPercent(value, language) {
  if (value === null || value === undefined || value === '') return '-'
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  return new Intl.NumberFormat(getLocale(language), {
    style: 'percent',
    maximumFractionDigits: 2
  }).format(number / 100)
}
