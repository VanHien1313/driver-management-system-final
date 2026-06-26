import { useEffect, useMemo, useState } from 'react'
import { getDashboardSummary } from '../api/dashboardApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'
import { useI18n } from '../i18n'
import { getErrorMessage } from '../utils/errorMessages'
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  getLocale
} from '../utils/formatters'

const DEFAULT_SUMMARY = {
  period: null,
  drivers: {
    total: 0,
    active: 0,
    probation: 0,
    suspended: 0,
    terminated: 0
  },
  attendance: {
    records: 0,
    present: 0,
    absent: 0,
    leave: 0,
    holiday: 0,
    half_day: 0,
    overtime_hours: 0,
    trip_count: 0
  },
  payroll: {
    total: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    paid: 0,
    rejected: 0,
    gross_salary: 0,
    net_salary: 0,
    paid_net_salary: 0
  },
  violations: {
    total: 0,
    open: 0,
    resolved: 0,
    appealed: 0,
    dismissed: 0,
    penalty_amount: 0
  },
  training: {
    courses_total: 0,
    scheduled_courses: 0,
    ongoing_courses: 0,
    completed_courses: 0,
    cancelled_courses: 0,
    results_created_in_period: 0,
    pending: 0,
    pass: 0,
    fail: 0,
    pass_rate: 0
  },
  evaluations: {
    total: 0,
    average_kpi_score: 0,
    average_customer_rating: 0,
    average_safety_score: 0,
    grades: {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      F: 0
    }
  },
  leave: {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    leave_days_total: 0
  }
}

function normalizeSummary(data) {
  return {
    ...DEFAULT_SUMMARY,
    ...data,
    drivers: { ...DEFAULT_SUMMARY.drivers, ...data?.drivers },
    attendance: { ...DEFAULT_SUMMARY.attendance, ...data?.attendance },
    payroll: { ...DEFAULT_SUMMARY.payroll, ...data?.payroll },
    violations: { ...DEFAULT_SUMMARY.violations, ...data?.violations },
    training: { ...DEFAULT_SUMMARY.training, ...data?.training },
    evaluations: {
      ...DEFAULT_SUMMARY.evaluations,
      ...data?.evaluations,
      grades: {
        ...DEFAULT_SUMMARY.evaluations.grades,
        ...data?.evaluations?.grades
      }
    },
    leave: { ...DEFAULT_SUMMARY.leave, ...data?.leave }
  }
}

function KpiCard({ title, value }) {
  return (
    <Card className="p-5 transition-shadow hover:shadow-md">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900">{value}</p>
    </Card>
  )
}

function SectionCard({ title, children }) {
  return (
    <Card title={title} className="p-5">
      {children}
    </Card>
  )
}

function MetricRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-gray-100 last:border-b-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  )
}

