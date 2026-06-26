import { useEffect, useMemo, useState } from 'react'
import {
  exportAttendanceReport,
  exportAttendanceReportPdf,
  exportLeaveReport,
  exportLeaveReportPdf,
  exportPayrollReport,
  exportPayrollReportPdf,
  exportTrainingResultsReport,
  exportTrainingResultsReportPdf,
  exportViolationsReport,
  exportViolationsReportPdf,
  getAttendanceReport,
  getLeaveReport,
  getPayrollReport,
  getTrainingResultsReport,
  getViolationsReport
} from '../api/reportsApi'
import Toast from '../components/Toast'
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateLeaveType, translateResult, translateStatus, translateViolationLevel } from '../utils/displayLabels'
import { getErrorMessage, getErrorMessageFromData } from '../utils/errorMessages'
import {
  formatCurrency as formatLocalizedCurrency,
  formatDate as formatLocalizedDate,
  formatNumber as formatLocalizedNumber,
  formatPercent as formatLocalizedPercent,
  formatTime as formatLocalizedTime
} from '../utils/formatters'
import { hasAllPermissions } from '../utils/permissions'

const REPORT_OPTIONS = [
  { value: 'attendance', labelKey: 'reports.types.attendance' },
  { value: 'payroll', labelKey: 'reports.types.payroll' },
  { value: 'leave', labelKey: 'reports.types.leave' },
  { value: 'violations', labelKey: 'reports.types.violations' },
  { value: 'training-results', labelKey: 'reports.types.trainingResults' }
]

const REPORT_PERMISSION_BY_TYPE = {
  attendance: 'attendance.view',
  payroll: 'payroll.view',
  leave: 'leave.view',
  violations: 'violation.view',
  'training-results': 'training.view'
}

const LIMIT_OPTIONS = ['10', '25', '50', '100']
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1)
}))

const FILTER_CONFIG = {
  attendance: [
    { key: 'from_date', labelKey: 'reports.filters.fromDate', type: 'date' },
    { key: 'to_date', labelKey: 'reports.filters.toDate', type: 'date' },
    { key: 'driver_id', labelKey: 'reports.filters.driverId', type: 'number', min: '1' },
    {
      key: 'status',
      labelKey: 'reports.filters.status',
      type: 'select',
      options: ['present', 'absent', 'leave', 'holiday', 'half_day']
    }
  ],
  payroll: [
    { key: 'year', labelKey: 'reports.filters.year', type: 'number', min: '2020' },
    { key: 'month', labelKey: 'reports.filters.month', type: 'select', options: MONTH_OPTIONS },
    { key: 'period_id', labelKey: 'reports.filters.periodId', type: 'number', min: '1' },
    { key: 'driver_id', labelKey: 'reports.filters.driverId', type: 'number', min: '1' },
    {
      key: 'status',
      labelKey: 'reports.filters.status',
      type: 'select',
      options: ['draft', 'pending', 'approved', 'rejected', 'paid']
    }
  ],
  leave: [
    { key: 'from_date', labelKey: 'reports.filters.fromDate', type: 'date' },
    { key: 'to_date', labelKey: 'reports.filters.toDate', type: 'date' },
    { key: 'driver_id', labelKey: 'reports.filters.driverId', type: 'number', min: '1' },
    {
      key: 'status',
      labelKey: 'reports.filters.status',
      type: 'select',
      options: ['pending', 'approved', 'rejected', 'cancelled']
    },
    {
      key: 'leave_type',
      labelKey: 'reports.filters.leaveType',
      type: 'select',
      options: ['annual', 'sick', 'personal', 'maternity', 'unpaid']
    }
  ],
  violations: [
    { key: 'from_date', labelKey: 'reports.filters.fromDate', type: 'date' },
    { key: 'to_date', labelKey: 'reports.filters.toDate', type: 'date' },
    { key: 'driver_id', labelKey: 'reports.filters.driverId', type: 'number', min: '1' },
    {
      key: 'status',
      labelKey: 'reports.filters.status',
      type: 'select',
      options: ['open', 'resolved', 'appealed', 'dismissed']
    },
    {
      key: 'level',
      labelKey: 'reports.filters.level',
      type: 'select',
      options: ['light', 'medium', 'severe']
    }
  ],
  'training-results': [
    { key: 'from_date', labelKey: 'reports.filters.fromDate', type: 'date' },
    { key: 'to_date', labelKey: 'reports.filters.toDate', type: 'date' },
    { key: 'driver_id', labelKey: 'reports.filters.driverId', type: 'number', min: '1' },
    { key: 'course_id', labelKey: 'reports.filters.courseId', type: 'number', min: '1' },
    {
      key: 'result',
      labelKey: 'reports.filters.result',
      type: 'select',
      options: ['pending', 'pass', 'fail']
    }
  ]
}

