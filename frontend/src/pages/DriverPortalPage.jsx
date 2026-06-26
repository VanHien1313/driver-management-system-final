import { useEffect, useMemo, useState } from 'react'
import {
  appealMyViolation,
  cancelMyLeaveRequest,
  cancelMyProfileUpdateRequest,
  createMyProfileUpdateRequest,
  createMyLeaveRequest,
  downloadMyPayslip,
  getMyAttendance,
  getMyLeaveRequests,
  getMyPayrollDetail,
  getMyPayrolls,
  getMyProfile,
  getMyProfileUpdateRequests,
  getMyProfileUpdateRequestDetail,
  getMySchedule,
  getMyScheduleDetail,
  getMyTrainingResults,
  getMyViolations,
  updateMyLeaveRequest
} from '../api/meApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, LoadingState, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useI18n } from '../i18n'
import { translateAssignmentType, translateLeaveType, translateResult, translateStatus, translateViolationLevel } from '../utils/displayLabels'
import { getErrorCode, getErrorMessage, getErrorMessageFromData } from '../utils/errorMessages'
import {
  formatCurrency as formatLocalizedCurrency,
  formatDate as formatLocalizedDate,
  formatDateTime as formatLocalizedDateTime,
  formatNumber as formatLocalizedNumber,
  formatTime as formatLocalizedTime
} from '../utils/formatters'

const LIMIT = 20

const TAB_OPTIONS = [
  { value: 'attendance', labelKey: 'driverPortal.tabs.attendance' },
  { value: 'payroll', labelKey: 'driverPortal.tabs.payroll' },
  { value: 'leave', labelKey: 'driverPortal.tabs.leaveRequests' },
  { value: 'training', labelKey: 'driverPortal.tabs.trainingResults' },
  { value: 'violations', labelKey: 'driverPortal.tabs.violations' },
  { value: 'schedule', labelKey: 'driverPortal.tabs.schedule' },
  { value: 'profileUpdates', labelKey: 'driverPortal.tabs.profileUpdates' }
]

const API_BY_TAB = {
  attendance: getMyAttendance,
  payroll: getMyPayrolls,
  leave: getMyLeaveRequests,
  training: getMyTrainingResults,
  violations: getMyViolations,
  schedule: getMySchedule,
  profileUpdates: getMyProfileUpdateRequests
}

const DEFAULT_FILTERS = {
  attendance: { from_date: '', to_date: '', status: '' },
  payroll: { year: '', month: '' },
  leave: { status: '', leave_type: '' },
  training: { result: '', course_id: '' },
  violations: { status: '', level: '' },
  schedule: { date_from: '', date_to: '', status: '' },
  profileUpdates: { status: '' }
}

const STATUS_CLASSES = {
  present: 'bg-green-100 text-green-700',
  paid: 'bg-green-100 text-green-700',
  approved: 'bg-green-100 text-green-700',
  resolved: 'bg-green-100 text-green-700',
  pass: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-700',
  rejected: 'bg-red-100 text-red-700',
  severe: 'bg-red-100 text-red-700',
  fail: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
  scheduled: 'bg-yellow-100 text-yellow-700',
  open: 'bg-yellow-100 text-yellow-700',
  medium: 'bg-yellow-100 text-yellow-700',
  appealed: 'bg-yellow-100 text-yellow-700',
  in_progress: 'bg-purple-100 text-purple-700',
  holiday: 'bg-blue-100 text-blue-700',
  leave: 'bg-blue-100 text-blue-700',
  half_day: 'bg-blue-100 text-blue-700',
  light: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-700',
  dismissed: 'bg-gray-100 text-gray-700'
}

const LEAVE_TYPES = ['annual', 'sick', 'personal', 'maternity', 'unpaid']

const EMPTY_LEAVE_FORM = {
  leave_type: 'annual',
  start_date: '',
  end_date: '',
  reason: ''
}

const MAX_APPEAL_REASON_LENGTH = 255

function createTabState(tab) {
  return {
    filters: { ...DEFAULT_FILTERS[tab] },
    appliedFilters: { ...DEFAULT_FILTERS[tab] },
    meta: { skip: 0, limit: LIMIT, total: 0 },
    rows: [],
    loaded: false,
    loading: false,
    error: null
  }
}

function createTabsState() {
  return Object.fromEntries(TAB_OPTIONS.map((tab) => [tab.value, createTabState(tab.value)]))
}

function formatText(value) {
  return value === null || value === undefined || value === '' ? '-' : value
}

function formatShiftTime(value) {
  if (!value) return '-'
  return String(value).slice(0, 5)
}

