import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createTrainingCourse,
  deleteTrainingCourse,
  getTrainingCourses,
  updateTrainingCourse
} from '../api/trainingApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate, formatNumber } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
]

const MANDATORY_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'True' },
  { value: 'false', label: 'False' }
]

const COURSE_STATUSES = ['scheduled', 'ongoing', 'completed', 'cancelled']

const STATUS_BADGE = {
  scheduled: 'bg-blue-100 text-blue-700',
  ongoing: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-200 text-gray-700'
}

const EMPTY_FORM = {
  course_code: '',
  course_name: '',
  description: '',
  instructor: '',
  max_score: '100',
  pass_score: '60',
  is_mandatory: false,
  start_date: '',
  end_date: '',
  status: 'scheduled'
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

function toForm(course) {
  return {
    course_code: course.course_code ?? '',
    course_name: course.course_name ?? '',
    description: course.description ?? '',
    instructor: course.instructor ?? '',
    max_score: course.max_score?.toString() ?? '100',
    pass_score: course.pass_score?.toString() ?? '60',
    is_mandatory: Boolean(course.is_mandatory),
    start_date: course.start_date ?? '',
    end_date: course.end_date ?? '',
    status: course.status ?? 'scheduled'
  }
}

export default function TrainingCoursesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canManage = hasPermission(user, 'training.manage')
  const homePath = getDefaultAuthorizedPath(user)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({ status: '', is_mandatory: '', search: '' })
  const [appliedFilters, setAppliedFilters] = useState({ status: '', is_mandatory: '', search: '' })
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

  async function loadCourses(nextSkip = skip) {
    setLoading(true)
    setError(null)

    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.status) params.status = appliedFilters.status
    if (appliedFilters.is_mandatory) params.is_mandatory = appliedFilters.is_mandatory === 'true'
    if (appliedFilters.search.trim()) params.search = appliedFilters.search.trim()

    try {
      const res = await getTrainingCourses(params)
      setCourses(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourses(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + courses.length).toString(), [skip, courses.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = { status: '', is_mandatory: '', search: '' }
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

  function openEdit(course) {
    setEditing(course)
    setForm(toForm(course))
    setFormErrors({})
    setModalOpen(true)
  }

  function closeModal() {
    if (submitting) return
    setModalOpen(false)
  }

  function validateForm() {
    const errors = {}
    const maxScore = form.max_score === '' ? null : Number(form.max_score)
    const passScore = form.pass_score === '' ? null : Number(form.pass_score)

    if (!form.course_code.trim()) errors.course_code = t('trainingCourses.errors.courseCodeRequired')
    if (!form.course_name.trim()) errors.course_name = t('trainingCourses.errors.courseNameRequired')
    if (maxScore !== null && (!Number.isFinite(maxScore) || maxScore <= 0)) {
      errors.max_score = t('trainingCourses.errors.invalidMaxScore')
    }
    if (passScore !== null && (!Number.isFinite(passScore) || passScore < 0)) {
      errors.pass_score = t('trainingCourses.errors.invalidPassScore')
    }
    if (maxScore !== null && passScore !== null && passScore > maxScore) {
      errors.pass_score = t('trainingCourses.errors.passScoreTooHigh')
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      errors.end_date = t('trainingCourses.errors.invalidDateRange')
    }
    if (!COURSE_STATUSES.includes(form.status)) errors.status = t('trainingCourses.errors.invalidStatus')

    return errors
  }

  function buildPayload() {
    const payload = {
      course_code: form.course_code.trim(),
      course_name: form.course_name.trim(),
      description: form.description.trim() || null,
      instructor: form.instructor.trim() || null,
      is_mandatory: Boolean(form.is_mandatory),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      status: form.status || 'scheduled'
    }

    if (form.max_score !== '') payload.max_score = Number(form.max_score)
    if (form.pass_score !== '') payload.pass_score = Number(form.pass_score)

    return payload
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
        await updateTrainingCourse(editing.id, payload)
      } else {
        await createTrainingCourse(payload)
      }
      setModalOpen(false)
      await loadCourses(0)
      setSkip(0)
      showToast('success', t(editing ? 'trainingCourses.success.updated' : 'trainingCourses.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(course) {
    const ok = window.confirm(t('trainingCourses.confirmDelete', { code: course.course_code }))
    if (!ok) return

    setDeletingId(course.id)
    try {
      await deleteTrainingCourse(course.id)
      await loadCourses(skip)
      showToast('success', t('trainingCourses.success.deleted'))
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
          title={t('trainingCourses.title')}
          backAction={(
            <Button variant="secondary" size="sm" onClick={() => navigate(homePath)}>
              {t('trainingCourses.home')}
            </Button>
          )}
          actions={canManage && (
            <Button onClick={openCreate}>
              {t('trainingCourses.createCourse')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value ? translateStatus(t, option.value) : t('trainingCourses.filters.allStatuses')}</option>
              ))}
            </select>
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              value={filters.is_mandatory}
              onChange={(e) => setFilters({ ...filters, is_mandatory: e.target.value })}
            >
              {MANDATORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value === '' ? t('trainingCourses.filters.allMandatory') : option.value === 'true' ? t('common.yes') : t('common.no')}</option>
              ))}
            </select>
            <input
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
              placeholder={t('trainingCourses.filters.search')}
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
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
          <ErrorState title={t('trainingCourses.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.code')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.name')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.instructor')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.maxScore')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.passScore')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.mandatory')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.startDate')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.endDate')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.status')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.createdAt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('trainingCourses.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="12" className="p-6 text-center text-gray-500">{t('trainingCourses.loading')}</td>
                </tr>
              )}

              {!loading && courses.map((course) => (
                <tr key={course.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{course.id}</td>
                  <td className="p-3 text-sm font-medium text-gray-900">{course.course_code}</td>
                  <td className="p-3 text-sm text-gray-700">{course.course_name}</td>
                  <td className="p-3 text-sm text-gray-600">{course.instructor || '-'}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(course.max_score, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(course.pass_score, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{course.is_mandatory ? t('common.yes') : t('common.no')}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(course.start_date, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(course.end_date, language)}</td>
                  <td className="p-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[course.status] || 'bg-gray-100 text-gray-700'}`}>
                      {translateStatus(t, course.status)}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(course.created_at, language)}</td>
                  <td className="p-3 text-right">
                    {canManage ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(course)}
                        >
                          {t('common.edit')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === course.id}
                          onClick={() => handleDelete(course)}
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

              {!loading && courses.length === 0 && (
                <tr>
                  <td colSpan="12" className="p-6 text-center text-gray-500">{t('trainingCourses.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('trainingCourses.showing', { count: totalLabel })}</span>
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
            disabled={courses.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={t(editing ? 'trainingCourses.editCourse' : 'trainingCourses.createCourse')}
        onClose={closeModal}
        maxWidth="max-w-3xl"
        closeLabel={t('common.close')}
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('trainingCourses.form.courseCode')} required error={formErrors.course_code}>
                <input
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.course_code}
                  onChange={(e) => setForm({ ...form, course_code: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.courseName')} required error={formErrors.course_name}>
                <input
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.course_name}
                  onChange={(e) => setForm({ ...form, course_name: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.instructor')} error={formErrors.instructor}>
                <input
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.instructor}
                  onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.status')} error={formErrors.status}>
                <select
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {COURSE_STATUSES.map((status) => (
                    <option key={status} value={status}>{translateStatus(t, status)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('trainingCourses.form.maxScore')} error={formErrors.max_score}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.max_score}
                  onChange={(e) => setForm({ ...form, max_score: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.passScore')} error={formErrors.pass_score}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.pass_score}
                  onChange={(e) => setForm({ ...form, pass_score: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.startDate')}>
                <input
                  type="date"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('trainingCourses.form.endDate')} error={formErrors.end_date}>
                <input
                  type="date"
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </FormField>

              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.is_mandatory}
                    onChange={(e) => setForm({ ...form, is_mandatory: e.target.checked })}
                  />
                  {t('trainingCourses.form.isMandatory')}
                </label>
              </div>

              <div className="md:col-span-2">
                <FormField label={t('trainingCourses.form.description')}>
                <textarea
                  className="w-full border rounded-xl px-3 py-2.5 text-sm"
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
                </FormField>
              </div>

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