const API_BY_REPORT = {
  attendance: getAttendanceReport,
  payroll: getPayrollReport,
  leave: getLeaveReport,
  violations: getViolationsReport,
  'training-results': getTrainingResultsReport
}

const EXCEL_API_BY_REPORT = {
  attendance: exportAttendanceReport,
  payroll: exportPayrollReport,
  leave: exportLeaveReport,
  violations: exportViolationsReport,
  'training-results': exportTrainingResultsReport
}

const PDF_API_BY_REPORT = {
  attendance: exportAttendanceReportPdf,
  payroll: exportPayrollReportPdf,
  leave: exportLeaveReportPdf,
  violations: exportViolationsReportPdf,
  'training-results': exportTrainingResultsReportPdf
}

const EXPORT_CONFIG = {
  excel: {
    apiByReport: EXCEL_API_BY_REPORT,
    extension: 'xlsx',
    successKey: 'reports.success.excelExported'
  },
  pdf: {
    apiByReport: PDF_API_BY_REPORT,
    extension: 'pdf',
    successKey: 'reports.success.pdfExported'
  }
}

const BADGE_CLASSES = {
  present: 'bg-green-100 text-green-700',
  paid: 'bg-green-100 text-green-700',
  approved: 'bg-green-100 text-green-700',
  resolved: 'bg-green-100 text-green-700',
  pass: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-700',
  rejected: 'bg-red-100 text-red-700',
  fail: 'bg-red-100 text-red-700',
  severe: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
  open: 'bg-yellow-100 text-yellow-700',
  appealed: 'bg-yellow-100 text-yellow-700',
  medium: 'bg-yellow-100 text-yellow-700',
  holiday: 'bg-blue-100 text-blue-700',
  leave: 'bg-blue-100 text-blue-700',
  half_day: 'bg-blue-100 text-blue-700',
  light: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-gray-100 text-gray-700',
  dismissed: 'bg-gray-100 text-gray-700',
  draft: 'bg-gray-100 text-gray-700'
}

function createFilters(reportType) {
  return Object.fromEntries(FILTER_CONFIG[reportType].map((field) => [field.key, '']))
}

function createEmptyReport(limit = 50) {
  return {
    meta: {
      report_type: '',
      filters: {},
      skip: 0,
      limit,
      total: 0
    },
    summary: {},
    rows: []
  }
}

function normalizeReport(data, reportType, skip, limit) {
  return {
    meta: {
      report_type: reportType,
      filters: {},
      skip,
      limit,
      total: 0,
      ...(data?.meta || {})
    },
    summary: data?.summary || {},
    rows: Array.isArray(data?.rows) ? data.rows : []
  }
}

function formatSummaryNumber(value, language) {
  return formatLocalizedNumber(value ?? 0, language)
}

function formatSummaryCurrency(value, language) {
  return formatLocalizedCurrency(value ?? 0, language)
}

function formatBoolean(value, t) {
  return value ? t('common.yes') : t('common.no')
}

function formatText(value) {
  return value === null || value === undefined || value === '' ? '-' : value
}

async function getExportErrorMessage(err, t) {
  const data = err.response?.data
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text())
      return getErrorMessageFromData(parsed, t)
    } catch {
      return t('common.somethingWentWrong')
    }
  }

  return getErrorMessage(err, t)
}

