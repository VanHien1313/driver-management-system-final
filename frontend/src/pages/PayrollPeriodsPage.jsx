import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  closePayrollPeriod,
  createPayrollPeriod,
  deletePayrollPeriod,
  generatePayroll,
  getPayrollPeriods,
  getPayrollSummary,
  updatePayrollPeriod
} from '../api/payrollApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters'
import { getDefaultAuthorizedPath, hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = ['', 'open', 'processing', 'closed', 'paid']

const PERIOD_STATUSES = ['open', 'processing', 'closed', 'paid']

const STATUS_BADGE = {
  open: 'bg-green-100 text-green-700',
  processing: 'bg-blue-100 text-blue-700',
  closed: 'bg-gray-200 text-gray-700',
  paid: 'bg-emerald-100 text-emerald-700'
}

const EMPTY_FORM = {
  month: '',
  year: '',
  start_date: '',
  end_date: '',
  status: 'open'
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

function toPeriodForm(period) {
  return {
    month: period.month?.toString() ?? '',
    year: period.year?.toString() ?? '',
    start_date: period.start_date ?? '',
    end_date: period.end_date ?? '',
    status: period.status ?? 'open'
  }
}

export default function PayrollPeriodsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canCreatePeriod = hasPermission(user, 'payroll.create')
  const canApprove = hasPermission(user, 'payroll.approve')
  const canCalculate = hasPermission(user, 'payroll.calculate')
  const homePath = getDefaultAuthorizedPath(user)
  const [periods, setPeriods] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({ month: '', year: '', status: '' })
  const [appliedFilters, setAppliedFilters] = useState({ month: '', year: '', status: '' })
  const [skip, setSkip] = useState(0)
  const [limit] = useState(20)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const [actionLoadingId, setActionLoadingId] = useState(null)
  const [summaryModal, setSummaryModal] = useState({ open: false, period: null, rows: [], loading: false })

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadPeriods(nextSkip = skip) {
    setLoading(true)
    setError(null)
    const params = {
      skip: nextSkip,
      limit
    }
    if (appliedFilters.month) params.month = Number(appliedFilters.month)
    if (appliedFilters.year) params.year = Number(appliedFilters.year)
    if (appliedFilters.status) params.status = appliedFilters.status

    try {
      const res = await getPayrollPeriods(params)
      setPeriods(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPeriods(skip)
  }, [appliedFilters, skip])

  const totalLabel = useMemo(() => (skip + periods.length).toString(), [skip, periods.length])

  function handleSearch() {
    setSkip(0)
    setAppliedFilters(filters)
  }

  function handleReset() {
    const empty = { month: '', year: '', status: '' }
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

  function openEdit(period) {
    setEditing(period)
    setForm(toPeriodForm(period))
    setFormErrors({})
    setModalOpen(true)
  }

  function closeModal() {
    if (submitting) return
    setModalOpen(false)
  }

  function validateForm() {
    const errors = {}
    const month = Number(form.month)
    const year = Number(form.year)

    if (!Number.isInteger(month) || month < 1 || month > 12) {
      errors.month = t('payrollPeriods.errors.invalidMonth')
    }
    if (!Number.isInteger(year) || year < 2020) {
      errors.year = t('payrollPeriods.errors.invalidYear')
    }
    if (!form.start_date) errors.start_date = t('payrollPeriods.errors.startDateRequired')
    if (!form.end_date) errors.end_date = t('payrollPeriods.errors.endDateRequired')
    if (form.start_date && form.end_date && form.end_date <= form.start_date) {
      errors.end_date = t('payrollPeriods.errors.invalidDateRange')
    }
    if (!PERIOD_STATUSES.includes(form.status)) {
      errors.status = t('payrollPeriods.errors.invalidStatus')
    }

    return errors
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errors = validateForm()
    if (Object.keys(errors).length) {
      setFormErrors(errors)
      return
    }

    const payload = {
      month: Number(form.month),
      year: Number(form.year),
      start_date: form.start_date,
      end_date: form.end_date,
      status: form.status || 'open'
    }

    setSubmitting(true)
    try {
      if (editing) {
        await updatePayrollPeriod(editing.id, payload)
      } else {
        await createPayrollPeriod(payload)
      }
      setModalOpen(false)
      await loadPeriods(0)
      setSkip(0)
      showToast('success', editing ? t('payrollPeriods.success.updated') : t('payrollPeriods.success.created'))
    } catch (err) {
      const fieldErrors = parseValidationErrors(err)
      if (fieldErrors) setFormErrors(fieldErrors)
      showToast('error', getErrorMessage(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(period) {
    if (period.status !== 'open') return
    const ok = window.confirm(t('payrollPeriods.confirm.delete', { period: `${period.month}/${period.year}` }))
    if (!ok) return

    setActionLoadingId(period.id)
    try {
      await deletePayrollPeriod(period.id)
      await loadPeriods(skip)
      showToast('success', t('payrollPeriods.success.deleted'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleClose(period) {
    if (period.status !== 'open') return
    const ok = window.confirm(t('payrollPeriods.confirm.close', { period: `${period.month}/${period.year}` }))
    if (!ok) return

    setActionLoadingId(period.id)
    try {
      await closePayrollPeriod(period.id)
      await loadPeriods(skip)
      showToast('success', t('payrollPeriods.success.closed'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleGenerate(period) {
    if (period.status !== 'open') return
    const ok = window.confirm(t('payrollPeriods.confirm.generate', { period: `${period.month}/${period.year}` }))
    if (!ok) return

    setActionLoadingId(period.id)
    try {
      const res = await generatePayroll(period.id)
      showToast('success', res.data?.message || t('payrollPeriods.success.generated'))
      setSummaryModal({
        open: true,
        period,
        rows: res.data?.summary || [],
        loading: false
      })
      await loadPeriods(skip)
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleViewSummary(period) {
    setSummaryModal({ open: true, period, rows: [], loading: true })
    try {
      const res = await getPayrollSummary(period.id)
      setSummaryModal({ open: true, period, rows: res.data || [], loading: false })
    } catch (err) {
      setSummaryModal({ open: false, period: null, rows: [], loading: false })
      showToast('error', getErrorMessage(err, t))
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
          title={t('payrollPeriods.title')}
          backAction={(
            <Button variant="secondary" onClick={() => navigate(homePath)}>
              {t('payrollPeriods.home')}
            </Button>
          )}
          actions={canCreatePeriod && (
            <Button onClick={openCreate}>
              {t('payrollPeriods.createPeriod')}
            </Button>
          )}
        />

        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="number"
              min="1"
              max="12"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder={t('payrollPeriods.filters.month')}
              value={filters.month}
              onChange={(e) => setFilters({ ...filters, month: e.target.value })}
            />
            <input
              type="number"
              min="2020"
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder={t('payrollPeriods.filters.year')}
              value={filters.year}
              onChange={(e) => setFilters({ ...filters, year: e.target.value })}
            />
            <select
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status ? translateStatus(t, status) : t('payrollPeriods.filters.allStatuses')}</option>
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
          <ErrorState title={t('payrollPeriods.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.period')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.startDate')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.endDate')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.status')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.totalDriversPaid')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.closedAt')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.closedBy')}</th>
              <th className="text-right p-4 text-sm font-medium text-gray-600">{t('payrollPeriods.columns.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr>
                <td colSpan="8" className="p-6 text-center text-gray-500">{t('payrollPeriods.loading')}</td>
              </tr>
            )}

            {!loading && periods.map((period) => {
              const isOpen = period.status === 'open'
              const isBusy = actionLoadingId === period.id
              return (
                <tr key={period.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 font-medium text-gray-900">{period.month}/{period.year}</td>
                  <td className="p-4 text-sm text-gray-600">{formatDate(period.start_date, language)}</td>
                  <td className="p-4 text-sm text-gray-600">{formatDate(period.end_date, language)}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[period.status] || 'bg-gray-100 text-gray-600'}`}>
                      {translateStatus(t, period.status)}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{formatNumber(period.total_drivers_paid ?? 0, language)}</td>
                  <td className="p-4 text-sm text-gray-600">{formatDate(period.closed_at, language)}</td>
                  <td className="p-4 text-sm text-gray-600">{period.closed_by ?? '-'}</td>
                  <td className="p-4 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {canCreatePeriod && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(period)}
                          className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                        >
                          {t('common.edit')}
                        </Button>
                      )}
                      {isOpen && (
                        <>
                          {canCreatePeriod && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(period)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                              {t('common.delete')}
                            </Button>
                          )}
                          {canApprove && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleClose(period)}
                              className="text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                            >
                              {t('payrollPeriods.closePeriod')}
                            </Button>
                          )}
                          {canCalculate && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleGenerate(period)}
                              className="text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              {t('payrollPeriods.generatePayroll')}
                            </Button>
                          )}
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleViewSummary(period)}
                        className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        {t('payrollPeriods.viewSummary')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => navigate(`/payroll/periods/${period.id}`)}
                        className="text-purple-700 hover:bg-purple-50 hover:text-purple-800"
                      >
                        {t('payrollPeriods.openSummary')}
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}

            {!loading && periods.length === 0 && (
              <tr>
                <td colSpan="8" className="p-6 text-center text-gray-500">{t('payrollPeriods.noData')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('payrollPeriods.showing', { count: totalLabel })}</span>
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
            disabled={periods.length < limit || loading}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={modalOpen}
        title={editing ? t('payrollPeriods.editPeriod') : t('payrollPeriods.createPeriod')}
        onClose={closeModal}
        closeLabel={t('common.close')}
        maxWidth="max-w-xl"
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('payrollPeriods.form.month')} required error={formErrors.month}>
                <input
                  type="number"
                  min="1"
                  max="12"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.month}
                  onChange={(e) => setForm({ ...form, month: e.target.value })}
                />
              </FormField>

              <FormField label={t('payrollPeriods.form.year')} required error={formErrors.year}>
                <input
                  type="number"
                  min="2020"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                />
              </FormField>

              <FormField label={t('payrollPeriods.form.startDate')} required error={formErrors.start_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('payrollPeriods.form.endDate')} required error={formErrors.end_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('payrollPeriods.form.status')} error={formErrors.status} className="md:col-span-2">
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {PERIOD_STATUSES.map((status) => (
                    <option key={status} value={status}>{translateStatus(t, status)}</option>
                  ))}
                </select>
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

      {summaryModal.open && (
        <ModalShell
          open={summaryModal.open}
          title={t('payrollPeriods.summaryModal.title')}
          subtitle={`${t('payrollPeriods.summaryModal.period')} ${summaryModal.period?.month}/${summaryModal.period?.year}`}
          onClose={() => setSummaryModal({ open: false, period: null, rows: [], loading: false })}
          closeLabel={t('common.close')}
          maxWidth="max-w-6xl"
        >

            <div className="border border-gray-200 rounded-xl overflow-auto max-h-[70vh]">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.driverCode')}</th>
                    <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.fullName')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.baseSalary')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.overtimePay')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.penaltyTotal')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.insurance')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.grossSalary')}</th>
                    <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.netSalary')}</th>
                    <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollPeriods.summaryModal.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {summaryModal.loading && (
                    <tr>
                      <td colSpan="9" className="p-6 text-center text-gray-500">{t('payrollPeriods.summaryModal.loading')}</td>
                    </tr>
                  )}
                  {!summaryModal.loading && summaryModal.rows.map((row, index) => (
                    <tr key={`${row.driver_code}-${index}`} className="hover:bg-gray-50">
                      <td className="p-3 text-sm font-mono text-gray-700">{row.driver_code}</td>
                      <td className="p-3 text-sm font-medium text-gray-900">{row.full_name}</td>
                      <td className="p-3 text-sm text-right">{formatCurrency(row.base_salary, language)}</td>
                      <td className="p-3 text-sm text-right">{formatCurrency(row.overtime_pay, language)}</td>
                      <td className="p-3 text-sm text-right">{formatCurrency(row.penalty_total, language)}</td>
                      <td className="p-3 text-sm text-right">{formatCurrency(row.insurance_amount, language)}</td>
                      <td className="p-3 text-sm text-right">{formatCurrency(row.gross_salary, language)}</td>
                      <td className="p-3 text-sm text-right font-medium">{formatCurrency(row.net_salary, language)}</td>
                      <td className="p-3 text-sm">
                        <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                          {translateStatus(t, row.payroll_status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!summaryModal.loading && summaryModal.rows.length === 0 && (
                    <tr>
                      <td colSpan="9" className="p-6 text-center text-gray-500">{t('payrollPeriods.summaryModal.noData')}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        </ModalShell>
      )}
    </div>
  )
}