export default function DashboardPage() {
  const { language, t } = useI18n()
  const now = new Date()
  const [filters, setFilters] = useState({
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1)
  })
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: new Intl.DateTimeFormat(getLocale(language), { month: 'long' }).format(
      new Date(2026, index, 1)
    )
  })), [language])
  const number = (value) => formatNumber(value ?? 0, language)
  const currency = (value) => formatCurrency(value ?? 0, language)
  const percent = (value) => formatPercent(value ?? 0, language)
  const date = (value) => formatDate(value, language)

  const showToast = (type, message) => setToast({ type, message })

  useEffect(() => {
    if (!toast || toast.type === 'error') return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const validateFilters = () => {
    const year = Number(filters.year)
    const month = Number(filters.month)

    if (!Number.isInteger(year) || year < 2020) {
      return t('dashboard.errors.invalidYear')
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return t('dashboard.errors.invalidMonth')
    }
    return null
  }

  const loadSummary = async (values, isRefresh = false) => {
    setLoading(true)
    setError(null)
    try {
      const response = await getDashboardSummary({
        year: Number(values.year),
        month: Number(values.month)
      })
      setSummary(normalizeSummary(response.data || {}))
      if (isRefresh) {
        showToast('success', t('dashboard.success.refreshed'))
      }
    } catch (err) {
      const message = getErrorMessage(err, t)
      if (summary) {
        showToast('error', message)
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSummary(filters)
    // Initial summary follows the default current-month filter only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRefresh = () => {
    const validationError = validateFilters()
    if (validationError) {
      if (summary) {
        showToast('error', validationError)
      } else {
        setError(validationError)
      }
      return
    }
    loadSummary(filters, true)
  }

  if (loading && !summary) {
    return <LoadingState message={t('dashboard.loading')} />
  }

  const data = summary || DEFAULT_SUMMARY

  return (
    <div className="p-8 space-y-6">
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        actions={(
          <Card className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="text-sm text-gray-600">
            {t('dashboard.filters.year')}
            <input
              type="number"
              min="2020"
              value={filters.year}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, year: event.target.value }))
              }
              className="mt-1 block w-full sm:w-28 border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
            />
          </label>

          <label className="text-sm text-gray-600">
            {t('dashboard.filters.month')}
            <select
              value={filters.month}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, month: event.target.value }))
              }
              className="mt-1 block w-full sm:w-40 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 bg-white"
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

              <Button
            onClick={handleRefresh}
            disabled={loading}
                loading={loading}
          >
            {loading ? t('dashboard.refreshing') : t('common.refresh')}
              </Button>
            </div>
          </Card>
        )}
      />

      {data.period && (
        <p className="text-sm font-medium text-gray-700">
          {date(data.period.start_date)} - {date(data.period.end_date)}
        </p>
      )}

      {error && (
        <ErrorState title={t('dashboard.errors.loadFailed')} message={error} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title={t('dashboard.kpi.totalDrivers')} value={number(data.drivers.total)} />
        <KpiCard
          title={t('dashboard.kpi.attendanceRecords')}
          value={number(data.attendance.records)}
        />
        <KpiCard
          title={t('dashboard.kpi.paidPayroll')}
          value={currency(data.payroll.paid_net_salary)}
        />
        <KpiCard title={t('dashboard.kpi.pendingPayrolls')} value={number(data.payroll.pending)} />
        <KpiCard
          title={t('dashboard.kpi.pendingLeave')}
          value={number(data.leave.pending)}
        />
        <KpiCard
          title={t('dashboard.kpi.openViolations')}
          value={number(data.violations.open)}
        />
        <KpiCard
          title={t('dashboard.kpi.trainingPassRate')}
          value={percent(data.training.pass_rate)}
        />
        <KpiCard
          title={t('dashboard.kpi.averageKpiScore')}
          value={number(data.evaluations.average_kpi_score)}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <SectionCard title={t('dashboard.sections.drivers')}>
          <MetricRow label={t('dashboard.metrics.active')} value={number(data.drivers.active)} />
          <MetricRow label={t('dashboard.metrics.probation')} value={number(data.drivers.probation)} />
          <MetricRow label={t('dashboard.metrics.suspended')} value={number(data.drivers.suspended)} />
          <MetricRow label={t('dashboard.metrics.terminated')} value={number(data.drivers.terminated)} />
        </SectionCard>

        <SectionCard title={t('dashboard.sections.attendance')}>
          <MetricRow label={t('dashboard.metrics.present')} value={number(data.attendance.present)} />
          <MetricRow label={t('dashboard.metrics.absent')} value={number(data.attendance.absent)} />
          <MetricRow label={t('dashboard.metrics.leave')} value={number(data.attendance.leave)} />
          <MetricRow label={t('dashboard.metrics.holiday')} value={number(data.attendance.holiday)} />
          <MetricRow label={t('dashboard.metrics.halfDay')} value={number(data.attendance.half_day)} />
          <MetricRow
            label={t('dashboard.metrics.overtimeHours')}
            value={number(data.attendance.overtime_hours)}
          />
          <MetricRow label={t('dashboard.metrics.tripCount')} value={number(data.attendance.trip_count)} />
        </SectionCard>

        <SectionCard title={t('dashboard.sections.payroll')}>
          <MetricRow label={t('dashboard.metrics.draft')} value={number(data.payroll.draft)} />
          <MetricRow label={t('dashboard.metrics.pending')} value={number(data.payroll.pending)} />
          <MetricRow label={t('dashboard.metrics.approved')} value={number(data.payroll.approved)} />
          <MetricRow label={t('dashboard.metrics.paid')} value={number(data.payroll.paid)} />
          <MetricRow label={t('dashboard.metrics.rejected')} value={number(data.payroll.rejected)} />
          <MetricRow label={t('dashboard.metrics.grossSalary')} value={currency(data.payroll.gross_salary)} />
          <MetricRow label={t('dashboard.metrics.netSalary')} value={currency(data.payroll.net_salary)} />
        </SectionCard>

        <SectionCard title={t('dashboard.sections.violations')}>
          <MetricRow label={t('dashboard.metrics.open')} value={number(data.violations.open)} />
          <MetricRow label={t('dashboard.metrics.resolved')} value={number(data.violations.resolved)} />
          <MetricRow label={t('dashboard.metrics.appealed')} value={number(data.violations.appealed)} />
          <MetricRow label={t('dashboard.metrics.dismissed')} value={number(data.violations.dismissed)} />
          <MetricRow
            label={t('dashboard.metrics.penaltyAmount')}
            value={currency(data.violations.penalty_amount)}
          />
        </SectionCard>

        <SectionCard title={t('dashboard.sections.training')}>
          <MetricRow label={t('dashboard.metrics.coursesTotal')} value={number(data.training.courses_total)} />
          <MetricRow
            label={t('dashboard.metrics.scheduledCourses')}
            value={number(data.training.scheduled_courses)}
          />
          <MetricRow
            label={t('dashboard.metrics.ongoingCourses')}
            value={number(data.training.ongoing_courses)}
          />
          <MetricRow
            label={t('dashboard.metrics.completedCourses')}
            value={number(data.training.completed_courses)}
          />
          <MetricRow
            label={t('dashboard.metrics.cancelledCourses')}
            value={number(data.training.cancelled_courses)}
          />
          <MetricRow label={t('dashboard.metrics.resultsPending')} value={number(data.training.pending)} />
          <MetricRow label={t('dashboard.metrics.pass')} value={number(data.training.pass)} />
          <MetricRow label={t('dashboard.metrics.fail')} value={number(data.training.fail)} />
          <MetricRow label={t('dashboard.metrics.passRate')} value={percent(data.training.pass_rate)} />
        </SectionCard>

        <SectionCard title={t('dashboard.sections.evaluations')}>
          <MetricRow
            label={t('dashboard.metrics.averageKpiScore')}
            value={number(data.evaluations.average_kpi_score)}
          />
          <MetricRow
            label={t('dashboard.metrics.averageCustomerRating')}
            value={number(data.evaluations.average_customer_rating)}
          />
          <MetricRow
            label={t('dashboard.metrics.averageSafetyScore')}
            value={number(data.evaluations.average_safety_score)}
          />
          {['A', 'B', 'C', 'D', 'F'].map((grade) => (
            <MetricRow key={grade} label={t('dashboard.metrics.grade', { grade })} value={number(data.evaluations.grades[grade])} />
          ))}
        </SectionCard>

        <SectionCard title={t('dashboard.sections.leave')}>
          <MetricRow label={t('dashboard.metrics.pending')} value={number(data.leave.pending)} />
          <MetricRow label={t('dashboard.metrics.approved')} value={number(data.leave.approved)} />
          <MetricRow label={t('dashboard.metrics.rejected')} value={number(data.leave.rejected)} />
          <MetricRow label={t('dashboard.metrics.cancelled')} value={number(data.leave.cancelled)} />
          <MetricRow
            label={t('dashboard.metrics.leaveDaysTotal')}
            value={number(data.leave.leave_days_total)}
          />
        </SectionCard>
      </div>
    </div>
  )
}
