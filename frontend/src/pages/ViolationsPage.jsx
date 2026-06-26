import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  appealViolation,
  createViolation,
  deleteViolation,
  getViolations,
  resolveViolation,
  updateViolation
} from '../api/violationApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus, translateViolationLevel } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatCurrency, formatDate } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = ['', 'open', 'resolved', 'appealed', 'dismissed']
const LEVEL_OPTIONS = ['', 'light', 'medium', 'severe']
const APPEALED_OPTIONS = ['', 'true', 'false']

const VIOLATION_LEVELS = ['light', 'medium', 'severe']
const VIOLATION_STATUSES = ['open', 'resolved', 'appealed', 'dismissed']

const STATUS_BADGE = {
  open: 'bg-blue-100 text-blue-700',
  resolved: 'bg-green-100 text-green-700',
  appealed: 'bg-purple-100 text-purple-700',
  dismissed: 'bg-gray-200 text-gray-700'
}

const LEVEL_BADGE = {
  light: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  severe: 'bg-red-100 text-red-700'
}

const EMPTY_FORM = {
  driver_id: '',
  violation_code: '',
  violation_date: '',
  content: '',
  level: 'light',
  penalty_amount: '0',
  action: '',
  status: 'open',
  is_appealed: false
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
    violation_code: record.violation_code ?? '',
    violation_date: record.violation_date ?? '',
    content: record.content ?? '',
    level: record.level ?? 'light',
    penalty_amount: record.penalty_amount?.toString() ?? '0',
    action: record.action ?? '',
    status: record.status ?? 'open',
    is_appealed: Boolean(record.is_appealed)
  }
}

