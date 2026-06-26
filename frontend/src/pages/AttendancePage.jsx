import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createAttendance,
  deleteAttendance,
  getAttendanceRecords,
  updateAttendance
} from '../api/attendanceApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate, formatNumber, formatTime } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'leave', label: 'Leave' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'half_day', label: 'Half Day' }
]

const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'holiday', 'half_day']
const CHECK_IN_SOURCES = ['manual', 'gps', 'app', 'card']

const STATUS_BADGE = {
  present: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-700',
  leave: 'bg-yellow-100 text-yellow-700',
  holiday: 'bg-blue-100 text-blue-700',
  half_day: 'bg-purple-100 text-purple-700'
}

const EMPTY_FORM = {
  driver_id: '',
  work_date: '',
  status: 'present',
  check_in: '',
  check_out: '',
  total_hours: '0',
  overtime_hours: '0',
  trip_count: '0',
  check_in_source: 'manual',
  note: '',
  approved_by: ''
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

function toTimeInput(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.slice(0, 5)
  return ''
}

function toForm(record) {
  return {
    driver_id: record.driver_id?.toString() ?? '',
    work_date: record.work_date ?? '',
    status: record.status ?? 'present',
    check_in: toTimeInput(record.check_in),
    check_out: toTimeInput(record.check_out),
    total_hours: record.total_hours?.toString() ?? '0',
    overtime_hours: record.overtime_hours?.toString() ?? '0',
    trip_count: record.trip_count?.toString() ?? '0',
    check_in_source: record.check_in_source ?? 'manual',
    note: record.note ?? '',
    approved_by: record.approved_by?.toString() ?? ''
  }
}

export default function AttendancePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canManage = hasPermission(user, 'attendance.manage')
  const homePath = getDefaultAuthorizedPath(user)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({ driver_id: '', from_date: '', to_date: '', status: '' })
  const [appliedFilters, setAppliedFilters] = useState({ driver_id: '', from_date: '', to_date: '', status: '' })
  const [skip, setSkip] = useState(0)
  const [limit] = useState(20)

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

  async function loadRecords(nextSkip = skip) {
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

    try {
      const res = await getAttendanceRecords(params)
      setRecords(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecords(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + records.length).toString(), [skip, records.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = { driver_id: '', from_date: '', to_date: '', status: '' }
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
    const totalHours = Number(form.total_hours)
    const overtimeHours = Number(form.overtime_hours)
    const tripCount = Number(form.trip_count)
    const approvedBy = form.approved_by === '' ? null : Number(form.approved_by)

    if (!Number.isInteger(driverId) || driverId <= 0) {
      errors.driver_id = t('attendance.errors.driverRequired')
    }
    if (!form.work_date) errors.work_date = t('attendance.errors.workDateRequired')
    if (!ATTENDANCE_STATUSES.includes(form.status)) errors.status = t('attendance.errors.invalidStatus')
    if (!Number.isFinite(totalHours) || totalHours < 0) errors.total_hours = t('attendance.errors.nonNegativeHours')
    if (!Number.isFinite(overtimeHours) || overtimeHours < 0) errors.overtime_hours = t('attendance.errors.nonNegativeOvertime')
    if (!Number.isInteger(tripCount) || tripCount < 0) errors.trip_count = t('attendance.errors.nonNegativeTrips')
    if (approvedBy !== null && (!Number.isInteger(approvedBy) || approvedBy <= 0)) {
      errors.approved_by = t('attendance.errors.invalidApprover')
    }

    return errors
  }

  function buildPayload() {
    const payload = {
      driver_id: Number(form.driver_id),
      work_date: form.work_date,
      status: form.status,
      total_hours: Number(form.total_hours),
      overtime_hours: Number(form.overtime_hours),
      trip_count: Number(form.trip_count),
      check_in_source: form.check_in_source || 'manual'
    }

    if (form.check_in) payload.check_in = form.check_in
    if (form.check_out) payload.check_out = form.check_out
    if (form.note) payload.note = form.note
    if (form.approved_by !== '') payload.approved_by = Number(form.approved_by)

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
        await updateAttendance(editing.id, payload)
      } else {
        await createAttendance(payload)
      }
      setModalOpen(false)
      await loadRecords(0)
      setSkip(0)
      showToast('success', t(editing ? 'attendance.success.updated' : 'attendance.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(record) {
    const ok = window.confirm(t('attendance.confirmDelete', { id: record.id }))
    if (!ok) return

    setDeletingId(record.id)
    try {
      await deleteAttendance(record.id)
      await loadRecords(skip)
      showToast('success', t('attendance.success.deleted'))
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
          title={t('attendance.title')}
          backAction={(
            <Button variant="secondary" onClick={() => navigate(homePath)}>
              {t('attendance.home')}
            </Button>
          )}
          actions={canManage && (
            <Button onClick={openCreate}>
              {t('attendance.createRecord')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <input
              type="number"
              min="1"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder={t('attendance.filters.driver')}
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
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.value ? translateStatus(t, option.value) : t('attendance.filters.allStatuses')}</option>
              ))}
            </select>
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
          <ErrorState title={t('attendance.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.driver')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.date')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.status')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.checkIn')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.checkOut')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('attendance.columns.totalHours')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('attendance.columns.overtimeHours')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('attendance.columns.tripCount')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.source')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.note')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('attendance.columns.approvedBy')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('attendance.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('attendance.loading')}</td>
                </tr>
              )}

              {!loading && records.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                  <td className="p-3 text-sm text-gray-700">{formatDate(record.work_date, language)}</td>
                  <td className="p-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[record.status] || 'bg-gray-100 text-gray-700'}`}>
                      {translateStatus(t, record.status)}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">{formatTime(record.check_in, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{formatTime(record.check_out, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.total_hours ?? 0, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.overtime_hours ?? 0, language)}</td>
                  <td className="p-3 text-sm text-right">{formatNumber(record.trip_count ?? 0, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{record.check_in_source || '-'}</td>
                  <td className="p-3 text-sm text-gray-600 max-w-xs truncate">{record.note || '-'}</td>
                  <td className="p-3 text-sm text-gray-600">{record.approved_by ?? '-'}</td>
                  <td className="p-3 text-right">
                    {canManage ? (
                      <div className="flex justify-end gap-2">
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

              {!loading && records.length === 0 && (
                <tr>
                  <td colSpan="13" className="p-6 text-center text-gray-500">{t('attendance.noData')}</td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('attendance.showing', { count: totalLabel })}</span>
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
            disabled={records.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={t(editing ? 'attendance.editRecord' : 'attendance.createRecord')}
        onClose={closeModal}
        closeLabel={t('common.close')}
        maxWidth="max-w-3xl"
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('attendance.form.driver')} required error={formErrors.driver_id}>
                <input
                  type="number"
                  min="1"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.workDate')} required error={formErrors.work_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.work_date}
                  onChange={(e) => setForm({ ...form, work_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.status')} required error={formErrors.status}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {ATTENDANCE_STATUSES.map((status) => (
                    <option key={status} value={status}>{translateStatus(t, status)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('attendance.form.checkInSource')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.check_in_source}
                  onChange={(e) => setForm({ ...form, check_in_source: e.target.value })}
                >
                  {CHECK_IN_SOURCES.map((source) => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('attendance.form.checkIn')}>
                <input
                  type="time"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.check_in}
                  onChange={(e) => setForm({ ...form, check_in: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.checkOut')}>
                <input
                  type="time"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.check_out}
                  onChange={(e) => setForm({ ...form, check_out: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.totalHours')} error={formErrors.total_hours}>
                <input
                  type="number"
                  min="0"
                  step="0.25"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.total_hours}
                  onChange={(e) => setForm({ ...form, total_hours: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.overtimeHours')} error={formErrors.overtime_hours}>
                <input
                  type="number"
                  min="0"
                  step="0.25"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.overtime_hours}
                  onChange={(e) => setForm({ ...form, overtime_hours: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.tripCount')} error={formErrors.trip_count}>
                <input
                  type="number"
                  min="0"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.trip_count}
                  onChange={(e) => setForm({ ...form, trip_count: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.approvedBy')} error={formErrors.approved_by}>
                <input
                  type="number"
                  min="1"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.approved_by}
                  onChange={(e) => setForm({ ...form, approved_by: e.target.value })}
                />
              </FormField>

              <FormField label={t('attendance.form.note')} className="md:col-span-2">
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  rows="3"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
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
