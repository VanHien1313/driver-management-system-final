import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createTrainingEvaluation,
  deleteTrainingEvaluation,
  getTrainingEvaluations,
  updateTrainingEvaluation
} from '../api/trainingApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate, formatNumber } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const GRADE_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
  { value: 'C', label: 'C' },
  { value: 'D', label: 'D' },
  { value: 'F', label: 'F' }
]

const MONTH_OPTIONS = [
  { value: '', label: 'All' },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1)
  }))
]

const GRADE_VALUES = ['A', 'B', 'C', 'D', 'F']

const GRADE_BADGE = {
  A: 'bg-green-100 text-green-700',
  B: 'bg-blue-100 text-blue-700',
  C: 'bg-yellow-100 text-yellow-700',
  D: 'bg-orange-100 text-orange-700',
  F: 'bg-red-100 text-red-700'
}

const now = new Date()

const EMPTY_FORM = {
  driver_id: '',
  evaluation_month: String(now.getMonth() + 1),
  evaluation_year: String(now.getFullYear()),
  kpi_score: '',
  customer_rating: '',
  safety_score: '',
  overall_grade: '',
  manager_note: '',
  evaluator_id: '',
  is_acknowledged: false,
  acknowledged_at: ''
}

function parseValidationErrors(err) {
  const data = err.response?.data
  const details = data?.errors || data?.detail
  if (!Array.isArray(details)) return null

  const fieldErrors = {}
  details.forEach((item) => {
    const field = item.field || item.loc?.[item.loc.length - 1]
    const message = item.message || item.msg
    if (field && message) fieldErrors[field] = message
  })
  return fieldErrors
}

function toForm(record) {
  return {
    driver_id: record.driver_id?.toString() ?? '',
    evaluation_month: record.evaluation_month?.toString() ?? '',
    evaluation_year: record.evaluation_year?.toString() ?? '',
    kpi_score: record.kpi_score === null || record.kpi_score === undefined ? '' : record.kpi_score.toString(),
    customer_rating: record.customer_rating === null || record.customer_rating === undefined ? '' : record.customer_rating.toString(),
    safety_score: record.safety_score === null || record.safety_score === undefined ? '' : record.safety_score.toString(),
    overall_grade: record.overall_grade ?? '',
    manager_note: record.manager_note ?? '',
    evaluator_id: record.evaluator_id === null || record.evaluator_id === undefined ? '' : record.evaluator_id.toString(),
    is_acknowledged: Boolean(record.is_acknowledged),
    acknowledged_at: record.acknowledged_at ? record.acknowledged_at.slice(0, 10) : ''
  }
}

