import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  approvePayroll,
  getPayroll,
  getPayrollAudit,
  getPayrollItems,
  markPayrollPaid,
  rejectPayroll
} from '../api/payrollApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, LoadingState, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters'
import { hasPermission } from '../utils/permissions'

const STATUS_BADGE = {
  draft: 'bg-gray-100 text-gray-700',
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700'
}

function InfoItem({ label, value }) {
  return (
    <div>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-sm font-medium text-gray-900">{value}</div>
    </div>
  )
}

export default function PayrollDetailPage() {
  const { payrollId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canApprove = hasPermission(user, 'payroll.approve')
  const canPay = hasPermission(user, 'payroll.pay')

  const [payroll, setPayroll] = useState(null)
  const [items, setItems] = useState([])
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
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

  async function loadPayroll() {
    const res = await getPayroll(payrollId)
    setPayroll(res.data)
    return res.data
  }

  async function loadAudit() {
    const res = await getPayrollAudit(payrollId)
    setAudit(res.data || [])
    return res.data || []
  }

  async function loadPage() {
    setLoading(true)
    setError(null)
    try {
      const [payrollRes, itemsRes, auditRes] = await Promise.all([
        getPayroll(payrollId),
        getPayrollItems(payrollId),
        getPayrollAudit(payrollId)
      ])
      setPayroll(payrollRes.data)
      setItems(itemsRes.data || [])
      setAudit(auditRes.data || [])
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPage()
  }, [payrollId])

  async function refreshAfterAction(message) {
    await Promise.all([loadPayroll(), loadAudit()])
    showToast('success', message)
  }

  async function handleApprove() {
    const note = window.prompt(t('payrollDetail.prompts.approveNote'), '')
    if (note === null) return

    setActionLoading(true)
    try {
      const payload = note.trim() ? { note: note.trim() } : {}
      await approvePayroll(payrollId, payload)
      await refreshAfterAction(t('payrollDetail.success.approved'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoading(false)
    }
  }

  async function handleReject() {
    const reason = window.prompt(t('payrollDetail.prompts.rejectReason'), '')
    if (reason === null) return

    setActionLoading(true)
    try {
      const payload = reason.trim() ? { reason: reason.trim() } : {}
      await rejectPayroll(payrollId, payload)
      await refreshAfterAction(t('payrollDetail.success.rejected'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoading(false)
    }
  }

  async function handleMarkPaid() {
    const paidAt = window.prompt(t('payrollDetail.prompts.paidDate'), '')
    if (paidAt === null) return

    setActionLoading(true)
    try {
      const payload = paidAt.trim() ? { paid_at: paidAt.trim() } : {}
      await markPayrollPaid(payrollId, payload)
      await refreshAfterAction(t('payrollDetail.success.paid'))
    } catch (err) {
      showToast('error', getErrorMessage(err, t))
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <LoadingState message={t('payrollDetail.loading')} />
    )
  }

  const canApproveOrReject = canApprove && (payroll?.status === 'draft' || payroll?.status === 'pending')
  const canMarkPaid = canPay && payroll?.status === 'approved'

  return (
    <div className="p-8 space-y-6">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />

      <PageHeader
        title={t('payrollDetail.title')}
        subtitle={payroll ? t('payrollDetail.payrollNumber', { id: payroll.id }) : undefined}
        backAction={(
          <Button variant="secondary" onClick={() => navigate(-1)}>
            {t('payrollDetail.back')}
          </Button>
        )}
        actions={payroll && (
          <>
            {canApproveOrReject && (
              <>
                <Button
                  onClick={handleApprove}
                  disabled={actionLoading}
                >
                  {t('payrollDetail.actions.approve')}
                </Button>
                <Button
                  variant="danger"
                  onClick={handleReject}
                  disabled={actionLoading}
                >
                  {t('payrollDetail.actions.reject')}
                </Button>
              </>
            )}
            {canMarkPaid && (
              <Button
                variant="success"
                onClick={handleMarkPaid}
                disabled={actionLoading}
              >
                {t('payrollDetail.actions.markPaid')}
              </Button>
            )}
          </>
        )}
      />

      {error && (
        <ErrorState title={t('payrollDetail.errors.loadFailed')} message={error} />
      )}

      {payroll && (
        <Card className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <InfoItem label={t('payrollDetail.fields.id')} value={payroll.id} />
            <InfoItem label={t('payrollDetail.fields.driverId')} value={payroll.driver_id} />
            <InfoItem label={t('payrollDetail.fields.periodId')} value={payroll.period_id} />
            <div>
              <div className="text-xs text-gray-500">{t('payrollDetail.fields.status')}</div>
              <span className={`inline-flex text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[payroll.status] || 'bg-gray-100 text-gray-700'}`}>
                {translateStatus(t, payroll.status)}
              </span>
            </div>
            <InfoItem label={t('payrollDetail.fields.baseSalary')} value={formatCurrency(payroll.base_salary, language)} />
            <InfoItem label={t('payrollDetail.fields.tripCount')} value={formatNumber(payroll.trip_count ?? 0, language)} />
            <InfoItem label={t('payrollDetail.fields.overtimePay')} value={formatCurrency(payroll.overtime_pay, language)} />
            <InfoItem label={t('payrollDetail.fields.allowanceTotal')} value={formatCurrency(payroll.allowance_total, language)} />
            <InfoItem label={t('payrollDetail.fields.bonusTotal')} value={formatCurrency(payroll.bonus_total, language)} />
            <InfoItem label={t('payrollDetail.fields.penaltyTotal')} value={formatCurrency(payroll.penalty_total, language)} />
            <InfoItem label={t('payrollDetail.fields.insuranceAmount')} value={formatCurrency(payroll.insurance_amount, language)} />
            <InfoItem label={t('payrollDetail.fields.taxAmount')} value={formatCurrency(payroll.tax_amount, language)} />
            <InfoItem label={t('payrollDetail.fields.grossSalary')} value={formatCurrency(payroll.gross_salary, language)} />
            <InfoItem label={t('payrollDetail.fields.netSalary')} value={formatCurrency(payroll.net_salary, language)} />
            <InfoItem label={t('payrollDetail.fields.approvedBy')} value={payroll.approved_by ?? '-'} />
            <InfoItem label={t('payrollDetail.fields.approvedAt')} value={formatDate(payroll.approved_at, language)} />
            <InfoItem label={t('payrollDetail.fields.paidAt')} value={formatDate(payroll.paid_at, language)} />
            <InfoItem label={t('payrollDetail.fields.createdAt')} value={formatDate(payroll.created_at, language)} />
            <InfoItem label={t('payrollDetail.fields.updatedAt')} value={formatDate(payroll.updated_at, language)} />
          </div>
        </Card>
      )}

      <TableShell title={t('payrollDetail.sections.items')}>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.itemType')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.description')}</th>
              <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.amount')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.deduction')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.createdAt')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="p-3 text-sm text-gray-900">{item.item_type}</td>
                <td className="p-3 text-sm text-gray-600">{item.description || '-'}</td>
                <td className="p-3 text-sm text-right">{formatCurrency(item.amount, language)}</td>
                <td className="p-3 text-sm text-gray-600">{item.is_deduction ? t('common.yes') : t('common.no')}</td>
                <td className="p-3 text-sm text-gray-600">{formatDate(item.created_at, language)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan="5" className="p-6 text-center text-gray-500">{t('payrollDetail.noItems')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </TableShell>

      <TableShell title={t('payrollDetail.sections.audit')}>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.action')}</th>
              <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.oldNet')}</th>
              <th className="text-right p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.newNet')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.changedBy')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.note')}</th>
              <th className="text-left p-3 text-xs font-medium text-gray-600">{t('payrollDetail.columns.createdAt')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {audit.map((record) => (
              <tr key={record.id} className="hover:bg-gray-50">
                <td className="p-3 text-sm text-gray-900">{record.action}</td>
                <td className="p-3 text-sm text-right">{formatCurrency(record.old_net, language)}</td>
                <td className="p-3 text-sm text-right">{formatCurrency(record.new_net, language)}</td>
                <td className="p-3 text-sm text-gray-600">{record.changed_by ?? '-'}</td>
                <td className="p-3 text-sm text-gray-600">{record.change_note || '-'}</td>
                <td className="p-3 text-sm text-gray-600">{formatDate(record.created_at, language)}</td>
              </tr>
            ))}
            {audit.length === 0 && (
              <tr>
                <td colSpan="6" className="p-6 text-center text-gray-500">{t('payrollDetail.noAudit')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </TableShell>
    </div>
  )
}
