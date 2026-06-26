import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { generatePayroll, getPayrollPeriod, getPayrolls, getPayrollSummary } from '../api/payrollApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, LoadingState, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters'
import { hasPermission } from '../utils/permissions'

const STATUS_BADGE = {
  open: 'bg-green-100 text-green-700',
  processing: 'bg-blue-100 text-blue-700',
  closed: 'bg-gray-200 text-gray-700',
  paid: 'bg-emerald-100 text-emerald-700',
  draft: 'bg-gray-100 text-gray-700',
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700'
}

export default function PayrollSummaryPage() {
  const { periodId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canCalculate = hasPermission(user, 'payroll.calculate')

  const [period, setPeriod] = useState(null)
  const [summary, setSummary] = useState([])
  const [payrollRecords, setPayrollRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadPeriod() {
    const res = await getPayrollPeriod(periodId)
    setPeriod(res.data)
    return res.data
  }

  async function loadSummary() {
    const res = await getPayrollSummary(periodId)
    setSummary(res.data || [])
    return res.data || []
  }

  async function loadPayrollRecords() {
    const res = await getPayrolls({ period_id: Number(periodId), limit: 100 })
    setPayrollRecords(res.data || [])
    return res.data || []
  }

  async function loadPage() {
    setLoading(true)
    setError(null)
    try {
      await Promise.all([loadPeriod(), loadSummary(), loadPayrollRecords()])
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPage()
  }, [periodId])

  async function handleRefreshSummary() {
    setSummaryLoading(true)
    setError(null)
    try {
      await Promise.all([loadPeriod(), loadSummary(), loadPayrollRecords()])
      showToast('success', t('payrollSummary.success.refreshed'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSummaryLoading(false)
    }
  }

  async function handleGeneratePayroll() {
    if (!period || period.status !== 'open') return
    const ok = window.confirm(t('payrollSummary.confirm.generate', { period: `${period.month}/${period.year}` }))
    if (!ok) return

    setGenerating(true)
    try {
      const res = await generatePayroll(periodId)
      if (Array.isArray(res.data?.summary)) {
        setSummary(res.data.summary)
      } else {
        await loadSummary()
      }
      await Promise.all([loadPeriod(), loadPayrollRecords()])
      showToast('success', res.data?.message || t('payrollSummary.success.generated'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <LoadingState message={t('payrollSummary.loading.page')} />
    )
  }

  return (
    <div className="p-8 space-y-6">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />

      <div className="flex flex-col gap-4">
        <PageHeader
          title={t('payrollSummary.title')}
          subtitle={period ? `${t('payrollSummary.period')} ${period.month}/${period.year}` : undefined}
          backAction={(
            <Button variant="secondary" onClick={() => navigate('/payroll/periods')}>
              {t('payrollSummary.backToPeriods')}
            </Button>
          )}
          actions={(
            <>
            <Button
              onClick={handleRefreshSummary}
              loading={summaryLoading}
              disabled={generating}
            >
              {summaryLoading ? t('payrollSummary.refreshing') : t('payrollSummary.refresh')}
            </Button>
            {canCalculate && period?.status === 'open' && (
              <Button
                variant="secondary"
                onClick={handleGeneratePayroll}
                loading={generating}
                disabled={summaryLoading}
              >
                {generating ? t('payrollSummary.generating') : t('payrollSummary.generatePayroll')}
              </Button>
            )}
            </>
          )}
        />

        {error && (
          <ErrorState title={t('payrollSummary.errors.loadFailed')} message={error} />
        )}
      </div>

      {period && (
        <Card className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.monthYear')}</div>
              <div className="text-sm font-medium text-gray-900">{period.month}/{period.year}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.startDate')}</div>
              <div className="text-sm font-medium text-gray-900">{formatDate(period.start_date, language)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.endDate')}</div>
              <div className="text-sm font-medium text-gray-900">{formatDate(period.end_date, language)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.status')}</div>
              <span className={`inline-flex text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[period.status] || 'bg-gray-100 text-gray-600'}`}>
                {translateStatus(t, period.status)}
              </span>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.totalDriversPaid')}</div>
              <div className="text-sm font-medium text-gray-900">{formatNumber(period.total_drivers_paid ?? 0, language)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.closedAt')}</div>
              <div className="text-sm font-medium text-gray-900">{formatDate(period.closed_at, language)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('payrollSummary.periodFields.closedBy')}</div>
              <div className="text-sm font-medium text-gray-900">{period.closed_by ?? '-'}</div>
            </div>
          </div>
        </Card>
      )}

      <TableShell>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.driverCode')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.fullName')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.baseSalary')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.overtimePay')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.allowanceTotal')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.bonusTotal')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.penaltyTotal')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.insuranceAmount')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.taxAmount')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.grossSalary')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.netSalary')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.payrollStatus')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.approvedAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.approvedBy')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(summaryLoading || generating) && (
                <tr>
                  <td colSpan="14" className="p-6 text-center text-gray-500">
                    {generating ? t('payrollSummary.loading.generating') : t('payrollSummary.loading.summary')}
                  </td>
                </tr>
              )}

              {!summaryLoading && !generating && summary.map((row, index) => (
                <tr key={`${row.driver_code}-${index}`} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{row.driver_code}</td>
                  <td className="p-3 text-sm font-medium text-gray-900">{row.full_name}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.base_salary, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.overtime_pay, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.allowance_total, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.bonus_total, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.penalty_total, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.insurance_amount, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.tax_amount, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(row.gross_salary, language)}</td>
                  <td className="p-3 text-sm text-right font-medium">{formatCurrency(row.net_salary, language)}</td>
                  <td className="p-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[row.payroll_status] || 'bg-gray-100 text-gray-700'}`}>
                      {translateStatus(t, row.payroll_status)}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(row.approved_at, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{row.approved_by_name || '-'}</td>
                </tr>
              ))}

              {!summaryLoading && !generating && summary.length === 0 && (
                <tr>
                  <td colSpan="14" className="p-6 text-center text-gray-500">
                    {t('payrollSummary.noSummaryData')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>

      <TableShell title={t('payrollSummary.sections.records')}>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.id')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.driverId')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.baseSalary')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.grossSalary')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.netSalary')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.status')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.approvedAt')}</th>
                <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.paidAt')}</th>
                <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollSummary.columns.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(summaryLoading || generating) && (
                <tr>
                  <td colSpan="9" className="p-6 text-center text-gray-500">
                    {t('payrollSummary.loading.records')}
                  </td>
                </tr>
              )}

              {!summaryLoading && !generating && payrollRecords.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-mono text-gray-700">{record.id}</td>
                  <td className="p-3 text-sm text-gray-700">{record.driver_id}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(record.base_salary, language)}</td>
                  <td className="p-3 text-sm text-right">{formatCurrency(record.gross_salary, language)}</td>
                  <td className="p-3 text-sm text-right font-medium">{formatCurrency(record.net_salary, language)}</td>
                  <td className="p-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded-full ${STATUS_BADGE[record.status] || 'bg-gray-100 text-gray-700'}`}>
                      {translateStatus(t, record.status)}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.approved_at, language)}</td>
                  <td className="p-3 text-sm text-gray-600">{formatDate(record.paid_at, language)}</td>
                  <td className="p-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/payrolls/${record.id}`)}
                      className="text-purple-700 hover:bg-purple-50 hover:text-purple-800"
                    >
                      {t('payrollSummary.columns.openDetail')}
                    </Button>
                  </td>
                </tr>
              ))}

              {!summaryLoading && !generating && payrollRecords.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-6 text-center text-gray-500">
                    {t('payrollSummary.noRecords')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
      </TableShell>
    </div>
  )
}
