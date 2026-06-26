import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createTrainingResult,
  deleteTrainingResult,
  getTrainingCourses,
  getTrainingResults,
  updateTrainingResult
} from '../api/trainingApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateResult } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate, formatNumber } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const RESULT_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'pass', label: 'Pass' },
  { value: 'fail', label: 'Fail' }
]

const RESULT_BADGE = {
  pending: 'bg-yellow-100 text-yellow-700',
  pass: 'bg-green-100 text-green-700',
  fail: 'bg-red-100 text-red-700'
}

const EMPTY_FORM = {
  driver_id: '',
  course_id: '',
  attempt_number: '1',
  score: '',
  completed_at: '',
  certificate_number: ''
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
    course_id: record.course_id?.toString() ?? '',
    attempt_number: record.attempt_number?.toString() ?? '1',
    score: record.score === null || record.score === undefined ? '' : record.score.toString(),
    completed_at: record.completed_at ?? '',
    certificate_number: record.certificate_number ?? ''
  }
}

export default function TrainingResultsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canManage = hasPermission(user, 'training.manage')
  const homePath = getDefaultAuthorizedPath(user)
  const [results, setResults] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({ driver_id: '', course_id: '', result: '' })
  const [appliedFilters, setAppliedFilters] = useState({ driver_id: '', course_id: '', result: '' })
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

  async function loadCourses() {
    setLoadingCourses(true)
    try {
      const res = await getTrainingCourses({ limit: 100 })
      setCourses(res.data || [])
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setLoadingCourses(false)
    }
  }

  async function loadResults(nextSkip = skip) {
    setLoading(true)
    setError(null)

    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.driver_id) params.driver_id = Number(appliedFilters.driver_id)
    if (appliedFilters.course_id) params.course_id = Number(appliedFilters.course_id)
    if (appliedFilters.result) params.result = appliedFilters.result

    try {
      const res = await getTrainingResults(params)
      setResults(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  useEffect(() => {
    loadResults(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + results.length).toString(), [skip, results.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = { driver_id: '', course_id: '', result: '' }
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

  function validateForm() {
    const errors = {}
    const driverId = Number(form.driver_id)
    const courseId = Number(form.course_id)
    const attemptNumber = Number(form.attempt_number)
    const score = form.score === '' ? null : Number(form.score)

    if (!Number.isInteger(driverId) || driverId <= 0) {
      errors.driver_id = t('trainingResults.errors.invalidDriver')
    }
    if (!Number.isInteger(courseId) || courseId <= 0) {
      errors.course_id = t('trainingResults.errors.courseRequired')
    }
    if (!Number.isInteger(attemptNumber) || attemptNumber <= 0) {
      errors.attempt_number = t('trainingResults.errors.invalidAttempt')
    }
    if (score !== null && (!Number.isFinite(score) || score < 0)) {
      errors.score = t('trainingResults.errors.invalidScore')
    }
    if (form.certificate_number.trim().length > 50) {
      errors.certificate_number = t('trainingResults.errors.certificateTooLong')
    }

    return errors
  }

  function buildPayload() {
    return {
      driver_id: Number(form.driver_id),
      course_id: Number(form.course_id),
      attempt_number: Number(form.attempt_number),
      score: form.score === '' ? null : Number(form.score),
      completed_at: form.completed_at || null,
      certificate_number: form.certificate_number.trim() || null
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
        await updateTrainingResult(editing.id, payload)
      } else {
        await createTrainingResult(payload)
      }
      setModalOpen(false)
      await loadResults(0)
      setSkip(0)
      showToast('success', t(editing ? 'trainingResults.success.updated' : 'trainingResults.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(record) {
    const ok = window.confirm(t('trainingResults.confirmDelete', { id: record.id }))
    if (!ok) return

    setDeletingId(record.id)
    try {
      await deleteTrainingResult(record.id)
      await loadResults(skip)
      showToast('success', t('trainingResults.success.deleted'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="p-8">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />

      <div className="flex flex-col gap-4 mb-6">
        <PageHeader
          title={t('trainingResults.title')}
          backAction={(
            <Button variant="secondary" size="sm" onClick={() => navigate(homePath)}>
              {t('trainingResults.home')}
            </Button>
          )}
          actions={canManage && (
            <Button onClick={openCreate}>
              {t('trainingResults.createResult')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="number"
              min="1"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              placeholder={t('trainingResults.filters.driver')}
              value={filters.driver_id}
              onChange={(e) => setFilters({ ...filters, driver_id: e.target.value })}
            />
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              value={filters.course_id}
              onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
              disabled={loadingCourses}
            >
              <option value="">{loadingCourses ? t('trainingResults.loadingCourses') : t('trainingResults.filters.allCourses')}</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code} - {course.course_name}
                </option>
              ))}
            </select>
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              value={filters.result}
              onChange={(e) => setFilters({ ...filters, result: e.target.value })}
            >
              {RESULT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value ? translateResult(t, option.value) : t('trainingResults.filters.allResults')}</option>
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
      </div>

      {error && (
        <div className="mb-4">
          <ErrorState title={t('trainingResults.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.driver')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.course')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.attempt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.score')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.result')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.completedAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.certificateNumber')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.createdAt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingResults.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="10" className="p-6 text-center text-gray-500">{t('trainingResults.loading')}</td>
                </tr>
              )}

              {!loading && results.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.course_id}</td>
                  <td className="p-3 text-sm text-right">{record.attempt_number}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.score, language)}</td>
                  <td className="p-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${RESULT_BADGE[record.result] || 'bg-gray-100 text-gray-700'}`}>
                      {translateResult(t, record.result)}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.completed_at, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{record.certificate_number || '-'}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.created_at, language)}</td>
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
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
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

              {!loading && results.length === 0 && (
                <tr>
                  <td colSpan="10" className="p-6 text-center text-gray-500">{t('trainingResults.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('trainingResults.showing', { count: totalLabel })}</span>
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
            disabled={results.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={t(editing ? 'trainingResults.editResult' : 'trainingResults.createResult')}
        onClose={closeModal}
        closeLabel={t('common.close')}
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('trainingResults.form.driver')} required error={formErrors.driver_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingResults.form.course')} required error={formErrors.course_id}>
                <select
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                  disabled={loadingCourses}
                >
                  <option value="">{loadingCourses ? t('trainingResults.loadingCourses') : t('trainingResults.form.selectCourse')}</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.course_code} - {course.course_name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('trainingResults.form.attempt')} required error={formErrors.attempt_number}>
                <input
                  type="number"
                  min="1"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.attempt_number}
                  onChange={(e) => setForm({ ...form, attempt_number: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingResults.form.score')} error={formErrors.score}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.score}
                  onChange={(e) => setForm({ ...form, score: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingResults.form.completedAt')}>
                <input
                  type="date"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.completed_at}
                  onChange={(e) => setForm({ ...form, completed_at: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingResults.form.certificateNumber')} error={formErrors.certificate_number}>
                <input
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.certificate_number}
                  onChange={(e) => setForm({ ...form, certificate_number: e.target.value })}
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