export default function ViolationsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canManage = hasPermission(user, 'violation.manage')
  const canResolvePermission = hasPermission(user, 'violation.resolve')
  const homePath = getDefaultAuthorizedPath(user)
  const [violations, setViolations] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({
    driver_id: '',
    from_date: '',
    to_date: '',
    status: '',
    level: '',
    is_appealed: ''
  })
  const [appliedFilters, setAppliedFilters] = useState({
    driver_id: '',
    from_date: '',
    to_date: '',
    status: '',
    level: '',
    is_appealed: ''
  })
  const [skip, setSkip] = useState(0)
  const [limit] = useState(20)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState(null)

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadViolations(nextSkip = skip) {
    setLoading(true)
    setError(null)
    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.driver_id) params.driver_id = Number(appliedFilters.driver_id)
    if (appliedFilters.from_date) params.from_date = appliedFilters.from_date
    if (appliedFilters.to_date) params.to_date = appliedFilters.to_date
    if (appliedFilters.status) params.status = appliedFilters.status
    if (appliedFilters.level) params.level = appliedFilters.level
    if (appliedFilters.is_appealed) params.is_appealed = appliedFilters.is_appealed === 'true'

    try {
      const res = await getViolations(params)
      setViolations(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadViolations(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + violations.length).toString(), [skip, violations.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = { driver_id: '', from_date: '', to_date: '', status: '', level: '', is_appealed: '' }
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
    const penaltyAmount = Number(form.penalty_amount)

    if (!Number.isInteger(driverId) || driverId <= 0) {
      errors.driver_id = t('violations.errors.invalidDriver')
    }
    if (!form.violation_date) errors.violation_date = t('violations.errors.dateRequired')
    if (!form.content.trim()) errors.content = t('violations.errors.contentRequired')
    if (!VIOLATION_LEVELS.includes(form.level)) errors.level = t('violations.errors.invalidLevel')
    if (!VIOLATION_STATUSES.includes(form.status)) errors.status = t('violations.errors.invalidStatus')
    if (!Number.isFinite(penaltyAmount) || penaltyAmount < 0) {
      errors.penalty_amount = t('violations.errors.invalidPenalty')
    }

    return errors
  }

  function buildPayload() {
    const payload = {
      driver_id: Number(form.driver_id),
      violation_date: form.violation_date,
      content: form.content,
      level: form.level,
      penalty_amount: Number(form.penalty_amount),
      status: form.status,
      is_appealed: Boolean(form.is_appealed)
    }

    if (form.violation_code) payload.violation_code = form.violation_code
    if (form.action) payload.action = form.action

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
        await updateViolation(editing.id, payload)
      } else {
        await createViolation(payload)
      }
      setModalOpen(false)
      await loadViolations(0)
      setSkip(0)
      showToast('success', editing ? t('violations.success.updated') : t('violations.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(record) {
    const ok = window.confirm(t('violations.confirm.delete', { id: record.id }))
    if (!ok) return

    setActionLoadingId(record.id)
    try {
      await deleteViolation(record.id)
      await loadViolations(skip)
      showToast('success', t('violations.success.deleted'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleAppeal(record) {
    const action = window.prompt(t('violations.prompts.appealNote'), '')
    if (action === null) return

    setActionLoadingId(record.id)
    try {
      const payload = action.trim() ? { action: action.trim() } : {}
      await appealViolation(record.id, payload)
      await loadViolations(skip)
      showToast('success', t('violations.success.appealed'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleResolve(record) {
    const action = window.prompt(t('violations.prompts.resolveNote'), '')
    if (action === null) return
    const resolvedAt = window.prompt(t('violations.prompts.resolvedAt'), '')
    if (resolvedAt === null) return

    setActionLoadingId(record.id)
    try {
      const payload = {}
      if (action.trim()) payload.action = action.trim()
      if (resolvedAt.trim()) payload.resolved_at = resolvedAt.trim()
      await resolveViolation(record.id, payload)
      await loadViolations(skip)
      showToast('success', t('violations.success.resolved'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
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
          title={t('violations.title')}
          backAction={(
            <Button variant="secondary" onClick={() => navigate(homePath)}>
              {t('violations.home')}
            </Button>
          )}
          actions={canManage && (
            <Button onClick={openCreate}>
              {t('violations.createViolation')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            <input
              type="number"
              min="1"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder={t('violations.filters.driverId')}
              value={filters.driver_id}
              onChange={(e) => setFilters({ ...filters, driver_id: e.target.value })}
            />
            <input
              type="date"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.from_date}
              onChange={(e) => setFilters({ ...filters, from_date: e.target.value })}
            />
            <input
              type="date"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.to_date}
              onChange={(e) => setFilters({ ...filters, to_date: e.target.value })}
            />
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status ? translateStatus(t, status) : t('violations.filters.allStatuses')}</option>
              ))}
            </select>
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.level}
              onChange={(e) => setFilters({ ...filters, level: e.target.value })}
            >
              {LEVEL_OPTIONS.map((level) => (
                <option key={level} value={level}>{level ? translateViolationLevel(t, level) : t('violations.filters.allLevels')}</option>
              ))}
            </select>
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.is_appealed}
              onChange={(e) => setFilters({ ...filters, is_appealed: e.target.value })}
            >
              {APPEALED_OPTIONS.map((value) => (
                <option key={value} value={value}>{value === '' ? t('violations.filters.allAppealed') : value === 'true' ? t('violations.filters.appealed') : t('violations.filters.notAppealed')}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button
                onClick={handleSearch}
                className="flex-1"
              >
                {t('common.search')}
              </Button>
              <Button
                variant="secondary"
                onClick={handleReset}
                className="flex-1"
              >
                {t('common.reset')}
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorState title={t('violations.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.driverId')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.code')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.date')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.content')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.level')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('violations.columns.penaltyAmount')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.action')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.status')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.appealed')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.resolvedAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('violations.columns.createdBy')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('violations.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('violations.loading')}</td>
                </tr>
              )}

              {!loading && violations.map((record) => {
                const canAppeal = record.status !== 'resolved' && record.status !== 'dismissed' && record.is_appealed !== true
                const canResolve = record.status !== 'resolved'
                const hasRowActions = canManage || (canResolvePermission && canResolve)
                const isBusy = actionLoadingId === record.id
                return (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                    <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                    <td className="p-3 text-sm text-gray-600">{record.violation_code || '-'}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.violation_date, language)}</td>
                    <td className="p-3 text-sm text-gray-600 max-w-xs truncate">{record.content}</td>
                    <td className="p-3 text-sm">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${LEVEL_BADGE[record.level] || 'bg-gray-100 text-gray-700'}`}>
                        {translateViolationLevel(t, record.level)}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-right">{formatCurrency(record.penalty_amount, language)}</td>
                    <td className="p-3 text-sm text-gray-600 max-w-xs truncate">{record.action || '-'}</td>
                    <td className="p-3 text-sm">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[record.status] || 'bg-gray-100 text-gray-700'}`}>
                        {translateStatus(t, record.status)}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-gray-600">{record.is_appealed ? t('common.yes') : t('common.no')}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.resolved_at, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{record.created_by ?? '-'}</td>
                  <td className="p-3 text-right">
                    {hasRowActions ? (
                      <div className="flex flex-wrap justify-end gap-2">
                        {canManage && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(record)}
                              className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                            >
                              {t('common.edit')}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(record)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                              {t('common.delete')}
                            </Button>
                          </>
                        )}
                        {canManage && canAppeal && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleAppeal(record)}
                            className="text-purple-700 hover:bg-purple-50 hover:text-purple-800"
                          >
                            {t('violations.appeal')}
                          </Button>
                        )}
                        {canResolvePermission && canResolve && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleResolve(record)}
                            className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                          >
                            {t('violations.resolve')}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  </tr>
                )
              })}

              {!loading && violations.length === 0 && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('violations.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('violations.showing', { count: totalLabel })}</span>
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
            disabled={violations.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={editing ? t('violations.editViolation') : t('violations.createViolation')}
        onClose={closeModal}
        closeLabel={t('common.close')}
        maxWidth="max-w-3xl"
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('violations.form.driverId')} required error={formErrors.driver_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('violations.form.code')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.violation_code}
                  onChange={(e) => setForm({ ...form, violation_code: e.target.value })}
                />
              </FormField>

              <FormField label={t('violations.form.date')} required error={formErrors.violation_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.violation_date}
                  onChange={(e) => setForm({ ...form, violation_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('violations.form.penaltyAmount')} error={formErrors.penalty_amount}>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.penalty_amount}
                  onChange={(e) => setForm({ ...form, penalty_amount: e.target.value })}
                />
              </FormField>

              <FormField label={t('violations.form.level')} required error={formErrors.level}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  {VIOLATION_LEVELS.map((level) => (
                    <option key={level} value={level}>{translateViolationLevel(t, level)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('violations.form.status')} required error={formErrors.status}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {VIOLATION_STATUSES.map((status) => (
                    <option key={status} value={status}>{translateStatus(t, status)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('violations.form.content')} required error={formErrors.content} className="md:col-span-2">
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  rows="3"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                />
              </FormField>

              <FormField label={t('violations.form.action')} className="md:col-span-2">
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  rows="2"
                  value={form.action}
                  onChange={(e) => setForm({ ...form, action: e.target.value })}
                />
              </FormField>

              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.is_appealed}
                    onChange={(e) => setForm({ ...form, is_appealed: e.target.checked })}
                  />
                  {t('violations.form.appealed')}
                </label>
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