export default function DriverEvaluationsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canManage = hasPermission(user, 'evaluation.manage')
  const homePath = getDefaultAuthorizedPath(user)
  const [evaluations, setEvaluations] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({
    driver_id: '',
    evaluation_month: '',
    evaluation_year: '',
    overall_grade: ''
  })
  const [appliedFilters, setAppliedFilters] = useState({
    driver_id: '',
    evaluation_month: '',
    evaluation_year: '',
    overall_grade: ''
  })
  const [skip, setSkip] = useState(0)
  const [limit] = useState(50)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadEvaluations(nextSkip = skip) {
    setLoading(true)
    setError(null)

    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.driver_id) params.driver_id = Number(appliedFilters.driver_id)
    if (appliedFilters.evaluation_month) params.evaluation_month = Number(appliedFilters.evaluation_month)
    if (appliedFilters.evaluation_year) params.evaluation_year = Number(appliedFilters.evaluation_year)
    if (appliedFilters.overall_grade) params.overall_grade = appliedFilters.overall_grade

    try {
      const res = await getTrainingEvaluations(params)
      setEvaluations(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEvaluations(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + evaluations.length).toString(), [skip, evaluations.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = {
      driver_id: '',
      evaluation_month: '',
      evaluation_year: '',
      overall_grade: ''
    }
    setFilters(empty)
    setAppliedFilters(empty)
    setSkip(0)
  }

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setModalOpen(true)
  }

  function openEdit(record) {
    setEditing(record)
    setForm(toForm(record))
    setFormErrors({})
    setModalOpen(true)
  }

  function closeModal() {
    if (submitting) return
    setModalOpen(false)
  }

  function validateOptionalNumber(value, min, max, message) {
    if (value === '') return null
    const number = Number(value)
    if (!Number.isFinite(number) || number < min || number > max) return message
    return null
  }

  function validateForm() {
    const errors = {}
    const driverId = Number(form.driver_id)
    const month = Number(form.evaluation_month)
    const year = Number(form.evaluation_year)
    const evaluatorId = form.evaluator_id === '' ? null : Number(form.evaluator_id)

    if (!Number.isInteger(driverId) || driverId <= 0) {
      errors.driver_id = t('evaluations.errors.invalidDriver')
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      errors.evaluation_month = t('evaluations.errors.invalidMonth')
    }
    if (!Number.isInteger(year) || year < 2020) {
      errors.evaluation_year = t('evaluations.errors.invalidYear')
    }

    const kpiError = validateOptionalNumber(form.kpi_score, 0, 100, t('evaluations.errors.invalidKpi'))
    if (kpiError) errors.kpi_score = kpiError

    const ratingError = validateOptionalNumber(form.customer_rating, 0, 5, t('evaluations.errors.invalidRating'))
    if (ratingError) errors.customer_rating = ratingError

    const safetyError = validateOptionalNumber(form.safety_score, 0, 100, t('evaluations.errors.invalidSafety'))
    if (safetyError) errors.safety_score = safetyError

    if (form.overall_grade && !GRADE_VALUES.includes(form.overall_grade)) {
      errors.overall_grade = t('evaluations.errors.invalidGrade')
    }
    if (evaluatorId !== null && (!Number.isInteger(evaluatorId) || evaluatorId <= 0)) {
      errors.evaluator_id = t('evaluations.errors.invalidEvaluator')
    }

    return errors
  }

  function buildPayload() {
    return {
      driver_id: Number(form.driver_id),
      evaluation_month: Number(form.evaluation_month),
      evaluation_year: Number(form.evaluation_year),
      kpi_score: form.kpi_score === '' ? null : Number(form.kpi_score),
      customer_rating: form.customer_rating === '' ? null : Number(form.customer_rating),
      safety_score: form.safety_score === '' ? null : Number(form.safety_score),
      overall_grade: form.overall_grade || null,
      manager_note: form.manager_note.trim() || null,
      evaluator_id: form.evaluator_id === '' ? null : Number(form.evaluator_id),
      is_acknowledged: Boolean(form.is_acknowledged),
      acknowledged_at: form.acknowledged_at || null
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errors = validateForm()
    if (Object.keys(errors).length) {
      setFormErrors(errors)
      return
    }

    setSubmitting(true)
    try {
      const payload = buildPayload()
      if (editing) {
        await updateTrainingEvaluation(editing.id, payload)
      } else {
        await createTrainingEvaluation(payload)
      }
      setModalOpen(false)
      await loadEvaluations(0)
      setSkip(0)
      showToast('success', t(editing ? 'evaluations.success.updated' : 'evaluations.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(record) {
    const ok = window.confirm(t('evaluations.confirmDelete', { id: record.id }))
    if (!ok) return

    setDeletingId(record.id)
    try {
      await deleteTrainingEvaluation(record.id)
      await loadEvaluations(skip)
      showToast('success', t('evaluations.success.deleted'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="p-8 space-y-6">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />

      <PageHeader
        title={t('evaluations.title')}
        backAction={(
          <Button variant="secondary" size="sm" onClick={() => navigate(homePath)}>
            {t('evaluations.home')}
          </Button>
        )}
        actions={canManage && (
          <Button onClick={openCreate}>
            {t('evaluations.createEvaluation')}
          </Button>
        )}
      />

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <input
            type="number"
            min="1"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder={t('evaluations.filters.driver')}
            value={filters.driver_id}
            onChange={(e) => setFilters({ ...filters, driver_id: e.target.value })}
          />
          <select
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
            value={filters.evaluation_month}
            onChange={(e) => setFilters({ ...filters, evaluation_month: e.target.value })}
          >
            {MONTH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.value || t('evaluations.filters.allMonths')}</option>
            ))}
          </select>
          <input
            type="number"
            min="2020"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder={t('evaluations.filters.year')}
            value={filters.evaluation_year}
            onChange={(e) => setFilters({ ...filters, evaluation_year: e.target.value })}
          />
          <select
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
            value={filters.overall_grade}
            onChange={(e) => setFilters({ ...filters, overall_grade: e.target.value })}
          >
            {GRADE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.value || t('evaluations.filters.allGrades')}</option>
            ))}
          </select>
          <Button onClick={handleSearch}>
            {t('common.search')}
          </Button>
          <Button variant="secondary" onClick={handleReset}>
            {t('common.reset')}
          </Button>
        </div>
      </Card>

      {error && (
        <ErrorState title={t('evaluations.errors.loadFailed')} message={error} />
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.driver')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.month')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.year')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.kpiScore')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.customerRating')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.safetyScore')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.grade')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.acknowledged')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.evaluator')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.createdAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.updatedAt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600 whitespace-nowrap">{t('evaluations.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('evaluations.loading')}</td>
                </tr>
              )}

              {!loading && evaluations.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.evaluation_month}</td>
                  <td className="p-3 text-sm text-gray-700">{record.evaluation_year}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.kpi_score, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.customer_rating, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.safety_score, language)}</td>
                  <td className="p-3 text-sm">
                    {record.overall_grade ? (
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${GRADE_BADGE[record.overall_grade] || 'bg-gray-100 text-gray-700'}`}>
                        {record.overall_grade}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="p-3 text-sm text-gray-600">{record.is_acknowledged ? t('common.yes') : t('common.no')}</td>
                  <td className="p-3 text-sm text-gray-600">{record.evaluator_id ?? '-'}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.created_at, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.updated_at, language)}</td>
                  <td className="p-3 text-right">
                    {canManage ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(record)}
                        >
                          {t('common.edit')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === record.id}
                          onClick={() => handleDelete(record)}
                          className="text-red-600 hover:text-red-700"
                        >
                          {t('common.delete')}
                        </Button>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}

              {!loading && evaluations.length === 0 && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('evaluations.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <span className="text-sm text-gray-500">{t('evaluations.showing', { count: totalLabel })}</span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={skip === 0 || loading}
            onClick={() => setSkip(Math.max(skip - limit, 0))}
          >
            {t('common.previous')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={evaluations.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={t(editing ? 'evaluations.editEvaluation' : 'evaluations.createEvaluation')}
        onClose={closeModal}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('evaluations.form.driver')} required error={formErrors.driver_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.month')} required error={formErrors.evaluation_month}>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.evaluation_month}
                  onChange={(e) => setForm({ ...form, evaluation_month: e.target.value })}
                >
                  <option value="">{t('evaluations.form.selectMonth')}</option>
                  {MONTH_OPTIONS.filter((option) => option.value).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('evaluations.form.year')} required error={formErrors.evaluation_year}>
                <input
                  type="number"
                  min="2020"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.evaluation_year}
                  onChange={(e) => setForm({ ...form, evaluation_year: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.grade')} error={formErrors.overall_grade}>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.overall_grade}
                  onChange={(e) => setForm({ ...form, overall_grade: e.target.value })}
                >
                  <option value="">{t('evaluations.form.noGrade')}</option>
                  {GRADE_VALUES.map((grade) => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('evaluations.form.kpiScore')} error={formErrors.kpi_score}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.kpi_score}
                  onChange={(e) => setForm({ ...form, kpi_score: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.customerRating')} error={formErrors.customer_rating}>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.01"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.customer_rating}
                  onChange={(e) => setForm({ ...form, customer_rating: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.safetyScore')} error={formErrors.safety_score}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.safety_score}
                  onChange={(e) => setForm({ ...form, safety_score: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.evaluator')} error={formErrors.evaluator_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.evaluator_id}
                  onChange={(e) => setForm({ ...form, evaluator_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('evaluations.form.acknowledgedAt')}>
                <input
                  type="date"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.acknowledged_at}
                  onChange={(e) => setForm({ ...form, acknowledged_at: e.target.value })}
                />
              </FormField>

              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.is_acknowledged}
                    onChange={(e) => setForm({ ...form, is_acknowledged: e.target.checked })}
                  />
                  {t('evaluations.form.isAcknowledged')}
                </label>
              </div>

              <FormField label={t('evaluations.form.managerNote')} className="md:col-span-2">
                <textarea
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  rows="3"
                  value={form.manager_note}
                  onChange={(e) => setForm({ ...form, manager_note: e.target.value })}
                />
              </FormField>

              <div className="md:col-span-2 flex justify-end gap-3 mt-2">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={closeModal}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  loading={submitting}
                >
                  {submitting ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </form>
      </ModalShell>
    </div>
  )
}
