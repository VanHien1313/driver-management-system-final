import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  approveLeaveRequest,
  createLeaveRequest,
  deleteLeaveRequest,
  getLeaveRequests,
  rejectLeaveRequest,
  updateLeaveRequest
} from '../api/leaveApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateLeaveType, translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' }
]

const CRUD_STATUSES = ['pending', 'cancelled']

const LEAVE_TYPE_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'annual', label: 'Annual' },
  { value: 'sick', label: 'Sick' },
  { value: 'personal', label: 'Personal' },
  { value: 'maternity', label: 'Maternity' },
  { value: 'unpaid', label: 'Unpaid' }
]

const LEAVE_TYPES = ['annual', 'sick', 'personal', 'maternity', 'unpaid']

const STATUS_BADGE = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-200 text-gray-700'
}

const EMPTY_FORM = {
  driver_id: '',
  leave_type: 'annual',
  start_date: '',
  end_date: '',
  reason: '',
  status: 'pending'
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') return '-'
  return value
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
    leave_type: record.leave_type ?? 'annual',
    start_date: record.start_date ?? '',
    end_date: record.end_date ?? '',
    reason: record.reason ?? '',
    status: record.status ?? 'pending'
  }
}

export default function LeaveRequestsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canManage = hasPermission(user, 'leave.manage')
  const canApprove = hasPermission(user, 'leave.approve')
  const homePath = getDefaultAuthorizedPath(user)
  const [leaveRequests, setLeaveRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({
    driver_id: '',
    status: '',
    leave_type: '',
    from_date: '',
    to_date: ''
  })
  const [appliedFilters, setAppliedFilters] = useState({
    driver_id: '',
    status: '',
    leave_type: '',
    from_date: '',
    to_date: ''
  })
  const [skip, setSkip] = useState(0)
  const [limit] = useState(50)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [actionLoadingId, setActionLoadingId] = useState(null)

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadLeaveRequests(nextSkip = skip) {
    setLoading(true)
    setError(null)

    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.driver_id) params.driver_id = Number(appliedFilters.driver_id)
    if (appliedFilters.status) params.status = appliedFilters.status
    if (appliedFilters.leave_type) params.leave_type = appliedFilters.leave_type
    if (appliedFilters.from_date) params.from_date = appliedFilters.from_date
    if (appliedFilters.to_date) params.to_date = appliedFilters.to_date

    try {
      const res = await getLeaveRequests(params)
      setLeaveRequests(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLeaveRequests(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + leaveRequests.length).toString(), [skip, leaveRequests.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = {
      driver_id: '',
      status: '',
      leave_type: '',
      from_date: '',
      to_date: ''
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
    if (record.status !== 'pending') return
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

    if (!Number.isInteger(driverId) || driverId <= 0) {
      errors.driver_id = t('leave.errors.invalidDriver')
    }
    if (!LEAVE_TYPES.includes(form.leave_type)) {
      errors.leave_type = t('leave.errors.invalidLeaveType')
    }
    if (!form.start_date) {
      errors.start_date = t('leave.errors.startDateRequired')
    }
    if (!form.end_date) {
      errors.end_date = t('leave.errors.endDateRequired')
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      errors.end_date = t('leave.errors.invalidDateRange')
    }
    if (!CRUD_STATUSES.includes(form.status)) {
      errors.status = t('leave.errors.invalidStatus')
    }

    return errors
  }

  function buildPayload() {
    return {
      driver_id: Number(form.driver_id),
      leave_type: form.leave_type,
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason.trim() || null,
      status: form.status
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
        await updateLeaveRequest(editing.id, payload)
      } else {
        await createLeaveRequest(payload)
      }
      setModalOpen(false)
      await loadLeaveRequests(0)
      setSkip(0)
      showToast('success', t(editing ? 'leave.success.updated' : 'leave.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(record) {
    if (record.status !== 'pending') return
    const ok = window.confirm(t('leave.confirmDelete', { id: record.id }))
    if (!ok) return

    setDeletingId(record.id)
    try {
      await deleteLeaveRequest(record.id)
      await loadLeaveRequests(skip)
      showToast('success', t('leave.success.deleted'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setDeletingId(null)
    }
  }

  async function handleApprove(record) {
    if (record.status !== 'pending') return
    const ok = window.confirm(t('leave.confirmApprove', { id: record.id }))
    if (!ok) return

    const note = window.prompt(t('leave.prompts.approveNote'))
    if (note === null) return

    const payload = note.trim() ? { note: note.trim() } : {}
    setActionLoadingId(record.id)
    try {
      await approveLeaveRequest(record.id, payload)
      await loadLeaveRequests(skip)
      showToast('success', t('leave.success.approved'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleReject(record) {
    if (record.status !== 'pending') return

    const reason = window.prompt(t('leave.prompts.rejectReason'))
    if (reason === null) return

    const trimmedReason = reason.trim()
    if (!trimmedReason) {
      showToast('error', t('leave.errors.rejectReasonRequired'))
      return
    }
    if (trimmedReason.length > 500) {
      showToast('error', t('leave.errors.rejectReasonTooLong'))
      return
    }

    setActionLoadingId(record.id)
    try {
      await rejectLeaveRequest(record.id, { reason: trimmedReason })
      await loadLeaveRequests(skip)
      showToast('success', t('leave.success.rejected'))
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
          title={t('leave.title')}
          backAction={(
            <Button variant="secondary" onClick={() => navigate(homePath)}>
              {t('leave.home')}
            </Button>
          )}
          actions={canManage && (
            <Button onClick={openCreate}>
              {t('leave.createRequest')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            <input
              type="number"
              min="1"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder={t('leave.filters.driver')}
              value={filters.driver_id}
              onChange={(e) => setFilters({ ...filters, driver_id: e.target.value })}
            />
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value ? translateStatus(t, option.value) : t('leave.filters.allStatuses')}</option>
              ))}
            </select>
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.leave_type}
              onChange={(e) => setFilters({ ...filters, leave_type: e.target.value })}
            >
              {LEAVE_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value ? translateLeaveType(t, option.value) : t('leave.filters.allTypes')}</option>
              ))}
            </select>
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
            <Button
              onClick={handleSearch}
            >
              {t('common.search')}
            </Button>
            <Button
              variant="secondary"
              onClick={handleReset}
            >
              {t('common.reset')}
            </Button>
          </div>
        </Card>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorState title={t('leave.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.driver')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.leaveType')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.startDate')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.endDate')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('leave.columns.leaveDays')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.reason')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.status')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.approvedBy')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.approvedAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.rejectedReason')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.createdAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('leave.columns.updatedAt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('leave.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="14" className="p-6 text-center text-gray-500">{t('leave.loading')}</td>
                </tr>
              )}

              {!loading && leaveRequests.map((record) => {
                const canAct = record.status === 'pending'
                const hasRowActions = canAct && (canManage || canApprove)
                const actionBusy = actionLoadingId === record.id || deletingId === record.id
                return (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                    <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                    <td className="p-3 text-sm text-gray-700">{translateLeaveType(t, record.leave_type)}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.start_date, language)}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.end_date, language)}</td>
                    <td className="p-3 text-sm text-right">{formatValue(record.leave_days)}</td>
                    <td className="p-3 text-sm text-gray-600 max-w-xs truncate">{formatValue(record.reason)}</td>
                    <td className="p-3 text-sm">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[record.status] || 'bg-gray-100 text-gray-700'}`}>
                        {translateStatus(t, record.status)}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-gray-600">{formatValue(record.approved_by)}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.approved_at, language)}</td>
                    <td className="p-3 text-sm text-gray-600 max-w-xs truncate">{formatValue(record.rejected_reason)}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.created_at, language)}</td>
                    <td className="p-3 text-sm text-gray-600">{formatDate(record.updated_at, language)}</td>
                    <td className="p-3 text-right">
                      {hasRowActions ? (
                        <div className="flex justify-end gap-2">
                          {canManage && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={actionBusy}
                                onClick={() => openEdit(record)}
                                className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                              >
                                {t('common.edit')}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={actionBusy}
                                onClick={() => handleDelete(record)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              >
                                {t('common.delete')}
                              </Button>
                            </>
                          )}
                          {canApprove && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={actionBusy}
                                onClick={() => handleApprove(record)}
                                className="text-green-600 hover:bg-green-50 hover:text-green-700"
                              >
                                {t('leave.approve')}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={actionBusy}
                                onClick={() => handleReject(record)}
                                className="text-orange-600 hover:bg-orange-50 hover:text-orange-700"
                              >
                                {t('leave.reject')}
                              </Button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                )
              })}

              {!loading && leaveRequests.length === 0 && (
                <tr>
                  <td colSpan="14" className="p-6 text-center text-gray-500">{t('leave.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('leave.showing', { count: totalLabel })}</span>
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
            disabled={leaveRequests.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={t(editing ? 'leave.editRequest' : 'leave.createRequest')}
        onClose={closeModal}
        closeLabel={t('common.close')}
        maxWidth="max-w-2xl"
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('leave.form.driver')} required error={formErrors.driver_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('leave.form.leaveType')} required error={formErrors.leave_type}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.leave_type}
                  onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                >
                  {LEAVE_TYPES.map((type) => (
                    <option key={type} value={type}>{translateLeaveType(t, type)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('leave.form.startDate')} required error={formErrors.start_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('leave.form.endDate')} required error={formErrors.end_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('leave.form.status')} error={formErrors.status}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {CRUD_STATUSES.map((status) => (
                    <option key={status} value={status}>{translateStatus(t, status)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('leave.form.reason')} className="md:col-span-2">
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  rows="3"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