function renderBadge(value, t, translate = translateStatus) {
  if (!value) return '-'
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_CLASSES[value] || 'bg-gray-100 text-gray-700'}`}>
      {translate(t, value)}
    </span>
  )
}

function SummaryCard({ label, value }) {
  return (
    <Card className="p-5 transition-shadow hover:shadow-md">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900">{value}</p>
    </Card>
  )
}

function DetailRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gray-100 py-2 last:border-b-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{formatText(value)}</span>
    </div>
  )
}

function buildParams(tab, filters, skip) {
  const params = { skip, limit: LIMIT }
  Object.entries(filters).forEach(([key, value]) => {
    if (value === '') return
    params[key] = ['year', 'month', 'course_id'].includes(key) ? Number(value) : value
  })
  return params
}

function validateFilters(tab, filters, t) {
  if (tab === 'attendance' && filters.from_date && filters.to_date && filters.from_date > filters.to_date) {
    return t('driverPortal.errors.invalidDateRange')
  }
  if (tab === 'schedule' && filters.date_from && filters.date_to && filters.date_from > filters.date_to) {
    return t('driverPortal.errors.invalidScheduleDateRange')
  }
  if (tab === 'payroll' && filters.year) {
    const year = Number(filters.year)
    if (!Number.isInteger(year) || year < 2020) return t('driverPortal.errors.invalidYear')
  }
  if (tab === 'payroll' && filters.month) {
    const month = Number(filters.month)
    if (!Number.isInteger(month) || month < 1 || month > 12) return t('driverPortal.errors.invalidMonth')
  }
  if (tab === 'training' && filters.course_id) {
    const courseId = Number(filters.course_id)
    if (!Number.isInteger(courseId) || courseId <= 0) return t('driverPortal.errors.invalidCourseId')
  }
  return null
}

function buildLeavePayload(form) {
  return {
    leave_type: form.leave_type,
    start_date: form.start_date,
    end_date: form.end_date,
    reason: form.reason.trim() || undefined
  }
}

function getSafePayslipFilename(disposition, payroll) {
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)
  const rawFilename = match ? decodeURIComponent(match[1]) : ''
  const sanitized = rawFilename.replace(/[^a-zA-Z0-9._-]/g, '')
  if (sanitized && sanitized.toLowerCase().endsWith('.pdf')) {
    return sanitized
  }

  const year = payroll?.period_year || payroll?.period?.year || new Date().getFullYear()
  const month = String(payroll?.period_month || payroll?.period?.month || 1).padStart(2, '0')
  return `payslip-${year}-${month}.pdf`
}

function tabColumns(tab, t, language) {
  const number = (value) => formatLocalizedNumber(value ?? 0, language)
  const currency = (value) => formatLocalizedCurrency(value ?? 0, language)
  const date = (value) => formatLocalizedDate(value, language)
  const time = (value) => formatLocalizedTime(value, language)
  const badge = (value) => renderBadge(value, t)
  if (tab === 'attendance') {
    return [
      { key: 'work_date', label: t('driverPortal.columns.workDate'), render: date },
      { key: 'status', label: t('driverPortal.columns.status'), render: badge },
      { key: 'check_in', label: t('driverPortal.columns.checkIn'), render: time },
      { key: 'check_out', label: t('driverPortal.columns.checkOut'), render: time },
      { key: 'total_hours', label: t('driverPortal.columns.totalHours'), render: number },
      { key: 'overtime_hours', label: t('driverPortal.columns.overtimeHours'), render: number },
      { key: 'trip_count', label: t('driverPortal.columns.tripCount'), render: number },
      { key: 'note', label: t('driverPortal.columns.note'), render: formatText }
    ]
  }
  if (tab === 'payroll') {
    return [
      { key: 'period_name', label: t('driverPortal.columns.period'), render: formatText },
      { key: 'status', label: t('driverPortal.columns.status'), render: badge },
      { key: 'gross_salary', label: t('driverPortal.columns.grossSalary'), render: currency },
      { key: 'net_salary', label: t('driverPortal.columns.netSalary'), render: currency },
      { key: 'paid_at', label: t('driverPortal.columns.paidAt'), render: date }
    ]
  }
  if (tab === 'leave') {
    return [
      { key: 'leave_type', label: t('driverPortal.columns.leaveType'), render: (value) => translateLeaveType(t, value) },
      { key: 'start_date', label: t('driverPortal.columns.startDate'), render: date },
      { key: 'end_date', label: t('driverPortal.columns.endDate'), render: date },
      { key: 'leave_days', label: t('driverPortal.columns.leaveDays'), render: number },
      { key: 'reason', label: t('driverPortal.columns.reason'), render: formatText },
      { key: 'status', label: t('driverPortal.columns.status'), render: badge },
      { key: 'rejected_reason', label: t('driverPortal.columns.rejectedReason'), render: formatText },
      { key: 'created_at', label: t('driverPortal.columns.createdAt'), render: date }
    ]
  }
  if (tab === 'training') {
    return [
      { key: 'course_code', label: t('driverPortal.columns.courseCode'), render: formatText },
      { key: 'course_name', label: t('driverPortal.columns.courseName'), render: formatText },
      { key: 'score', label: t('driverPortal.columns.score'), render: formatText },
      { key: 'result', label: t('driverPortal.columns.result'), render: (value) => renderBadge(value, t, translateResult) },
      { key: 'completed_at', label: t('driverPortal.columns.completedAt'), render: date }
    ]
  }
  if (tab === 'profileUpdates') {
    return [
      { key: 'created_at', label: t('driverPortal.profileUpdates.requestedAt'), render: (value) => formatLocalizedDateTime(value, language) },
      { key: 'status', label: t('driverPortal.columns.status'), render: badge },
      { key: 'request_note', label: t('driverPortal.profileUpdates.requestedFields'), render: (value) => value?.requested_changes ? Object.keys(value.requested_changes).join(', ') : '-' }
    ]
  }
  if (tab === 'profileUpdates') {
    return (
      <select value={filters.status} disabled={disabled} onChange={(event) => onChange('status', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
        <option value="">{t('driverPortal.filters.allStatuses')}</option>
        {['pending', 'approved', 'rejected', 'cancelled'].map((value) => <option key={value} value={value}>{translateStatus(t, value)}</option>)}
      </select>
    )
  }
  if (tab === 'schedule') {
    return [
      { key: 'shift', label: t('driverPortal.schedule.columns.shift'), render: (value) => value ? `${value.shift_code || '-'} - ${value.shift_name || '-'}` : '-' },
      { key: 'start_datetime', label: t('driverPortal.schedule.columns.start'), render: (value) => formatLocalizedDateTime(value, language) },
      { key: 'end_datetime', label: t('driverPortal.schedule.columns.end'), render: (value) => formatLocalizedDateTime(value, language) },
      { key: 'assignment_type', label: t('driverPortal.schedule.columns.assignmentType'), render: (value) => translateAssignmentType(t, value) },
      { key: 'status', label: t('driverPortal.schedule.columns.status'), render: badge },
      { key: 'location', label: t('driverPortal.schedule.columns.location'), render: formatText },
      { key: 'task_description', label: t('driverPortal.schedule.columns.task'), render: formatText }
    ]
  }
  return [
    { key: 'violation_date', label: t('driverPortal.columns.date'), render: date },
    { key: 'content', label: t('driverPortal.columns.description'), render: formatText },
    { key: 'level', label: t('driverPortal.columns.level'), render: (value) => renderBadge(value, t, translateViolationLevel) },
    { key: 'penalty_amount', label: t('driverPortal.columns.penaltyAmount'), render: currency },
    { key: 'status', label: t('driverPortal.columns.status'), render: badge }
  ]
}

function Filters({ tab, filters, disabled, onChange, t }) {
  if (tab === 'attendance') {
    return (
      <>
        <input type="date" value={filters.from_date} disabled={disabled} onChange={(event) => onChange('from_date', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        <input type="date" value={filters.to_date} disabled={disabled} onChange={(event) => onChange('to_date', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        <select value={filters.status} disabled={disabled} onChange={(event) => onChange('status', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">{t('driverPortal.filters.allStatuses')}</option>
          {['present', 'absent', 'leave', 'holiday', 'half_day'].map((value) => <option key={value} value={value}>{translateStatus(t, value)}</option>)}
        </select>
      </>
    )
  }
  if (tab === 'payroll') {
    return (
      <>
        <input type="number" min="2020" placeholder={t('driverPortal.filters.year')} value={filters.year} disabled={disabled} onChange={(event) => onChange('year', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        <select value={filters.month} disabled={disabled} onChange={(event) => onChange('month', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">{t('driverPortal.filters.allMonths')}</option>
          {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => <option key={month} value={month}>{month}</option>)}
        </select>
      </>
    )
  }
  if (tab === 'leave') {
    return (
      <>
        <select value={filters.status} disabled={disabled} onChange={(event) => onChange('status', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">{t('driverPortal.filters.allStatuses')}</option>
          {['pending', 'approved', 'rejected', 'cancelled'].map((value) => <option key={value} value={value}>{translateStatus(t, value)}</option>)}
        </select>
        <select value={filters.leave_type} disabled={disabled} onChange={(event) => onChange('leave_type', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">{t('driverPortal.filters.allLeaveTypes')}</option>
          {LEAVE_TYPES.map((value) => <option key={value} value={value}>{translateLeaveType(t, value)}</option>)}
        </select>
      </>
    )
  }
  if (tab === 'training') {
    return (
      <>
        <select value={filters.result} disabled={disabled} onChange={(event) => onChange('result', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">{t('driverPortal.filters.allResults')}</option>
          {['pending', 'pass', 'fail'].map((value) => <option key={value} value={value}>{translateResult(t, value)}</option>)}
        </select>
        <input type="number" min="1" placeholder={t('driverPortal.filters.courseId')} value={filters.course_id} disabled={disabled} onChange={(event) => onChange('course_id', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
      </>
    )
  }
  if (tab === 'schedule') {
    return (
      <>
        <FormField label={t('driverPortal.schedule.filters.dateFrom')}>
          <input type="date" value={filters.date_from} disabled={disabled} onChange={(event) => onChange('date_from', event.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </FormField>
        <FormField label={t('driverPortal.schedule.filters.dateTo')}>
          <input type="date" value={filters.date_to} disabled={disabled} onChange={(event) => onChange('date_to', event.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
        </FormField>
        <FormField label={t('driverPortal.schedule.filters.status')}>
          <select value={filters.status} disabled={disabled} onChange={(event) => onChange('status', event.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">{t('driverPortal.schedule.filters.allStatuses')}</option>
            {['scheduled', 'in_progress', 'completed', 'cancelled'].map((value) => <option key={value} value={value}>{translateStatus(t, value)}</option>)}
          </select>
        </FormField>
      </>
    )
  }
  return (
    <>
      <select value={filters.status} disabled={disabled} onChange={(event) => onChange('status', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
        <option value="">{t('driverPortal.filters.allStatuses')}</option>
        {['open', 'resolved', 'appealed', 'dismissed'].map((value) => <option key={value} value={value}>{translateStatus(t, value)}</option>)}
      </select>
      <select value={filters.level} disabled={disabled} onChange={(event) => onChange('level', event.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white">
        <option value="">{t('driverPortal.filters.allLevels')}</option>
        {['light', 'medium', 'severe'].map((value) => <option key={value} value={value}>{translateViolationLevel(t, value)}</option>)}
      </select>
    </>
  )
}

export default function DriverPortalPage() {
  const { language, t } = useI18n()
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState(null)
  const [activeTab, setActiveTab] = useState('attendance')
  const [tabs, setTabs] = useState(createTabsState)
  const [toast, setToast] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingLeave, setEditingLeave] = useState(null)
  const [leaveForm, setLeaveForm] = useState(EMPTY_LEAVE_FORM)
  const [leaveErrors, setLeaveErrors] = useState({})
  const [submittingLeave, setSubmittingLeave] = useState(false)
  const [updatingLeave, setUpdatingLeave] = useState(false)
  const [cancellingLeaveId, setCancellingLeaveId] = useState(null)
  const [selectedPayrollDetail, setSelectedPayrollDetail] = useState(null)
  const [payrollDetailLoadingId, setPayrollDetailLoadingId] = useState(null)
  const [payrollDetailError, setPayrollDetailError] = useState(null)
  const [payslipDownloadingId, setPayslipDownloadingId] = useState(null)
  const [appealingViolation, setAppealingViolation] = useState(null)
  const [appealReason, setAppealReason] = useState('')
  const [appealSubmitting, setAppealSubmitting] = useState(false)
  const [appealError, setAppealError] = useState('')
  const [selectedSchedule, setSelectedSchedule] = useState(null)
  const [scheduleDetailLoadingId, setScheduleDetailLoadingId] = useState(null)
  const [scheduleDetailError, setScheduleDetailError] = useState(null)
  const [profileUpdateForm, setProfileUpdateForm] = useState({ phone: '', email: '', address: '', emergency_contact: '', emergency_phone: '' })
  const [submittingProfileUpdate, setSubmittingProfileUpdate] = useState(false)
  const [cancellingProfileUpdateId, setCancellingProfileUpdateId] = useState(null)
  const [selectedProfileUpdate, setSelectedProfileUpdate] = useState(null)
  const [profileUpdateDetailLoadingId, setProfileUpdateDetailLoadingId] = useState(null)
  const [profileUpdateDetailError, setProfileUpdateDetailError] = useState(null)

  useEffect(() => {
    if (profile?.driver) {
      setProfileUpdateForm({
        phone: profile.driver.phone || '',
        email: profile.driver.email || '',
        address: profile.driver.address || '',
        emergency_contact: profile.driver.emergency_contact || '',
        emergency_phone: profile.driver.emergency_phone || ''
      })
    }
  }, [profile])

  const active = tabs[activeTab]
  const columns = tabColumns(activeTab, t, language)
  const hasRowActions = activeTab === 'leave' || activeTab === 'payroll' || activeTab === 'violations' || activeTab === 'schedule' || activeTab === 'profileUpdates'
  const leaveSubmitting = submittingLeave || updatingLeave

  useEffect(() => {
    loadProfile()
  }, [])

  useEffect(() => {
    if (profile && !tabs[activeTab].loaded && !tabs[activeTab].loading) {
      loadTab(activeTab, 0, tabs[activeTab].appliedFilters)
    }
  }, [activeTab, profile])

  useEffect(() => {
    if (!toast || toast.type !== 'success') return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadProfile() {
    setProfileLoading(true)
    setProfileError(null)
    try {
      const response = await getMyProfile()
      setProfile(response.data || null)
      return true
    } catch (err) {
      const code = getErrorCode(err)
      if (code === 'DRIVER_PROFILE_NOT_FOUND') {
        setProfileError(t('driverPortal.errors.profileNotLinked'))
      } else if (code === 'DRIVER_PROFILE_LINK_CONFLICT') {
        setProfileError(t('driverPortal.errors.profileConflict'))
      } else {
        setProfileError(getErrorMessage(err, t))
      }
      return false
    } finally {
      setProfileLoading(false)
    }
  }

  async function loadTab(tab, nextSkip = 0, nextFilters = tabs[tab].appliedFilters) {
    const validationError = validateFilters(tab, nextFilters, t)
    if (validationError) {
      showToast('error', validationError)
      return
    }

    setTabs((previous) => ({
      ...previous,
      [tab]: { ...previous[tab], loading: true, error: null }
    }))
    try {
      const response = await API_BY_TAB[tab](buildParams(tab, nextFilters, nextSkip))
      const data = response.data || {}
      setTabs((previous) => ({
        ...previous,
        [tab]: {
          ...previous[tab],
          appliedFilters: { ...nextFilters },
          meta: {
            skip: nextSkip,
            limit: LIMIT,
            total: 0,
            ...(data.meta || {})
          },
          rows: Array.isArray(data.rows) ? data.rows : [],
          loaded: true,
          loading: false,
          error: null
        }
      }))
    } catch (err) {
      setTabs((previous) => ({
        ...previous,
        [tab]: { ...previous[tab], loaded: true, loading: false, error: getErrorMessage(err, t) }
      }))
    }
  }

  async function handleRefresh() {
    const validProfile = await loadProfile()
    if (validProfile) {
      await loadTab(activeTab, active.meta.skip, active.appliedFilters)
    }
  }

  function updateFilter(key, value) {
    setTabs((previous) => ({
      ...previous,
      [activeTab]: {
        ...previous[activeTab],
        filters: { ...previous[activeTab].filters, [key]: value }
      }
    }))
  }

  function handleSearch() {
    loadTab(activeTab, 0, active.filters)
  }

  function handleReset() {
    const filters = { ...DEFAULT_FILTERS[activeTab] }
    setTabs((previous) => ({
      ...previous,
      [activeTab]: { ...previous[activeTab], filters }
    }))
    loadTab(activeTab, 0, filters)
  }

  function openLeaveModal() {
    setEditingLeave(null)
    setLeaveForm(EMPTY_LEAVE_FORM)
    setLeaveErrors({})
    setModalOpen(true)
  }

  function openEditLeaveModal(row) {
    setEditingLeave(row)
    setLeaveForm({
      leave_type: row.leave_type || 'annual',
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      reason: row.reason || ''
    })
    setLeaveErrors({})
    setModalOpen(true)
  }

  function closeLeaveModal() {
    if (leaveSubmitting) return
    setModalOpen(false)
    setEditingLeave(null)
    setLeaveErrors({})
  }

  function validateLeaveForm() {
    const errors = {}
    if (!LEAVE_TYPES.includes(leaveForm.leave_type)) errors.leave_type = t('driverPortal.errors.leaveTypeRequired')
    if (!leaveForm.start_date) errors.start_date = t('driverPortal.errors.startDateRequired')
    if (!leaveForm.end_date) errors.end_date = t('driverPortal.errors.endDateRequired')
    if (leaveForm.start_date && leaveForm.end_date && leaveForm.end_date < leaveForm.start_date) {
      errors.end_date = t('driverPortal.errors.invalidLeaveDateRange')
    }
    return errors
  }

  async function handleLeaveSubmit(event) {
    event.preventDefault()
    const errors = validateLeaveForm()
    if (Object.keys(errors).length) {
      setLeaveErrors(errors)
      return
    }

    if (editingLeave) {
      setUpdatingLeave(true)
    } else {
      setSubmittingLeave(true)
    }
    setLeaveErrors({})
    try {
      const payload = buildLeavePayload(leaveForm)
      if (editingLeave) {
        await updateMyLeaveRequest(editingLeave.id, payload)
      } else {
        await createMyLeaveRequest(payload)
      }
      setModalOpen(false)
      setEditingLeave(null)
      showToast('success', editingLeave ? t('driverPortal.success.leaveUpdated') : t('driverPortal.success.leaveCreated'))
      const filters = tabs.leave.appliedFilters
      await loadTab('leave', editingLeave ? tabs.leave.meta.skip : 0, filters)
      setActiveTab('leave')
    } catch (err) {
      if (getErrorCode(err) === 'LEAVE_DATE_OVERLAP') {
        showToast('error', t('driverPortal.errors.leaveOverlap'))
      } else {
        showToast('error', getErrorMessage(err, t))
      }
    } finally {
      setSubmittingLeave(false)
      setUpdatingLeave(false)
    }
  }

  async function handleCancelLeave(row) {
    if (row.status !== 'pending') return
    if (!window.confirm(t('driverPortal.leaveActions.confirmCancel'))) return

    setCancellingLeaveId(row.id)
    try {
      await cancelMyLeaveRequest(row.id)
      showToast('success', t('driverPortal.success.leaveCancelled'))
      await loadTab('leave', tabs.leave.meta.skip, tabs.leave.appliedFilters)
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setCancellingLeaveId(null)
    }
  }

  async function parseBlobErrorMessage(err) {
    const data = err?.response?.data
    if (data instanceof Blob) {
      try {
        const text = await data.text()
        const parsed = JSON.parse(text)
        return getErrorMessageFromData(parsed, t)
      } catch {
        return t('driverPortal.errors.payslipDownloadFailed')
      }
    }
    return getErrorMessage(err, t)
  }

  async function handleViewPayrollDetail(row) {
    setSelectedPayrollDetail(null)
    setPayrollDetailError(null)
    setPayrollDetailLoadingId(row.id)
    try {
      const response = await getMyPayrollDetail(row.id)
      setSelectedPayrollDetail(response.data || null)
    } catch (err) {
      setPayrollDetailError(getErrorMessage(err, t))
    } finally {
      setPayrollDetailLoadingId(null)
    }
  }

  function closePayrollDetailModal() {
    setSelectedPayrollDetail(null)
    setPayrollDetailError(null)
    setPayrollDetailLoadingId(null)
  }

  async function handleViewScheduleDetail(row) {
    if (!row?.id || scheduleDetailLoadingId) return
    setSelectedSchedule(null)
    setScheduleDetailError(null)
    setScheduleDetailLoadingId(row.id)
    try {
      const response = await getMyScheduleDetail(row.id)
      setSelectedSchedule(response.data || null)
    } catch (err) {
      setScheduleDetailError(getErrorMessage(err, t))
    } finally {
      setScheduleDetailLoadingId(null)
    }
  }

  function closeScheduleDetailModal() {
    setSelectedSchedule(null)
    setScheduleDetailError(null)
    setScheduleDetailLoadingId(null)
  }

  async function handleDownloadPayslip(row) {
    setPayslipDownloadingId(row.id)
    try {
      const response = await downloadMyPayslip(row.id)
      const blob = response.data
      if (blob?.type?.includes('application/json')) {
        const text = await blob.text()
        const parsed = JSON.parse(text)
        throw { response: { data: parsed } }
      }

      const disposition = response.headers?.['content-disposition'] || ''
      const filename = getSafePayslipFilename(disposition, row)
      const url = window.URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      showToast('error', await parseBlobErrorMessage(err))
    } finally {
      setPayslipDownloadingId(null)
    }
  }

  function canAppealViolation(row) {
    return row?.status === 'open' && row?.is_appealed !== true
  }

  function openAppealModal(row) {
    if (!canAppealViolation(row)) return
    setAppealingViolation(row)
    setAppealReason('')
    setAppealError('')
  }

  function closeAppealModal() {
    if (appealSubmitting) return
    setAppealingViolation(null)
    setAppealReason('')
    setAppealError('')
  }

  function validateAppealReason() {
    const trimmed = appealReason.trim()
    if (!trimmed) return t('driverPortal.errors.appealReasonRequired')
    if (trimmed.length > MAX_APPEAL_REASON_LENGTH) {
      return t('driverPortal.errors.appealReasonTooLong', { max: MAX_APPEAL_REASON_LENGTH })
    }
    return ''
  }

  async function handleAppealSubmit(event) {
    event.preventDefault()
    if (!appealingViolation) return

    const validationError = validateAppealReason()
    if (validationError) {
      setAppealError(validationError)
      return
    }

    const reason = appealReason.trim()
    setAppealSubmitting(true)
    setAppealError('')
    try {
      await appealMyViolation(appealingViolation.id, { reason })
      setAppealingViolation(null)
      setAppealReason('')
      setAppealError('')
      showToast('success', t('driverPortal.success.violationAppealed'))
      await loadTab('violations', tabs.violations.meta.skip, tabs.violations.appliedFilters)
    } catch (err) {
      const code = getErrorCode(err)
      const message = getErrorMessage(err, t)
      setAppealError(message)
      if (code === 'MY_VIOLATION_NOT_APPEALABLE' || code === 'MY_VIOLATION_NOT_FOUND') {
        await loadTab('violations', tabs.violations.meta.skip, tabs.violations.appliedFilters)
      }
    } finally {
      setAppealSubmitting(false)
    }
  }

  async function handleProfileUpdateSubmit(event) {
    event.preventDefault()
    if (!profile?.driver) return

    const currentForm = {
      phone: profileUpdateForm.phone.trim(),
      email: profileUpdateForm.email.trim(),
      address: profileUpdateForm.address.trim(),
      emergency_contact: profileUpdateForm.emergency_contact.trim(),
      emergency_phone: profileUpdateForm.emergency_phone.trim()
    }

    const hasChanges =
      currentForm.phone !== (profile.driver.phone || '') ||
      currentForm.email !== (profile.driver.email || '') ||
      currentForm.address !== (profile.driver.address || '') ||
      currentForm.emergency_contact !== (profile.driver.emergency_contact || '') ||
      currentForm.emergency_phone !== (profile.driver.emergency_phone || '')

    if (!hasChanges) {
      showToast('error', t('driverPortal.profileUpdates.noChangesDetected'))
      return
    }

    setSubmittingProfileUpdate(true)
    try {
      await createMyProfileUpdateRequest(currentForm)
      showToast('success', t('driverPortal.profileUpdates.successCreated'))
      await loadTab('profileUpdates', tabs.profileUpdates.meta.skip, tabs.profileUpdates.appliedFilters)
    } catch (err) {
      const code = getErrorCode(err)
      if (code === 'PROFILE_UPDATE_REQUEST_EXISTS') {
        showToast('error', t('driverPortal.profileUpdates.pendingExists'))
      } else {
        showToast('error', getErrorMessage(err, t))
      }
    } finally {
      setSubmittingProfileUpdate(false)
    }
  }

  async function handleCancelProfileUpdate(row) {
    if (row.status !== 'pending') return
    if (!window.confirm(t('driverPortal.profileUpdates.cancel') + '?')) return

    setCancellingProfileUpdateId(row.id)
    try {
      await cancelMyProfileUpdateRequest(row.id)
      showToast('success', t('driverPortal.profileUpdates.successCancelled'))
      await loadTab('profileUpdates', tabs.profileUpdates.meta.skip, tabs.profileUpdates.appliedFilters)
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setCancellingProfileUpdateId(null)
    }
  }

  async function handleViewProfileUpdateDetail(row) {
    if (!row?.id || profileUpdateDetailLoadingId) return
    setSelectedProfileUpdate(null)
    setProfileUpdateDetailError(null)
    setProfileUpdateDetailLoadingId(row.id)
    try {
      const response = await getMyProfileUpdateRequestDetail(row.id)
      setSelectedProfileUpdate(response.data || null)
    } catch (err) {
      setProfileUpdateDetailError(getErrorMessage(err, t))
    } finally {
      setProfileUpdateDetailLoadingId(null)
    }
  }

  function closeProfileUpdateDetailModal() {
    setSelectedProfileUpdate(null)
    setProfileUpdateDetailError(null)
    setProfileUpdateDetailLoadingId(null)
  }

  function renderRowActions(row) {
    if (activeTab === 'leave') {
      if (row.status !== 'pending') {
        return '-'
      }
      return (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEditLeaveModal(row)}>
            {t('driverPortal.leaveActions.edit')}
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={cancellingLeaveId === row.id}
            disabled={cancellingLeaveId !== null}
            onClick={() => handleCancelLeave(row)}
          >
            {t('driverPortal.leaveActions.cancel')}
          </Button>
        </div>
      )
    }

    if (activeTab === 'payroll') {
      return (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={payrollDetailLoadingId === row.id}
            disabled={payrollDetailLoadingId !== null}
            onClick={() => handleViewPayrollDetail(row)}
          >
            {t('driverPortal.payrollActions.viewDetails')}
          </Button>
          <Button
            size="sm"
            variant="success"
            loading={payslipDownloadingId === row.id}
            disabled={payslipDownloadingId !== null}
            onClick={() => handleDownloadPayslip(row)}
          >
            {payslipDownloadingId === row.id ? t('driverPortal.payrollActions.downloadingPayslip') : t('driverPortal.payrollActions.downloadPayslip')}
          </Button>
        </div>
      )
    }

    if (activeTab === 'violations') {
      if (!canAppealViolation(row)) {
        return '-'
      }
      return (
        <Button
          size="sm"
          variant="secondary"
          disabled={appealSubmitting}
          onClick={() => openAppealModal(row)}
        >
          {t('driverPortal.violationActions.appeal')}
        </Button>
      )
    }

    if (activeTab === 'profileUpdates') {
      return (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={profileUpdateDetailLoadingId === row.id}
            disabled={profileUpdateDetailLoadingId !== null}
            onClick={() => handleViewProfileUpdateDetail(row)}
          >
            {t('driverPortal.profileUpdates.viewDetails')}
          </Button>
          {row.status === 'pending' && (
            <Button
              size="sm"
              variant="danger"
              loading={cancellingProfileUpdateId === row.id}
              disabled={cancellingProfileUpdateId !== null}
              onClick={() => handleCancelProfileUpdate(row)}
            >
              {t('driverPortal.profileUpdates.cancel')}
            </Button>
          )}
        </div>
      )
    }

    if (activeTab === 'schedule') {
      return (
        <Button
          size="sm"
          variant="secondary"
          loading={scheduleDetailLoadingId === row.id}
          disabled={scheduleDetailLoadingId !== null}
          onClick={() => handleViewScheduleDetail(row)}
        >
          {t('driverPortal.schedule.viewDetails')}
        </Button>
      )
    }

    return null
  }

  const summaryCards = useMemo(() => {
    const cards = []
    if (tabs.attendance.loaded) cards.push({ label: t('driverPortal.summary.attendanceRecords'), value: formatLocalizedNumber(tabs.attendance.meta.total ?? 0, language) })
    if (tabs.leave.loaded) cards.push({ label: t('driverPortal.summary.leaveRequests'), value: formatLocalizedNumber(tabs.leave.meta.total ?? 0, language) })
    if (tabs.training.loaded) cards.push({ label: t('driverPortal.summary.trainingResults'), value: formatLocalizedNumber(tabs.training.meta.total ?? 0, language) })
    if (tabs.violations.loaded) cards.push({ label: t('driverPortal.summary.violations'), value: formatLocalizedNumber(tabs.violations.meta.total ?? 0, language) })
    if (tabs.schedule.loaded) cards.push({ label: t('driverPortal.summary.scheduleAssignments'), value: formatLocalizedNumber(tabs.schedule.meta.total ?? 0, language) })
    if (tabs.payroll.loaded && tabs.payroll.rows[0]) cards.push({ label: t('driverPortal.summary.latestNetSalary'), value: formatLocalizedCurrency(tabs.payroll.rows[0].net_salary ?? 0, language) })
    return cards
  }, [language, t, tabs])

  if (profileLoading && !profile) {
    return <LoadingState message={t('driverPortal.loading.profile')} />
  }

  if (profileError && !profile) {
    return (
      <div className="p-8">
        <ErrorState title={t('driverPortal.title')} message={profileError} />
      </div>
    )
  }

  const driver = profile?.driver || {}
  const license = profile?.license
  const canPrevious = active.meta.skip > 0
  const canNext = active.meta.skip + active.meta.limit < active.meta.total
  const start = active.meta.total === 0 ? 0 : active.meta.skip + 1
  const end = Math.min(active.meta.skip + active.rows.length, active.meta.total)
  const activeLoadingMessage = activeTab === 'schedule' ? t('driverPortal.schedule.loading') : t('driverPortal.loading.data')
  const activeEmptyMessage = activeTab === 'schedule' ? t('driverPortal.schedule.noData') : t('common.noData')

  return (
    <div className="p-8 space-y-6">
      <Toast type={toast?.type} message={toast?.message} onClose={() => setToast(null)} />

      <PageHeader
        title={t('driverPortal.title')}
        subtitle={t('driverPortal.subtitle')}
        actions={(
          <Button
            onClick={handleRefresh}
            disabled={profileLoading || active.loading}
            loading={profileLoading}
          >
            {profileLoading ? t('driverPortal.refreshing') : t('driverPortal.refresh')}
          </Button>
        )}
      />

      {profileError && (
        <ErrorState title={t('driverPortal.errors.loadFailed')} message={profileError} />
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title={t('driverPortal.profile')} className="p-5">
          <DetailRow label={t('driverPortal.fields.fullName')} value={driver.full_name} />
          <DetailRow label={t('driverPortal.fields.driverCode')} value={driver.driver_code} />
          <DetailRow label={t('driverPortal.fields.status')} value={translateStatus(t, driver.status)} />
          <DetailRow label={t('driverPortal.fields.phone')} value={driver.phone} />
          <DetailRow label={t('driverPortal.fields.email')} value={driver.email} />
          <DetailRow label={t('driverPortal.fields.address')} value={driver.address} />
          <DetailRow label={t('driverPortal.fields.citizenId')} value={driver.citizen_id_masked} />
        </Card>
        <Card title={t('driverPortal.license')} className="p-5">
          {license ? (
            <>
              <DetailRow label={t('driverPortal.fields.licenseNumber')} value={license.license_number} />
              <DetailRow label={t('driverPortal.fields.class')} value={license.license_class} />
              <DetailRow label={t('driverPortal.fields.issueDate')} value={formatLocalizedDate(license.issue_date, language)} />
              <DetailRow label={t('driverPortal.fields.expiryDate')} value={formatLocalizedDate(license.expiry_date, language)} />
              <DetailRow label={t('driverPortal.fields.authority')} value={license.issuing_authority} />
              <DetailRow label={t('driverPortal.fields.status')} value={translateStatus(t, license.status)} />
            </>
          ) : (
            <p className="text-sm text-gray-500">{t('driverPortal.noActiveLicense')}</p>
          )}
        </Card>
      </section>

      {summaryCards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {summaryCards.map((card) => <SummaryCard key={card.label} label={card.label} value={card.value} />)}
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-gray-200 px-4 pt-4 overflow-x-auto">
          <div className="flex min-w-max gap-2">
          {TAB_OPTIONS.map((tab) => (
            <button key={tab.value} type="button" onClick={() => setActiveTab(tab.value)} className={`whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab.value ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
              {t(tab.labelKey)}
            </button>
          ))}
          </div>
        </div>

        <div className="p-4 border-b border-gray-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <Filters tab={activeTab} filters={active.filters} disabled={active.loading} onChange={updateFilter} t={t} />
            <Button disabled={active.loading} loading={active.loading} onClick={handleSearch}>{t('common.search')}</Button>
            <Button variant="secondary" disabled={active.loading} onClick={handleReset}>{t('common.reset')}</Button>
          </div>
          {activeTab === 'leave' && (
            <Button onClick={openLeaveModal} className="whitespace-nowrap">
              {t('driverPortal.leaveModal.title')}
            </Button>
          )}
        </div>

        {activeTab === 'profileUpdates' && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h3 className="font-medium text-gray-900 mb-4">{t('driverPortal.tabs.profileUpdates')}</h3>
            <form onSubmit={handleProfileUpdateSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField label={t('driverPortal.fields.phone')}>
                <input type="text" required value={profileUpdateForm.phone} onChange={(e) => setProfileUpdateForm({...profileUpdateForm, phone: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </FormField>
              <FormField label={t('driverPortal.fields.email')}>
                <input type="email" required value={profileUpdateForm.email} onChange={(e) => setProfileUpdateForm({...profileUpdateForm, email: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </FormField>
              <FormField label={t('driverPortal.fields.emergencyContact')}>
                <input type="text" value={profileUpdateForm.emergency_contact} onChange={(e) => setProfileUpdateForm({...profileUpdateForm, emergency_contact: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </FormField>
              <FormField label={t('driverPortal.fields.emergencyPhone')}>
                <input type="text" value={profileUpdateForm.emergency_phone} onChange={(e) => setProfileUpdateForm({...profileUpdateForm, emergency_phone: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </FormField>
              <FormField label={t('driverPortal.fields.address')} className="sm:col-span-2 lg:col-span-2">
                <input type="text" value={profileUpdateForm.address} onChange={(e) => setProfileUpdateForm({...profileUpdateForm, address: e.target.value})} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              </FormField>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button type="submit" loading={submittingProfileUpdate}>
                  {submittingProfileUpdate ? t('driverPortal.profileUpdates.submitting') : t('driverPortal.profileUpdates.submit')}
                </Button>
              </div>
            </form>
          </div>
        )}

        {active.error && (
          <div className="m-4">
            <ErrorState title={t('driverPortal.errors.loadFailed')} message={active.error} />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{column.label}</th>
                ))}
                {hasRowActions && (
                  <th className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{t('common.actions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {active.loading && (
                <tr><td colSpan={columns.length + (hasRowActions ? 1 : 0)} className="p-8 text-center text-gray-500">{activeLoadingMessage}</td></tr>
              )}
              {!active.loading && active.rows.map((row, index) => (
                <tr key={row.id ?? index} className="hover:bg-gray-50">
                  {columns.map((column) => (
                    <td key={column.key} className="p-3 text-sm text-gray-700 whitespace-nowrap max-w-xs truncate">
                      {column.render(row[column.key])}
                    </td>
                  ))}
                  {hasRowActions && (
                    <td className="p-3 text-sm text-gray-700 whitespace-nowrap">
                      {renderRowActions(row)}
                    </td>
                  )}
                </tr>
              ))}
              {!active.loading && active.rows.length === 0 && (
                <tr><td colSpan={columns.length + (hasRowActions ? 1 : 0)} className="p-8 text-center text-gray-500">{activeEmptyMessage}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span className="text-sm text-gray-500">{t('pagination.showing', { start, end, total: formatLocalizedNumber(active.meta.total ?? 0, language) })}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={!canPrevious || active.loading} onClick={() => loadTab(activeTab, Math.max(active.meta.skip - LIMIT, 0), active.appliedFilters)}>{t('common.previous')}</Button>
            <Button variant="secondary" size="sm" disabled={!canNext || active.loading} onClick={() => loadTab(activeTab, active.meta.skip + LIMIT, active.appliedFilters)}>{t('common.next')}</Button>
          </div>
        </div>
      </Card>

      <ModalShell
        open={modalOpen}
        title={editingLeave ? t('driverPortal.leaveModal.editTitle') : t('driverPortal.leaveModal.title')}
        onClose={closeLeaveModal}
        maxWidth="max-w-xl"
      >
            <form onSubmit={handleLeaveSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label={t('driverPortal.leaveModal.leaveType')} error={leaveErrors.leave_type}>
                <select value={leaveForm.leave_type} onChange={(event) => setLeaveForm((previous) => ({ ...previous, leave_type: event.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-white">
                  {LEAVE_TYPES.map((type) => <option key={type} value={type}>{translateLeaveType(t, type)}</option>)}
                </select>
              </FormField>
              <div />
              <FormField label={t('driverPortal.leaveModal.startDate')} error={leaveErrors.start_date}>
                <input type="date" value={leaveForm.start_date} onChange={(event) => setLeaveForm((previous) => ({ ...previous, start_date: event.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2" />
              </FormField>
              <FormField label={t('driverPortal.leaveModal.endDate')} error={leaveErrors.end_date}>
                <input type="date" value={leaveForm.end_date} onChange={(event) => setLeaveForm((previous) => ({ ...previous, end_date: event.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2" />
              </FormField>
              <FormField label={t('driverPortal.leaveModal.reason')} className="sm:col-span-2">
                <textarea rows="3" value={leaveForm.reason} onChange={(event) => setLeaveForm((previous) => ({ ...previous, reason: event.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2" />
              </FormField>
              <div className="sm:col-span-2 flex justify-end gap-3 mt-2">
                <Button variant="secondary" disabled={leaveSubmitting} onClick={closeLeaveModal}>{t('common.cancel')}</Button>
                <Button type="submit" loading={leaveSubmitting}>
                  {leaveSubmitting
                    ? (editingLeave ? t('driverPortal.leaveModal.updating') : t('driverPortal.leaveModal.submitting'))
                    : (editingLeave ? t('driverPortal.leaveModal.update') : t('driverPortal.leaveModal.submit'))}
                </Button>
              </div>
            </form>
      </ModalShell>

      <ModalShell
        open={Boolean(appealingViolation)}
        title={t('driverPortal.appealModal.title')}
        subtitle={appealingViolation ? t('driverPortal.appealModal.subtitle', { id: appealingViolation.id }) : ''}
        onClose={closeAppealModal}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleAppealSubmit} className="space-y-4">
          {appealingViolation && (
            <Card className="p-4 bg-gray-50 shadow-none">
              <DetailRow label={t('driverPortal.columns.date')} value={formatLocalizedDate(appealingViolation.violation_date, language)} />
              <DetailRow label={t('driverPortal.columns.level')} value={translateViolationLevel(t, appealingViolation.level)} />
              <DetailRow label={t('driverPortal.columns.penaltyAmount')} value={formatLocalizedCurrency(appealingViolation.penalty_amount ?? 0, language)} />
              <DetailRow label={t('driverPortal.columns.description')} value={appealingViolation.content} />
            </Card>
          )}

          <FormField label={t('driverPortal.appealModal.reason')} error={appealError} required>
            <textarea
              rows="5"
              value={appealReason}
              disabled={appealSubmitting}
              maxLength={MAX_APPEAL_REASON_LENGTH + 1}
              placeholder={t('driverPortal.appealModal.reasonPlaceholder')}
              onChange={(event) => {
                setAppealReason(event.target.value)
                if (appealError) setAppealError('')
              }}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
            />
          </FormField>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className={`text-xs ${appealReason.trim().length > MAX_APPEAL_REASON_LENGTH ? 'text-red-600' : 'text-gray-500'}`}>
              {t('driverPortal.appealModal.characterCount', {
                count: appealReason.trim().length,
                max: MAX_APPEAL_REASON_LENGTH
              })}
            </span>
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" disabled={appealSubmitting} onClick={closeAppealModal}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={appealSubmitting}>
                {appealSubmitting ? t('driverPortal.appealModal.submitting') : t('driverPortal.appealModal.submit')}
              </Button>
            </div>
          </div>
        </form>
      </ModalShell>

      <ModalShell
        open={Boolean(selectedSchedule || scheduleDetailLoadingId || scheduleDetailError)}
        title={t('driverPortal.schedule.detailTitle')}
        onClose={closeScheduleDetailModal}
        maxWidth="max-w-3xl"
      >
        {scheduleDetailLoadingId && (
          <LoadingState message={t('driverPortal.schedule.loadingDetail')} />
        )}
        {!scheduleDetailLoadingId && scheduleDetailError && (
          <ErrorState title={t('driverPortal.schedule.detailTitle')} message={scheduleDetailError} />
        )}
        {!scheduleDetailLoadingId && selectedSchedule && (
          <div className="space-y-4">
            <Card title={t('driverPortal.schedule.sections.shift')} className="p-4">
              <DetailRow label={t('driverPortal.schedule.fields.shiftCode')} value={selectedSchedule.shift?.shift_code} />
              <DetailRow label={t('driverPortal.schedule.fields.shiftName')} value={selectedSchedule.shift?.shift_name} />
              <DetailRow label={t('driverPortal.schedule.fields.defaultStartTime')} value={formatShiftTime(selectedSchedule.shift?.default_start_time)} />
              <DetailRow label={t('driverPortal.schedule.fields.defaultEndTime')} value={formatShiftTime(selectedSchedule.shift?.default_end_time)} />
            </Card>
            <Card title={t('driverPortal.schedule.sections.assignment')} className="p-4">
              <DetailRow label={t('driverPortal.schedule.fields.start')} value={formatLocalizedDateTime(selectedSchedule.start_datetime, language)} />
              <DetailRow label={t('driverPortal.schedule.fields.end')} value={formatLocalizedDateTime(selectedSchedule.end_datetime, language)} />
              <DetailRow label={t('driverPortal.schedule.fields.assignmentType')} value={translateAssignmentType(t, selectedSchedule.assignment_type)} />
              <DetailRow label={t('driverPortal.schedule.fields.status')} value={translateStatus(t, selectedSchedule.status)} />
              <DetailRow label={t('driverPortal.schedule.fields.location')} value={selectedSchedule.location} />
              <DetailRow label={t('driverPortal.schedule.fields.taskDescription')} value={selectedSchedule.task_description} />
              <DetailRow label={t('driverPortal.schedule.fields.notes')} value={selectedSchedule.notes} />
              <DetailRow label={t('driverPortal.schedule.fields.createdAt')} value={formatLocalizedDateTime(selectedSchedule.created_at, language)} />
              <DetailRow label={t('driverPortal.schedule.fields.updatedAt')} value={formatLocalizedDateTime(selectedSchedule.updated_at, language)} />
            </Card>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={Boolean(selectedPayrollDetail || payrollDetailLoadingId || payrollDetailError)}
        title={t('driverPortal.payrollDetail.title')}
        onClose={closePayrollDetailModal}
        maxWidth="max-w-4xl"
      >
        {payrollDetailLoadingId && (
          <LoadingState message={t('driverPortal.payrollDetail.loading')} />
        )}
        {!payrollDetailLoadingId && payrollDetailError && (
          <ErrorState title={t('driverPortal.payrollDetail.title')} message={payrollDetailError} />
        )}
        {!payrollDetailLoadingId && selectedPayrollDetail && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4" title={t('driverPortal.payrollDetail.sections.summary')}>
                <DetailRow label={t('driverPortal.payrollDetail.fields.period')} value={selectedPayrollDetail.period?.period_name} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.status')} value={translateStatus(t, selectedPayrollDetail.status)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.tripCount')} value={formatLocalizedNumber(selectedPayrollDetail.trip_count ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.paidDate')} value={formatLocalizedDateTime(selectedPayrollDetail.paid_at, language)} />
              </Card>
              <Card className="p-4" title={t('driverPortal.payrollDetail.sections.amounts')}>
                <DetailRow label={t('driverPortal.payrollDetail.fields.baseSalary')} value={formatLocalizedCurrency(selectedPayrollDetail.base_salary ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.overtimePay')} value={formatLocalizedCurrency(selectedPayrollDetail.overtime_pay ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.allowances')} value={formatLocalizedCurrency(selectedPayrollDetail.allowance_total ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.bonuses')} value={formatLocalizedCurrency(selectedPayrollDetail.bonus_total ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.penalties')} value={formatLocalizedCurrency(selectedPayrollDetail.penalty_total ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.insurance')} value={formatLocalizedCurrency(selectedPayrollDetail.insurance_amount ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.tax')} value={formatLocalizedCurrency(selectedPayrollDetail.tax_amount ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.grossSalary')} value={formatLocalizedCurrency(selectedPayrollDetail.gross_salary ?? 0, language)} />
                <DetailRow label={t('driverPortal.payrollDetail.fields.netSalary')} value={formatLocalizedCurrency(selectedPayrollDetail.net_salary ?? 0, language)} />
              </Card>
            </div>

            <TableShell title={t('driverPortal.payrollDetail.items')}>
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{t('driverPortal.payrollDetail.columns.itemType')}</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{t('driverPortal.payrollDetail.columns.description')}</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{t('driverPortal.payrollDetail.columns.amount')}</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-600 whitespace-nowrap">{t('driverPortal.payrollDetail.columns.deduction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(selectedPayrollDetail.items || []).map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatText(item.item_type)}</td>
                      <td className="p-3 text-sm text-gray-700 min-w-56">{formatText(item.description)}</td>
                      <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatLocalizedCurrency(item.amount ?? 0, language)}</td>
                      <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{item.is_deduction ? t('common.yes') : t('common.no')}</td>
                    </tr>
                  ))}
                  {(selectedPayrollDetail.items || []).length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-6 text-center text-sm text-gray-500">{t('driverPortal.payrollDetail.noItems')}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </TableShell>
          </div>
        )}
      </ModalShell>
    </div>
  )
}
