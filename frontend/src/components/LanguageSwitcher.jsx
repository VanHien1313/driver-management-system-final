import { useI18n } from '../i18n'

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n()

  return (
    <div
      className="inline-flex border border-gray-200 rounded-lg overflow-hidden bg-white"
      role="group"
      aria-label={t('language.selectLanguage')}
    >
      {['en', 'vi'].map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLanguage(option)}
          aria-pressed={language === option}
          title={option === 'en' ? t('language.english') : t('language.vietnamese')}
          className={`px-3 py-2 text-xs font-medium transition-colors ${
            language === option
              ? 'bg-blue-600 text-white'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          {t(option === 'en' ? 'language.shortEn' : 'language.shortVi')}
        </button>
      ))}
    </div>
  )
}
