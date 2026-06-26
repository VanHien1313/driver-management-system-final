import { useEffect, useState } from 'react'
import {
  approveProfileUpdateRequest,
  getProfileUpdateRequestDetail,
  getProfileUpdateRequests,
  rejectProfileUpdateRequest
} from '../api/driverProfileUpdateApi'
import Toast from '../components/Toast'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  ModalShell,
  PageHeader,
  TableShell
} from '../components/ui'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorCode, getErrorMessage } from '../utils/errorMessages'
import { formatDateTime } from '../utils/formatters'

const LIMIT = 20

const STATUS_CLASSES = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-700'
}

export default function DriverProfileUpdateRequestsPage() {
  const { language, t } = useI18n()
  const [data, setData] = useState([])
  const [meta, setMeta] = useState({ skip: 0, limit: LIMIT, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({
    status: '',
    from_date: '',
    to_date: '',
    search: ''
  })
  const [appliedFilters, setAppliedFilters] = useState({ ...filters })

  const [toast, setToast] = useState(null)

  // Detail Modal
  const [selectedRequestId, setSelectedRequestId] = useState(null)
  const [detailData, setDetailData] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(null)

  // Approve flow
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [approveNote, setApproveNote] = useState('')
  const [approving, setApproving] = useState(false)

  // Reject flow
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)

  // Stale Data
  const [staleDataOpen, setStaleDataOpen] = useState(false)

  useEffect(() => {
    loadData(0, appliedFilters)
  }, [appliedFilters])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  async function loadData(skip, currentFilters) {
    setLoading(true)
    setError(null)
    try {
      const params = {
        skip,
        limit: LIMIT,
        ...currentFilters
      }
      Object.keys(params).forEach(key => {
        if (!params[key]) delete params[key]
      })

      const response = await getProfileUpdateRequests(params)
      setData(response.data || [])
      setMeta(response.meta || { skip: 0, limit: LIMIT, total: 0 })
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  function handleFilterChange(key, value) {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  function applyFilters(e) {
    if (e) e.preventDefault()
    setAppliedFilters({ ...filters })
  }

  function handlePageChange(newSkip) {
    loadData(newSkip, appliedFilters)
  }

  async function handleViewDetail(id) {
    setSelectedRequestId(id)
    setDetailLoading(true)
    setDetailError(null)
    setDetailData(null)
    
    // reset flows
    setApproveModalOpen(false)
    setRejectModalOpen(false)
    setApproveNote('')
    setRejectReason('')
    setStaleDataOpen(false)

    try {
      const res = await getProfileUpdateRequestDetail(id)
      setDetailData(res.data)
    } catch (err) {
      setDetailError(getErrorMessage(err, t))
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDetailModal() {
    setSelectedRequestId(null)
    setDetailData(null)
  }

  function openApproveModal() {
    setApproveNote('')
    setApproveModalOpen(true)
  }

  function openRejectModal() {
    setRejectReason('')
    setRejectModalOpen(true)
  }

  async function handleApprove(e) {
    if (e) e.preventDefault()
    setApproving(true)
    try {
      await approveProfileUpdateRequest(selectedRequestId, { response_note: approveNote })
      showToast('success', t('managementProfileUpdates.success.approved'))
      setApproveModalOpen(false)
      loadData(meta.skip, appliedFilters)
      handleViewDetail(selectedRequestId)
    } catch (err) {
      handleActionError(err)
    } finally {
      setApproving(false)
    }
  }

  async function handleReject(e) {
    if (e) e.preventDefault()
    if (!rejectReason.trim()) return
    setRejecting(true)
    try {
      await rejectProfileUpdateRequest(selectedRequestId, { response_note: rejectReason })
      showToast('success', t('managementProfileUpdates.success.rejected'))
      setRejectModalOpen(false)
      loadData(meta.skip, appliedFilters)
      handleViewDetail(selectedRequestId)
    } catch (err) {
      handleActionError(err)
    } finally {
      setRejecting(false)
    }
  }

  function handleActionError(err) {
    const code = getErrorCode(err)
    if (code === 'PROFILE_UPDATE_STALE_DATA') {
      setStaleDataOpen(true)
      setApproveModalOpen(false)
      setRejectModalOpen(false)
    } else {
      let customMsg
      if (code === 'PROFILE_UPDATE_REQUEST_NOT_FOUND') customMsg = t('managementProfileUpdates.errors.notFound')
      else if (code === 'PROFILE_UPDATE_NOT_PENDING') customMsg = t('managementProfileUpdates.errors.notPending')
      
      showToast('error', customMsg || getErrorMessage(err, t))
    }
  }

  const columns = [
    { key: 'id', label: t('managementProfileUpdates.columns.requestId') },
    {
      key: 'driver',
      label: t('managementProfileUpdates.columns.driver'),
      render: (_, row) => row.driver?.users?.full_name || '-'
    },
    {
      key: 'driver_code',
      label: t('managementProfileUpdates.columns.driverCode'),
      render: (_, row) => row.driver?.driver_code || '-'
    },
    {
      key: 'created_at',
      label: t('managementProfileUpdates.columns.submittedAt'),
      render: (v) => formatDateTime(v, language)
    },
    {
      key: 'status',
      label: t('managementProfileUpdates.columns.status'),
      render: (v) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium \${STATUS_CLASSES[v] || 'bg-gray-100 text-gray-800'}`}>
          {translateStatus(t, v)}
        </span>
      )
    },
    {
      key: 'updated_at',
      label: t('managementProfileUpdates.columns.updatedAt'),
      render: (v) => formatDateTime(v, language)
    }
  ]

  function renderRowActions(row) {
    return (
      <Button size="sm" variant="secondary" onClick={() => handleViewDetail(row.id)}>
        {t('managementProfileUpdates.actions.viewDetail')}
      </Button>
    )
  }

  function renderFieldLabel(key) {
    const camel = key.replace(/_([a-z])/g, g => g[1].toUpperCase())
    return t(`driverPortal.fields.\${camel}`) !== `driverPortal.fields.\${camel}`
      ? t(`driverPortal.fields.\${camel}`)
      : key
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <PageHeader
        title={t('managementProfileUpdates.title')}
        subtitle={t('managementProfileUpdates.subtitle')}
      />

      <Card className="p-4 shadow-sm">
        <form onSubmit={applyFilters} className="flex flex-col sm:flex-row flex-wrap items-end gap-4">
          <FormField label={t('managementProfileUpdates.filters.searchPlaceholder')} className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder={t('managementProfileUpdates.filters.searchPlaceholder')}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </FormField>
          
          <FormField label={t('managementProfileUpdates.filters.status')} className="w-full sm:w-48">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('managementProfileUpdates.filters.allStatuses')}</option>
              {['pending', 'approved', 'rejected', 'cancelled'].map(st => (
                <option key={st} value={st}>{translateStatus(t, st)}</option>
              ))}
            </select>
          </FormField>

          <FormField label={t('managementProfileUpdates.filters.dateFrom')} className="w-full sm:w-40">
            <input
              type="date"
              value={filters.from_date}
              onChange={(e) => handleFilterChange('from_date', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </FormField>

          <FormField label={t('managementProfileUpdates.filters.dateTo')} className="w-full sm:w-40">
            <input
              type="date"
              value={filters.to_date}
              onChange={(e) => handleFilterChange('to_date', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </FormField>

          <div className="w-full sm:w-auto">
            <Button type="submit" variant="primary" className="w-full sm:w-auto">
              {t('driverPortal.refresh')}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden shadow-sm">
        {loading && !data.length ? (
          <div className="p-8"><LoadingState message={t('driverPortal.loading.data')} /></div>
        ) : error ? (
          <div className="p-8"><ErrorState title={t('common.error')} message={error} /></div>
        ) : data.length === 0 ? (
          <EmptyState message={t('managementProfileUpdates.errors.notFound')} />
        ) : (
          <TableShell
            columns={columns}
            data={data}
            keyExtractor={(row) => row.id}
            renderRowActions={renderRowActions}
            skip={meta.skip}
            limit={meta.limit}
            total={meta.total}
            onPageChange={handlePageChange}
          />
        )}
      </Card>

      {/* DETAIL MODAL */}
      <ModalShell
        open={selectedRequestId !== null}
        onClose={closeDetailModal}
        title={t('managementProfileUpdates.detail.title')}
        maxWidth="max-w-4xl"
      >
        {detailLoading && <LoadingState message={t('driverPortal.loading.data')} />}
        {!detailLoading && detailError && <ErrorState title={t('common.error')} message={detailError} />}
        {!detailLoading && detailData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card title={t('managementProfileUpdates.detail.driverInformation')} className="p-4 bg-gray-50 shadow-none">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">{t('managementProfileUpdates.columns.driver')}</span>
                    <span className="font-medium">{detailData.driver?.users?.full_name}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">{t('managementProfileUpdates.columns.driverCode')}</span>
                    <span className="font-medium">{detailData.driver?.driver_code}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">{t('managementProfileUpdates.detail.submittedTime')}</span>
                    <span className="font-medium">{formatDateTime(detailData.created_at, language)}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 pb-2">
                    <span className="text-gray-500">{t('managementProfileUpdates.detail.status')}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium \${STATUS_CLASSES[detailData.status] || 'bg-gray-100'}`}>
                      {translateStatus(t, detailData.status)}
                    </span>
                  </div>
                  {detailData.status !== 'pending' && detailData.status !== 'cancelled' && (
                    <div className="flex justify-between border-b border-gray-200 pb-2">
                      <span className="text-gray-500">{t('managementProfileUpdates.detail.respondedTime')}</span>
                      <span className="font-medium">{formatDateTime(detailData.updated_at, language)}</span>
                    </div>
                  )}
                  {detailData.response_note && (
                    <div className="pt-2">
                      <span className="block text-gray-500 mb-1">{t('managementProfileUpdates.detail.responseNote')}</span>
                      <p className="bg-white p-2 rounded border border-gray-200 text-gray-700 whitespace-pre-wrap">{detailData.response_note}</p>
                    </div>
                  )}
                </div>
              </Card>

              <Card title={t('managementProfileUpdates.detail.requestedChanges')} className="p-0 bg-gray-50 shadow-none border-blue-200 border-2 overflow-hidden">
                <div className="divide-y divide-gray-200 text-sm">
                  {Object.entries(detailData.request_note?.requested_changes || {}).map(([k, newV]) => {
                    const oldV = detailData.request_note?.current_values?.[k]
                    return (
                      <div key={k} className="p-3">
                        <div className="font-medium text-gray-900 mb-2">{renderFieldLabel(k)}</div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 p-2 rounded text-gray-500 line-through truncate" title={oldV || '-'}>
                            {oldV || '-'}
                          </div>
                          <span className="text-gray-400">→</span>
                          <div className="flex-1 bg-green-50 text-green-700 p-2 rounded border border-green-200 truncate font-medium" title={newV || '-'}>
                            {newV || '-'}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>

            {detailData.status === 'pending' && (
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button variant="danger" onClick={openRejectModal}>
                  {t('managementProfileUpdates.actions.reject')}
                </Button>
                <Button variant="primary" onClick={openApproveModal}>
                  {t('managementProfileUpdates.actions.approve')}
                </Button>
              </div>
            )}
          </div>
        )}
      </ModalShell>

      {/* APPROVE MODAL */}
      <ModalShell
        open={approveModalOpen}
        onClose={() => setApproveModalOpen(false)}
        title={t('managementProfileUpdates.approveModal.title')}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleApprove} className="space-y-4">
          <p className="text-gray-700">{t('managementProfileUpdates.approveModal.confirmMessage')}</p>
          <FormField label={t('managementProfileUpdates.approveModal.responseNote')}>
            <textarea
              value={approveNote}
              onChange={(e) => setApproveNote(e.target.value)}
              placeholder={t('managementProfileUpdates.approveModal.responseNotePlaceholder')}
              className="w-full border border-gray-300 rounded-lg p-2 h-24 focus:ring-2 focus:ring-blue-500"
            />
          </FormField>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setApproveModalOpen(false)} disabled={approving}>
              {t('managementProfileUpdates.approveModal.cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={approving}>
              {approving ? t('managementProfileUpdates.approveModal.submitting') : t('managementProfileUpdates.approveModal.submit')}
            </Button>
          </div>
        </form>
      </ModalShell>

      {/* REJECT MODAL */}
      <ModalShell
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={t('managementProfileUpdates.rejectModal.title')}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <FormField label={t('managementProfileUpdates.rejectModal.reason')}>
            <textarea
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t('managementProfileUpdates.rejectModal.reasonPlaceholder')}
              className="w-full border border-gray-300 rounded-lg p-2 h-24 focus:ring-2 focus:ring-blue-500"
            />
          </FormField>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setRejectModalOpen(false)} disabled={rejecting}>
              {t('managementProfileUpdates.rejectModal.cancel')}
            </Button>
            <Button type="submit" variant="danger" loading={rejecting} disabled={!rejectReason.trim()}>
              {rejecting ? t('managementProfileUpdates.rejectModal.submitting') : t('managementProfileUpdates.rejectModal.submit')}
            </Button>
          </div>
        </form>
      </ModalShell>

      {/* STALE DATA ALERT */}
      <ModalShell
        open={staleDataOpen}
        onClose={() => setStaleDataOpen(false)}
        title={t('managementProfileUpdates.staleDataAlert.title')}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100">
            <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-sm text-gray-500">{t('managementProfileUpdates.staleDataAlert.message')}</p>
          <Button variant="primary" className="w-full" onClick={() => {
            setStaleDataOpen(false)
            handleViewDetail(selectedRequestId)
          }}>
            {t('managementProfileUpdates.staleDataAlert.ok')}
          </Button>
        </div>
      </ModalShell>
    </div>
  )
}
