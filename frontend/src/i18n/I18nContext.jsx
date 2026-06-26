import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import en from './translations/en'
import vi from './translations/vi'

const I18nContext = createContext(null)
const STORAGE_KEY = 'app_language'
export const supportedLanguages = ['en', 'vi']

const translations = { en, vi }

function isSupportedLanguage(language) {
  return supportedLanguages.includes(language)
}

function getInitialLanguage() {
  const savedLanguage = localStorage.getItem(STORAGE_KEY)
  if (isSupportedLanguage(savedLanguage)) return savedLanguage

  return navigator.language?.toLowerCase().startsWith('vi') ? 'vi' : 'en'
}

function getNestedValue(dictionary, key) {
  return key.split('.').reduce((value, part) => value?.[part], dictionary)
}

function interpolate(value, params) {
  if (typeof value !== 'string' || !params) return value

  return Object.entries(params).reduce(
    (result, [key, replacement]) => result.split(`{${key}}`).join(String(replacement)),
    value
  )
}

export function I18nProvider({ children }) {
  const [language, setCurrentLanguage] = useState(getInitialLanguage)

  const setLanguage = useCallback((nextLanguage) => {
    if (!isSupportedLanguage(nextLanguage)) return
    setCurrentLanguage(nextLanguage)
    localStorage.setItem(STORAGE_KEY, nextLanguage)
  }, [])

  const t = useCallback((key, params) => {
    const currentValue = getNestedValue(translations[language], key)
    const fallbackValue = getNestedValue(translations.en, key)
    return interpolate(currentValue ?? fallbackValue ?? key, params)
  }, [language])

  const value = useMemo(() => ({
    language,
    setLanguage,
    supportedLanguages,
    t
  }), [language, setLanguage, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return context
}