function getExportFilename(response, reportType, format) {
  const extension = EXPORT_CONFIG[format]?.extension || 'bin'
  const fallback = `${reportType}-report.${extension}`
  const disposition = response.headers?.['content-disposition']
  if (!disposition) return fallback

  const encodedMatch = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch) {
    try {
      return decodeURIComponent(encodedMatch[1].trim()).replace(/[\\/]/g, '')
    } catch {
      return fallback
    }
  }

  const filenameMatch = disposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  const filename = filenameMatch?.[1] || filenameMatch?.[2]
  return filename ? filename.trim().replace(/[\\/]/g, '') : fallback
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function renderBadge(value, t, translate = translateStatus) {
  const label = formatText(value)
  if (label === '-') return label
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${BADGE_CLASSES[value] || 'bg-gray-100 text-gray-700'}`}>
      {translate(t, value)}
    </span>
  )
}

function summaryCards(reportType, summary, t, language) {
  const number = (labelKey, key) => ({ label: t(labelKey), value: formatSummaryNumber(summary[key], language) })
  if (reportType === 'attendance') {
    return [
      number('reports.summary.totalRecords', 'total_records'),
      number('reports.summary.present', 'present'),
      number('reports.summary.absent', 'absent'),
      number('reports.summary.overtimeHours', 'overtime_hours'),
      number('reports.summary.tripCount', 'trip_count')
    ]
  }
  if (reportType === 'payroll') {
    return [
      number('reports.summary.totalRecords', 'total_records'),
      { label: t('reports.summary.grossSalaryTotal'), value: formatSummaryCurrency(summary.gross_salary_total, language) },
      { label: t('reports.summary.netSalaryTotal'), value: formatSummaryCurrency(summary.net_salary_total, language) },
      { label: t('reports.summary.paidNetSalaryTotal'), value: formatSummaryCurrency(summary.paid_net_salary_total, language) }
    ]
  }
  if (reportType === 'leave') {
    return [
      number('reports.summary.totalRecords', 'total_records'),
      number('reports.summary.pending', 'pending'),
      number('reports.summary.approved', 'approved'),
      number('reports.summary.rejected', 'rejected'),
      number('reports.summary.cancelled', 'cancelled'),
      number('reports.summary.leaveDaysTotal', 'leave_days_total')
    ]
  }
  if (reportType === 'violations') {
    return [
      number('reports.summary.totalRecords', 'total_records'),
      number('reports.summary.open', 'open'),
      number('reports.summary.resolved', 'resolved'),
      number('reports.summary.appealed', 'appealed'),
      number('reports.summary.dismissed', 'dismissed'),
      { label: t('reports.summary.penaltyAmountTotal'), value: formatSummaryCurrency(summary.penalty_amount_total, language) }
    ]
  }
  return [
    number('reports.summary.totalRecords', 'total_records'),
    number('reports.summary.pending', 'pending'),
    number('reports.summary.pass', 'pass'),
    number('reports.summary.fail', 'fail'),
    { label: t('reports.summary.passRate'), value: formatLocalizedPercent(summary.pass_rate ?? 0, language) }
  ]
}

function reportColumns(reportType, t, language) {
  const number = (value) => formatLocalizedNumber(value ?? 0, language)
  const nullableNumber = (value) => formatLocalizedNumber(value, language)
  const currency = (value) => formatLocalizedCurrency(value ?? 0, language)
  const nullableCurrency = (value) => formatLocalizedCurrency(value, language)
  const date = (value) => formatLocalizedDate(value, language)
  const time = (value) => formatLocalizedTime(value, language)
  const badge = (value) => renderBadge(value, t)
  if (reportType === 'attendance') {
    return [
      { key: 'id', label: t('reports.columns.id'), render: formatText },
      { key: 'driver_id', label: t('reports.columns.driverId'), render: formatText },
      { key: 'work_date', label: t('reports.columns.workDate'), render: date },
      { key: 'status', label: t('reports.columns.status'), render: badge },
      { key: 'check_in', label: t('reports.columns.checkIn'), render: time },
      { key: 'check_out', label: t('reports.columns.checkOut'), render: time },
      { key: 'total_hours', label: t('reports.columns.totalHours'), render: number },
      { key: 'overtime_hours', label: t('reports.columns.overtimeHours'), render: number },
      { key: 'trip_count', label: t('reports.columns.tripCount'), render: number },
      { key: 'check_in_source', label: t('reports.columns.source'), render: formatText },
      { key: 'note', label: t('reports.columns.note'), render: formatText }
    ]
  }
  if (reportType === 'payroll') {
    return [
      { key: 'id', label: t('reports.columns.id'), render: formatText },
      { key: 'driver_id', label: t('reports.columns.driverId'), render: formatText },
      { key: 'period_id', label: t('reports.columns.periodId'), render: formatText },
      { key: 'status', label: t('reports.columns.status'), render: badge },
      { key: 'gross_salary', label: t('reports.columns.grossSalary'), render: nullableCurrency },
      { key: 'net_salary', label: t('reports.columns.netSalary'), render: currency },
      { key: 'approved_at', label: t('reports.columns.approvedAt'), render: date },
      { key: 'paid_at', label: t('reports.columns.paidAt'), render: date }
    ]
  }
  if (reportType === 'leave') {
    return [
      { key: 'id', label: t('reports.columns.id'), render: formatText },
      { key: 'driver_id', label: t('reports.columns.driverId'), render: formatText },
      { key: 'leave_type', label: t('reports.columns.leaveType'), render: (value) => translateLeaveType(t, value) },
      { key: 'start_date', label: t('reports.columns.startDate'), render: date },
      { key: 'end_date', label: t('reports.columns.endDate'), render: date },
      { key: 'leave_days', label: t('reports.columns.leaveDays'), render: nullableNumber },
      { key: 'reason', label: t('reports.columns.reason'), render: formatText },
      { key: 'status', label: t('reports.columns.status'), render: badge },
      { key: 'approved_by', label: t('reports.columns.approvedBy'), render: formatText },
      { key: 'approved_at', label: t('reports.columns.approvedAt'), render: date },
      { key: 'rejected_reason', label: t('reports.columns.rejectedReason'), render: formatText }
    ]
  }
  if (reportType === 'violations') {
    return [
      { key: 'id', label: t('reports.columns.id'), render: formatText },
      { key: 'driver_id', label: t('reports.columns.driverId'), render: formatText },
      { key: 'violation_code', label: t('reports.columns.code'), render: formatText },
      { key: 'violation_date', label: t('reports.columns.date'), render: date },
      { key: 'content', label: t('reports.columns.content'), render: formatText },
      { key: 'level', label: t('reports.columns.level'), render: (value) => renderBadge(value, t, translateViolationLevel) },
      { key: 'penalty_amount', label: t('reports.columns.penaltyAmount'), render: currency },
      { key: 'status', label: t('reports.columns.status'), render: badge },
      { key: 'is_appealed', label: t('reports.columns.appealed'), render: (value) => formatBoolean(value, t) },
      { key: 'resolved_at', label: t('reports.columns.resolvedAt'), render: date }
    ]
  }
  return [
    { key: 'id', label: t('reports.columns.id'), render: formatText },
    { key: 'driver_id', label: t('reports.columns.driverId'), render: formatText },
    { key: 'course_id', label: t('reports.columns.courseId'), render: formatText },
    { key: 'attempt_number', label: t('reports.columns.attempt'), render: number },
    { key: 'score', label: t('reports.columns.score'), render: nullableNumber },
    { key: 'result', label: t('reports.columns.result'), render: (value) => renderBadge(value, t, translateResult) },
    { key: 'completed_at', label: t('reports.columns.completedAt'), render: date },
    { key: 'certificate_number', label: t('reports.columns.certificateNumber'), render: formatText },
    { key: 'created_at', label: t('reports.columns.createdAt'), render: date }
  ]
}

function FilterField({ field, value, onChange, t, disabled = false }) {
  const className = 'mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white'
  const options = field.options || []

  return (
    <label className="text-sm text-gray-600">
      {t(field.labelKey)}
      {field.type === 'select' ? (
        <select
          className={className}
          value={value}
          onChange={(event) => onChange(field.key, event.target.value)}
          disabled={disabled}
        >
          <option value="">{t('reports.filters.all')}</option>
          {options.map((option) => {
            const item = typeof option === 'string' ? { value: option, label: option } : option
            let label = item.label
            if (field.key === 'leave_type') label = translateLeaveType(t, item.value)
            if (field.key === 'level') label = translateViolationLevel(t, item.value)
            if (field.key === 'result') label = translateResult(t, item.value)
            if (field.key === 'status') label = translateStatus(t, item.value)
            return <option key={item.value} value={item.value}>{label}</option>
          })}
        </select>
      ) : (
        <input
          type={field.type}
          min={field.min}
          className={className}
          value={value}
          onChange={(event) => onChange(field.key, event.target.value)}
          disabled={disabled}
        />
      )}
    </label>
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

export default function ReportsPage() {
  const { user } = useAuth()
  const { language, t } = useI18n()
  const [reportType, setReportType] = useState('attendance')
  const [filters, setFilters] = useState(() => createFilters('attendance'))
  const [limit, setLimit] = useState('50')
  const [skip, setSkip] = useState(0)
  const [reportData, setReportData] = useState(() => createEmptyReport(50))
  const [hasGenerated, setHasGenerated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(null)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const availableReportOptions = useMemo(() => REPORT_OPTIONS.filter((option) => (
    hasAllPermissions(user, ['report.view', REPORT_PERMISSION_BY_TYPE[option.value]])
  )), [user])

  useEffect(() => {
    if (!toast || toast.type !== 'success') return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (availableReportOptions.some((option) => option.value === reportType)) return

    const nextType = availableReportOptions[0]?.value
    if (nextType) {
      setReportType(nextType)
      setFilters(createFilters(nextType))
    }
    resetOutput()
  }, [availableReportOptions, reportType])

  function showToast(type, message) {
    setToast({ type, message })
  }

  function setFilter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }))
  }

  function resetOutput(nextLimit = Number(limit)) {
    setSkip(0)
    setReportData(createEmptyReport(nextLimit))
    setHasGenerated(false)
    setError(null)
  }

  function handleReportTypeChange(event) {
    const nextType = event.target.value
    setReportType(nextType)
    setFilters(createFilters(nextType))
    resetOutput()
  }

  function handleReset() {
    setFilters(createFilters(reportType))
    resetOutput()
  }

  function validateInputs({ validateLimit = true } = {}) {
    if (filters.from_date && filters.to_date && filters.from_date > filters.to_date) {
      return t('reports.validation.invalidDateRange')
    }

    if (filters.year) {
      const year = Number(filters.year)
      if (!Number.isInteger(year) || year < 2020) {
        return t('reports.validation.invalidYear')
      }
    }

    if (filters.month) {
      const month = Number(filters.month)
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        return t('reports.validation.invalidMonth')
      }
    }

    for (const key of ['driver_id', 'course_id', 'period_id']) {
      if (filters[key]) {
        const value = Number(filters[key])
        if (!Number.isInteger(value) || value <= 0) {
          return t('reports.validation.positiveInteger', { field: t(`reports.filters.${key.replace('_id', 'Id')}`) })
        }
      }
    }

    if (validateLimit && !LIMIT_OPTIONS.includes(limit)) {
      return t('reports.validation.invalidLimit')
    }

    return null
  }

  function buildParams(nextSkip) {
    const numericKeys = new Set(['driver_id', 'course_id', 'period_id', 'year', 'month'])
    const params = {
      skip: nextSkip,
      limit: Number(limit)
    }

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '') {
        params[key] = numericKeys.has(key) ? Number(value) : value
      }
    })

    return params
  }

  function buildExportParams() {
    const numericKeys = new Set(['driver_id', 'course_id', 'period_id', 'year', 'month'])
    const params = {}

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '') {
        params[key] = numericKeys.has(key) ? Number(value) : value
      }
    })

    return params
  }

  async function generateReport(nextSkip = 0) {
    if (!availableReportOptions.some((option) => option.value === reportType)) return

    const validationError = validateInputs({ validateLimit: true })
    if (validationError) {
      if (hasGenerated) {
        showToast('error', validationError)
      } else {
        setError(validationError)
      }
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await API_BY_REPORT[reportType](buildParams(nextSkip))
      const data = normalizeReport(response.data, reportType, nextSkip, Number(limit))
      setReportData(data)
      setSkip(nextSkip)
      setHasGenerated(true)
    } catch (err) {
      const message = getErrorMessage(err, t)
      if (hasGenerated) {
        showToast('error', message)
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleExport(format) {
    const config = EXPORT_CONFIG[format]
    if (!config) return

    const validationError = validateInputs({ validateLimit: false })
    if (validationError) {
      showToast('error', validationError)
      return
    }

    const canExportCurrentReport = hasAllPermissions(user, [
      'report.view',
      'report.export',
      REPORT_PERMISSION_BY_TYPE[reportType]
    ])
    if (!canExportCurrentReport) return

    const exportReport = config.apiByReport[reportType]
    if (!exportReport) return

    setExporting(format)
    try {
      const response = await exportReport(buildExportParams())
      downloadBlob(response.data, getExportFilename(response, reportType, format))
      showToast('success', t(config.successKey))
    } catch (err) {
      showToast('error', await getExportErrorMessage(err, t))
    } finally {
      setExporting(null)
    }
  }

  const isExporting = exporting !== null
  const canExportCurrentReport = hasAllPermissions(user, [
    'report.view',
    'report.export',
    REPORT_PERMISSION_BY_TYPE[reportType]
  ])
  const columns = reportColumns(reportType, t, language)
  const cards = summaryCards(reportType, reportData.summary, t, language)
  const meta = reportData.meta
  const rows = reportData.rows
  const canPrevious = hasGenerated && meta.skip > 0
  const canNext = hasGenerated && meta.skip + meta.limit < meta.total
  const start = meta.total === 0 ? 0 : meta.skip + 1
  const end = Math.min(meta.skip + rows.length, meta.total)

  if (availableReportOptions.length === 0) {
    return (
      <div className="p-8">
        <EmptyState title={t('reports.title')} message={t('reports.noAvailable')} />
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />

      <PageHeader title={t('reports.title')} subtitle={t('reports.subtitle')} />

      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          <label className="text-sm text-gray-600 w-full lg:w-64">
            {t('reports.reportType')}
            <select
              className="mt-1 block w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white"
              value={reportType}
              onChange={handleReportTypeChange}
              disabled={loading || isExporting}
            >
              {availableReportOptions.map((option) => (
                <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={loading || isExporting}
              loading={loading}
              onClick={() => generateReport(0)}
            >
              {loading ? t('reports.generating') : t('reports.generate')}
            </Button>
            {canExportCurrentReport && (
              <>
                <Button
                  variant="success"
                  disabled={loading || isExporting}
                  loading={exporting === 'excel'}
                  onClick={() => handleExport('excel')}
                >
                  {exporting === 'excel' ? t('reports.exportingExcel') : t('reports.exportExcel')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={loading || isExporting}
                  loading={exporting === 'pdf'}
                  onClick={() => handleExport('pdf')}
                >
                  {exporting === 'pdf' ? t('reports.exportingPdf') : t('reports.exportPdf')}
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              disabled={loading || isExporting}
              onClick={handleReset}
            >
              {t('reports.reset')}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3 items-end">
          {FILTER_CONFIG[reportType].map((field) => (
            <FilterField
              key={field.key}
              field={field}
              value={filters[field.key]}
              onChange={setFilter}
              t={t}
              disabled={loading || isExporting}
            />
          ))}
          <label className="text-sm text-gray-600">
            {t('reports.rowsPerPage')}
            <select
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              disabled={loading || isExporting}
            >
              {LIMIT_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      {error && (
        <ErrorState title={t('common.systemError')} message={error} />
      )}

      {!hasGenerated && !loading && (
        <EmptyState message={t('reports.selectAndGenerate')} />
      )}

      {loading && !hasGenerated && (
        <LoadingState message={t('reports.loading')} />
      )}

      {hasGenerated && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {cards.map((card) => (
              <SummaryCard key={card.label} label={card.label} value={card.value} />
            ))}
          </div>

          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {columns.map((column) => (
                      <th key={column.key} className="text-left p-3 text-xs font-medium text-gray-600 whitespace-nowrap">
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((row, index) => (
                    <tr key={row.id ?? index} className="hover:bg-gray-50">
                      {columns.map((column) => (
                        <td key={column.key} className="p-3 text-sm text-gray-700 whitespace-nowrap max-w-xs truncate">
                          {column.render(row[column.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={columns.length} className="p-8 text-center text-gray-500">
                        {t('reports.noData')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-sm text-gray-500">
              {t('pagination.showing', { start, end, total: formatLocalizedNumber(meta.total, language) })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={!canPrevious || loading || isExporting}
                onClick={() => generateReport(Math.max(skip - Number(limit), 0))}
              >
                {t('common.previous')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canNext || loading || isExporting}
                onClick={() => generateReport(skip + Number(limit))}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
