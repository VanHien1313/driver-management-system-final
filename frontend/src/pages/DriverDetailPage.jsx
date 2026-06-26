import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getDriver, linkDriverUser } from '../api/driverApi'
import { getLicenses, createLicense, updateLicense, deleteLicense } from '../api/licenseApi'
import { getHealthRecords, createHealthRecord, updateHealthRecord, deleteHealthRecord } from '../api/healthApi'
import { getContracts, createContract, updateContract, deleteContract } from '../api/contractApi'
import { getUsers } from '../api/userApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, LoadingState, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateContractType, translateHealthResult, translateLicenseStatus, translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatCurrency, formatDate } from '../utils/formatters'
import { hasAllPermissions, hasPermission } from '../utils/permissions'

const STATUS_BADGE = {
  active: 'bg-green-100 text-green-700',
  probation: 'bg-yellow-100 text-yellow-700',
  suspended: 'bg-orange-100 text-orange-700',
  terminated: 'bg-gray-200 text-gray-700'
}

const LICENSE_STATUS_BADGE = {
  valid: 'bg-green-100 text-green-700',
  expired: 'bg-red-100 text-red-700',
  revoked: 'bg-gray-200 text-gray-700'
}

const HEALTH_RESULT_BADGE = {
  pass: 'bg-green-100 text-green-700',
  fail: 'bg-red-100 text-red-700',
  recheck: 'bg-yellow-100 text-yellow-700'
}

const CONTRACT_TYPE_BADGE = {
  probation: 'bg-yellow-100 text-yellow-700',
  definite: 'bg-green-100 text-green-700',
  indefinite: 'bg-green-200 text-green-800'
}

const CONTRACT_STATUS_BADGE = {
  active: 'bg-green-100 text-green-700',
  probation: 'bg-yellow-100 text-yellow-700',
  expired: 'bg-red-100 text-red-700',
  terminated: 'bg-gray-200 text-gray-700'
}

const LICENSE_FORM_EMPTY = {
  license_number: '',
  license_class: 'B1',
  issue_date: '',
  expiry_date: '',
  issuing_authority: '',
  status: 'valid'
}

const HEALTH_FORM_EMPTY = {
  health_cert_code: '',
  hospital_name: '',
  doctor_name: '',
  issue_date: '',
  expiry_date: '',
  result: 'pass',
  note: ''
}

const CONTRACT_FORM_EMPTY = {
  contract_code: '',
  contract_type: 'definite',
  position: '',
  base_salary: '',
  start_date: '',
  end_date: '',
  probation_end_date: '',
  signed_at: '',
  status: 'active'
}

function initials(name) {
  if (!name) return '-'
  return name.trim().charAt(0).toUpperCase()
}

function isExpiringSoon(dateValue) {
  if (!dateValue) return false
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return false
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  return diffDays >= 0 && diffDays <= 30
}

function parseValidationErrors(err) {
  const data = err.response?.data
  const detail = data?.errors || data?.detail
  if (!Array.isArray(detail)) return null
  const fieldErrors = {}
  detail.forEach((item) => {
    const loc = item.loc || []
    const field = item.field || loc[loc.length - 1]
    if (field) fieldErrors[field] = item.message || item.msg || 'Invalid value'
  })
  return fieldErrors
}

export default function DriverDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canUpdate = hasPermission(user, 'driver.update')
  const canDelete = hasPermission(user, 'driver.delete')
  const canLinkAccount = hasAllPermissions(user, ['driver.update', 'user.view'])

  const [driver, setDriver] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [activeTab, setActiveTab] = useState('licenses')
  const [licenses, setLicenses] = useState([])
  const [healthRecords, setHealthRecords] = useState([])
  const [contracts, setContracts] = useState([])
  const [loadedTabs, setLoadedTabs] = useState({ licenses: false, health: false, contracts: false })

  const [licenseModal, setLicenseModal] = useState({ open: false, mode: 'create', data: null })
  const [licenseForm, setLicenseForm] = useState(LICENSE_FORM_EMPTY)
  const [licenseErrors, setLicenseErrors] = useState({})
  const [licenseSaving, setLicenseSaving] = useState(false)

  const [healthModal, setHealthModal] = useState({ open: false, mode: 'create', data: null })
  const [healthForm, setHealthForm] = useState(HEALTH_FORM_EMPTY)
  const [healthErrors, setHealthErrors] = useState({})
  const [healthSaving, setHealthSaving] = useState(false)

  const [contractModal, setContractModal] = useState({ open: false, mode: 'create', data: null })
  const [contractForm, setContractForm] = useState(CONTRACT_FORM_EMPTY)
  const [contractErrors, setContractErrors] = useState({})
  const [contractSaving, setContractSaving] = useState(false)

  const [userModalOpen, setUserModalOpen] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('')
  const [userResults, setUserResults] = useState([])
  const [userLoading, setUserLoading] = useState(false)

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
  }

  useEffect(() => {
    const t = setTimeout(() => setDebouncedUserSearch(userSearch), 400)
    return () => clearTimeout(t)
  }, [userSearch])

  useEffect(() => {
    if (!userModalOpen) return
    setUserLoading(true)
    getUsers(debouncedUserSearch || undefined)
      .then(res => setUserResults(res.data))
      .catch((err) => showToast('error', getErrorMessage(err, t)))
      .finally(() => setUserLoading(false))
  }, [debouncedUserSearch, userModalOpen])

  async function refreshDriver() {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const res = await getDriver(id)
      setDriver(res.data)
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshDriver()
  }, [id])

  useEffect(() => {
    if (!id) return
    if (activeTab === 'licenses' && !loadedTabs.licenses) {
      getLicenses(id)
        .then(res => setLicenses(res.data))
        .catch((err) => setError(getErrorMessage(err, t)))
        .finally(() => setLoadedTabs(prev => ({ ...prev, licenses: true })))
    }
    if (activeTab === 'health' && !loadedTabs.health) {
      getHealthRecords(id)
        .then(res => setHealthRecords(res.data))
        .catch((err) => setError(getErrorMessage(err, t)))
        .finally(() => setLoadedTabs(prev => ({ ...prev, health: true })))
    }
    if (activeTab === 'contracts' && !loadedTabs.contracts) {
      getContracts(id)
        .then(res => setContracts(res.data))
        .catch((err) => setError(getErrorMessage(err, t)))
        .finally(() => setLoadedTabs(prev => ({ ...prev, contracts: true })))
    }
  }, [activeTab, id, loadedTabs])

  const driverInfo = useMemo(() => {
    if (!driver) return []
    return [
      { label: t('driverDetail.fields.phone'), value: driver.phone },
      { label: t('driverDetail.fields.email'), value: driver.email },
      { label: t('driverDetail.fields.citizenId'), value: driver.citizen_id },
      { label: t('driverDetail.fields.gender'), value: driver.gender },
      { label: t('driverDetail.fields.dateOfBirth'), value: formatDate(driver.date_of_birth, language) },
      { label: t('driverDetail.fields.address'), value: driver.address },
      { label: t('driverDetail.fields.hireDate'), value: formatDate(driver.hire_date, language) },
      { label: t('driverDetail.fields.emergencyContact'), value: driver.emergency_contact },
      { label: t('driverDetail.fields.account'), value: driver.user_info?.username }
    ]
  }, [driver, language, t])

  function openLicenseModal(mode, data) {
    setLicenseModal({ open: true, mode, data })
    setLicenseErrors({})
    if (data) {
      setLicenseForm({
        license_number: data.license_number ?? '',
        license_class: data.license_class ?? 'B1',
        issue_date: data.issue_date ?? '',
        expiry_date: data.expiry_date ?? '',
        issuing_authority: data.issuing_authority ?? '',
        status: data.status ?? 'valid'
      })
    } else {
      setLicenseForm(LICENSE_FORM_EMPTY)
    }
  }

  function openHealthModal(mode, data) {
    setHealthModal({ open: true, mode, data })
    setHealthErrors({})
    if (data) {
      setHealthForm({
        health_cert_code: data.health_cert_code ?? '',
        hospital_name: data.hospital_name ?? '',
        doctor_name: data.doctor_name ?? '',
        issue_date: data.issue_date ?? '',
        expiry_date: data.expiry_date ?? '',
        result: data.result ?? 'pass',
        note: data.note ?? ''
      })
    } else {
      setHealthForm(HEALTH_FORM_EMPTY)
    }
  }

  function openContractModal(mode, data) {
    setContractModal({ open: true, mode, data })
    setContractErrors({})
    if (data) {
      setContractForm({
        contract_code: data.contract_code ?? '',
        contract_type: data.contract_type ?? 'definite',
        position: data.position ?? '',
        base_salary: data.base_salary ?? '',
        start_date: data.start_date ?? '',
        end_date: data.end_date ?? '',
        probation_end_date: data.probation_end_date ?? '',
        signed_at: data.signed_at ?? '',
        status: data.status ?? 'active'
      })
    } else {
      setContractForm(CONTRACT_FORM_EMPTY)
    }
  }

  function openUserModal() {
    setUserModalOpen(true)
    setUserSearch('')
    setDebouncedUserSearch('')
    setUserResults([])
  }

  async function handleLinkAccount(userId) {
    try {
      await linkDriverUser(id, userId)
      setUserModalOpen(false)
      await refreshDriver()
      showToast('success', t('driverDetail.success.linked'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  async function handleUnlinkAccount() {
    const ok = window.confirm(t('driverDetail.confirm.unlinkAccount'))
    if (!ok) return
    try {
      await linkDriverUser(id, null)
      await refreshDriver()
      showToast('success', t('driverDetail.success.unlinked'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  async function refreshLicenses() {
    const res = await getLicenses(id)
    setLicenses(res.data)
  }

  async function refreshHealth() {
    const res = await getHealthRecords(id)
    setHealthRecords(res.data)
  }

  async function refreshContracts() {
    const res = await getContracts(id)
    setContracts(res.data)
  }

  async function handleLicenseSubmit(e) {
    e.preventDefault()
    const errors = {}
    if (!licenseForm.license_number) errors.license_number = t('driverDetail.errors.required')
    if (!licenseForm.license_class) errors.license_class = t('driverDetail.errors.required')
    if (!licenseForm.issue_date) errors.issue_date = t('driverDetail.errors.required')
    if (!licenseForm.expiry_date) errors.expiry_date = t('driverDetail.errors.required')
    if (Object.keys(errors).length) {
      setLicenseErrors(errors)
      return
    }

    setLicenseSaving(true)
    const payload = { ...licenseForm }
    if (!payload.issuing_authority) delete payload.issuing_authority
    try {
      if (licenseModal.mode === 'edit') {
        await updateLicense(id, licenseModal.data.id, payload)
      } else {
        await createLicense(id, payload)
      }
      setLicenseModal({ open: false, mode: 'create', data: null })
      await refreshLicenses()
      showToast('success', licenseModal.mode === 'edit' ? t('driverDetail.success.licenseUpdated') : t('driverDetail.success.licenseCreated'))
    } catch (err) {
      const status = err.response?.status
      if (status === 422) {
        const fieldErrors = parseValidationErrors(err)
        if (fieldErrors) setLicenseErrors(fieldErrors)
        return
      }
      if (status === 409) {
        showToast('error', getErrorMessage(err, t))
        return
      }
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    } finally {
      setLicenseSaving(false)
    }
  }

  async function handleHealthSubmit(e) {
    e.preventDefault()
    const errors = {}
    if (!healthForm.health_cert_code) errors.health_cert_code = t('driverDetail.errors.required')
    if (!healthForm.hospital_name) errors.hospital_name = t('driverDetail.errors.required')
    if (!healthForm.issue_date) errors.issue_date = t('driverDetail.errors.required')
    if (!healthForm.expiry_date) errors.expiry_date = t('driverDetail.errors.required')
    if (Object.keys(errors).length) {
      setHealthErrors(errors)
      return
    }

    setHealthSaving(true)
    const payload = { ...healthForm }
    if (!payload.doctor_name) delete payload.doctor_name
    if (!payload.note) delete payload.note
    try {
      if (healthModal.mode === 'edit') {
        await updateHealthRecord(id, healthModal.data.id, payload)
      } else {
        await createHealthRecord(id, payload)
      }
      setHealthModal({ open: false, mode: 'create', data: null })
      await refreshHealth()
      showToast('success', healthModal.mode === 'edit' ? t('driverDetail.success.healthUpdated') : t('driverDetail.success.healthCreated'))
    } catch (err) {
      const status = err.response?.status
      if (status === 422) {
        const fieldErrors = parseValidationErrors(err)
        if (fieldErrors) setHealthErrors(fieldErrors)
        return
      }
      if (status === 409) {
        showToast('error', getErrorMessage(err, t))
        return
      }
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    } finally {
      setHealthSaving(false)
    }
  }

  async function handleContractSubmit(e) {
    e.preventDefault()
    const errors = {}
    if (!contractForm.contract_code) errors.contract_code = t('driverDetail.errors.required')
    if (!contractForm.contract_type) errors.contract_type = t('driverDetail.errors.required')
    if (!contractForm.base_salary) errors.base_salary = t('driverDetail.errors.required')
    if (!contractForm.start_date) errors.start_date = t('driverDetail.errors.required')
    if (Object.keys(errors).length) {
      setContractErrors(errors)
      return
    }

    setContractSaving(true)
    const payload = { ...contractForm }
    if (!payload.position) delete payload.position
    if (!payload.end_date) delete payload.end_date
    if (!payload.probation_end_date) delete payload.probation_end_date
    if (!payload.signed_at) delete payload.signed_at
    try {
      if (contractModal.mode === 'edit') {
        await updateContract(id, contractModal.data.id, payload)
      } else {
        await createContract(id, payload)
      }
      setContractModal({ open: false, mode: 'create', data: null })
      await refreshContracts()
      showToast('success', contractModal.mode === 'edit' ? t('driverDetail.success.contractUpdated') : t('driverDetail.success.contractCreated'))
    } catch (err) {
      const status = err.response?.status
      if (status === 422) {
        const fieldErrors = parseValidationErrors(err)
        if (fieldErrors) setContractErrors(fieldErrors)
        return
      }
      if (status === 409) {
        showToast('error', getErrorMessage(err, t))
        return
      }
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    } finally {
      setContractSaving(false)
    }
  }

  async function handleDeleteLicense(item) {
    const ok = window.confirm(t('driverDetail.confirm.deleteLicense', { value: item.license_number }))
    if (!ok) return
    try {
      await deleteLicense(id, item.id)
      await refreshLicenses()
      showToast('success', t('driverDetail.success.licenseDeleted'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  async function handleDeleteHealth(item) {
    const ok = window.confirm(t('driverDetail.confirm.deleteHealth', { value: item.health_cert_code }))
    if (!ok) return
    try {
      await deleteHealthRecord(id, item.id)
      await refreshHealth()
      showToast('success', t('driverDetail.success.healthDeleted'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  async function handleDeleteContract(item) {
    const ok = window.confirm(t('driverDetail.confirm.deleteContract', { value: item.contract_code }))
    if (!ok) return
    try {
      await deleteContract(id, item.id)
      await refreshContracts()
      showToast('success', t('driverDetail.success.contractDeleted'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  if (loading) return <LoadingState message={t('driverDetail.loading')} />

  if (!driver) return (
    <div className="p-8">
      <ErrorState title={t('driverDetail.errors.notFound')} />
    </div>
  )

  return (
    <div className="p-8 space-y-6">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />
      <PageHeader
        title={driver.full_name}
        subtitle={driver.driver_code}
        backAction={(
          <Button variant="secondary" onClick={() => navigate('/drivers')}>
            {t('driverDetail.backToDrivers')}
          </Button>
        )}
      />

      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-semibold">
              {initials(driver.full_name)}
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">{driver.full_name}</h2>
              <p className="text-sm text-gray-500">{driver.driver_code}</p>
            </div>
          </div>
          <span className={`text-xs px-3 py-1 rounded-full font-medium ${STATUS_BADGE[driver.status] || 'bg-gray-100 text-gray-600'}`}>
            {translateStatus(t, driver.status)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {driverInfo.map(item => (
            <div key={item.label}>
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-sm text-gray-900">{item.value || '-'}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t pt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500">{t('driverDetail.sections.account')}</p>
            {driver.user_id ? (
              <div className="text-sm text-gray-900">
                <div>{driver.user_info?.username || '-'}</div>
                <div className="text-gray-500">{driver.user_info?.email || '-'}</div>
                <div className="text-gray-500">{translateStatus(t, driver.user_info?.status)}</div>
              </div>
            ) : (
              <div className="text-sm text-gray-900">{t('driverDetail.noData.account')}</div>
            )}
          </div>
          {driver.user_id && canUpdate ? (
            <Button
              variant="secondary"
              onClick={handleUnlinkAccount}
            >
              {t('driverDetail.actions.unlinkAccount')}
            </Button>
          ) : !driver.user_id && canLinkAccount ? (
            <Button
              onClick={openUserModal}
            >
              {t('driverDetail.actions.linkAccount')}
            </Button>
          ) : null}
        </div>
      </Card>

      {error && (
        <ErrorState title={t('common.somethingWentWrong')} message={error} />
      )}

      <Card className="p-0 overflow-hidden">
        <div className="flex gap-6 border-b px-6">
          {['licenses', 'health', 'contracts'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 text-sm font-medium ${activeTab === tab ? 'border-b-2 border-blue-600 text-blue-700' : 'text-gray-600'}`}
            >
              {t(`driverDetail.sections.${tab === 'health' ? 'healthRecords' : tab}`)}
            </button>
          ))}
        </div>

        {activeTab === 'licenses' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{t('driverDetail.sections.licenses')}</h2>
              {canUpdate && <Button size="sm" onClick={() => openLicenseModal('create', null)}>+ {t('driverDetail.actions.addLicense')}</Button>}
            </div>
            <TableShell>
              <table className="w-full">
                <thead className="bg-gray-50 border-b"><tr>
                  {['number', 'licenseNumber', 'licenseClass', 'issueDate', 'expiryDate', 'issuingAuthority', 'status', 'actions'].map((column) => <th key={column} className={`${column === 'actions' ? 'text-right' : 'text-left'} p-3 text-sm text-gray-600`}>{t(`driverDetail.columns.${column}`)}</th>)}
                </tr></thead>
                <tbody>
                  {licenses.map((item, index) => (
                    <tr key={item.id} className={`border-b ${isExpiringSoon(item.expiry_date) ? 'bg-yellow-50' : ''}`}>
                      <td className="p-3 text-sm">{index + 1}</td>
                      <td className="p-3 text-sm">{item.license_number}</td>
                      <td className="p-3 text-sm">{item.license_class}</td>
                      <td className="p-3 text-sm">{formatDate(item.issue_date, language)}</td>
                      <td className="p-3 text-sm">
                        {formatDate(item.expiry_date, language)}
                        {isExpiringSoon(item.expiry_date) && <span className="ml-2 text-xs text-yellow-700">{t('driverDetail.expiringSoon')}</span>}
                      </td>
                      <td className="p-3 text-sm">{item.issuing_authority || '-'}</td>
                      <td className="p-3 text-sm"><span className={`text-xs px-2 py-1 rounded-full ${LICENSE_STATUS_BADGE[item.status] || 'bg-gray-100 text-gray-600'}`}>{translateLicenseStatus(t, item.status)}</span></td>
                      <td className="p-3 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                        {canUpdate && <Button variant="ghost" size="sm" onClick={() => openLicenseModal('edit', item)} className="text-blue-600 hover:bg-blue-50 hover:text-blue-700">{t('driverDetail.actions.editLicense')}</Button>}
                        {canDelete && <Button variant="ghost" size="sm" onClick={() => handleDeleteLicense(item)} className="text-red-600 hover:bg-red-50 hover:text-red-700">{t('driverDetail.actions.deleteLicense')}</Button>}
                        {!canUpdate && !canDelete && <span className="text-sm text-gray-400">-</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {licenses.length === 0 && <tr><td colSpan="8" className="p-4 text-center text-gray-500">{t('driverDetail.noData.licenses')}</td></tr>}
                </tbody>
              </table>
            </TableShell>
          </div>
        )}

        {activeTab === 'health' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{t('driverDetail.sections.healthRecords')}</h2>
              {canUpdate && <Button size="sm" onClick={() => openHealthModal('create', null)}>+ {t('driverDetail.actions.addHealth')}</Button>}
            </div>
            <TableShell><table className="w-full">
              <thead className="bg-gray-50 border-b"><tr>
                {['number', 'healthCode', 'hospital', 'doctor', 'issueDate', 'expiryDate', 'result', 'actions'].map((column) => <th key={column} className={`${column === 'actions' ? 'text-right' : 'text-left'} p-3 text-sm text-gray-600`}>{t(`driverDetail.columns.${column}`)}</th>)}
              </tr></thead>
              <tbody>
                {healthRecords.map((item, index) => (
                  <tr key={item.id} className={`border-b ${isExpiringSoon(item.expiry_date) ? 'bg-yellow-50' : ''}`}>
                    <td className="p-3 text-sm">{index + 1}</td><td className="p-3 text-sm">{item.health_cert_code}</td><td className="p-3 text-sm">{item.hospital_name}</td><td className="p-3 text-sm">{item.doctor_name || '-'}</td>
                    <td className="p-3 text-sm">{formatDate(item.issue_date, language)}</td>
                    <td className="p-3 text-sm">
                      {formatDate(item.expiry_date, language)}
                      {isExpiringSoon(item.expiry_date) && <span className="ml-2 text-xs text-yellow-700">{t('driverDetail.expiringSoon')}</span>}
                    </td>
                    <td className="p-3 text-sm"><span className={`text-xs px-2 py-1 rounded-full ${HEALTH_RESULT_BADGE[item.result] || 'bg-gray-100 text-gray-600'}`}>{translateHealthResult(t, item.result)}</span></td>
                    <td className="p-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                      {canUpdate && <Button variant="ghost" size="sm" onClick={() => openHealthModal('edit', item)} className="text-blue-600 hover:bg-blue-50 hover:text-blue-700">{t('driverDetail.actions.editHealth')}</Button>}
                      {canDelete && <Button variant="ghost" size="sm" onClick={() => handleDeleteHealth(item)} className="text-red-600 hover:bg-red-50 hover:text-red-700">{t('driverDetail.actions.deleteHealth')}</Button>}
                      {!canUpdate && !canDelete && <span className="text-sm text-gray-400">-</span>}
                      </div>
                    </td>
                  </tr>
                ))}
                {healthRecords.length === 0 && <tr><td colSpan="8" className="p-4 text-center text-gray-500">{t('driverDetail.noData.health')}</td></tr>}
              </tbody>
            </table></TableShell>
          </div>
        )}

        {activeTab === 'contracts' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{t('driverDetail.sections.contracts')}</h2>
              {canUpdate && <Button size="sm" onClick={() => openContractModal('create', null)}>+ {t('driverDetail.actions.addContract')}</Button>}
            </div>
            <TableShell><table className="w-full">
              <thead className="bg-gray-50 border-b"><tr>
                {['number', 'contractCode', 'contractType', 'position', 'baseSalary', 'startDate', 'endDate', 'status', 'actions'].map((column) => <th key={column} className={`${column === 'actions' ? 'text-right' : 'text-left'} p-3 text-sm text-gray-600`}>{t(`driverDetail.columns.${column}`)}</th>)}
              </tr></thead>
              <tbody>
                {contracts.map((item, index) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 text-sm">{index + 1}</td><td className="p-3 text-sm">{item.contract_code}</td>
                    <td className="p-3 text-sm"><span className={`text-xs px-2 py-1 rounded-full ${CONTRACT_TYPE_BADGE[item.contract_type] || 'bg-gray-100 text-gray-600'}`}>{translateContractType(t, item.contract_type)}</span></td>
                    <td className="p-3 text-sm">{item.position || '-'}</td><td className="p-3 text-sm">{formatCurrency(item.base_salary, language)}</td><td className="p-3 text-sm">{formatDate(item.start_date, language)}</td><td className="p-3 text-sm">{formatDate(item.end_date, language)}</td>
                    <td className="p-3 text-sm"><span className={`text-xs px-2 py-1 rounded-full ${CONTRACT_STATUS_BADGE[item.status] || 'bg-gray-100 text-gray-600'}`}>{translateStatus(t, item.status)}</span></td>
                    <td className="p-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                      {canUpdate && <Button variant="ghost" size="sm" onClick={() => openContractModal('edit', item)} className="text-blue-600 hover:bg-blue-50 hover:text-blue-700">{t('driverDetail.actions.editContract')}</Button>}
                      {canDelete && <Button variant="ghost" size="sm" onClick={() => handleDeleteContract(item)} className="text-red-600 hover:bg-red-50 hover:text-red-700">{t('driverDetail.actions.deleteContract')}</Button>}
                      {!canUpdate && !canDelete && <span className="text-sm text-gray-400">-</span>}
                      </div>
                    </td>
                  </tr>
                ))}
                {contracts.length === 0 && <tr><td colSpan="9" className="p-4 text-center text-gray-500">{t('driverDetail.noData.contracts')}</td></tr>}
              </tbody>
            </table></TableShell>
          </div>
        )}
      </Card>

      {userModalOpen && (
        <ModalShell
          open={userModalOpen}
          title={t('driverDetail.linkModal.title')}
          onClose={() => setUserModalOpen(false)}
          closeLabel={t('common.close')}
          maxWidth="max-w-lg"
        >
            <FormField label={t('driverDetail.linkModal.searchLabel')} className="mb-4">
              <input
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={t('driverDetail.linkModal.searchPlaceholder')}
              />
            </FormField>

            <div className="border rounded-lg max-h-72 overflow-auto">
              {userLoading && (
                <div className="p-4 text-sm text-gray-500">{t('driverDetail.linkModal.loading')}</div>
              )}
              {!userLoading && userResults.length === 0 && (
                <div className="p-4 text-sm text-gray-500">{t('driverDetail.linkModal.noResults')}</div>
              )}
              {!userLoading && userResults.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleLinkAccount(user.id)}
                  className="w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-gray-50"
                >
                  <div className="text-sm font-medium text-gray-900">{user.username}</div>
                  <div className="text-xs text-gray-500">{user.email || '-'}</div>
                </button>
              ))}
            </div>

            <div className="flex justify-end mt-4">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setUserModalOpen(false)}
              >
                {t('common.close')}
              </Button>
            </div>
        </ModalShell>
      )}

      {licenseModal.open && (
        <ModalShell
          open={licenseModal.open}
          title={licenseModal.mode === 'edit' ? t('driverDetail.licenseForm.editTitle') : t('driverDetail.licenseForm.addTitle')}
          onClose={() => setLicenseModal({ open: false, mode: 'create', data: null })}
          closeLabel={t('common.close')}
          maxWidth="max-w-xl"
        >
            <form onSubmit={handleLicenseSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('driverDetail.licenseForm.licenseNumber')} required error={licenseErrors.license_number}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.license_number}
                  onChange={(e) => setLicenseForm({ ...licenseForm, license_number: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.licenseForm.licenseClass')} required error={licenseErrors.license_class}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.license_class}
                  onChange={(e) => setLicenseForm({ ...licenseForm, license_class: e.target.value })}
                >
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                  <option value="E">E</option>
                  <option value="FC">FC</option>
                </select>
              </FormField>
              <FormField label={t('driverDetail.licenseForm.issueDate')} required error={licenseErrors.issue_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.issue_date}
                  onChange={(e) => setLicenseForm({ ...licenseForm, issue_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.licenseForm.expiryDate')} required error={licenseErrors.expiry_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.expiry_date}
                  onChange={(e) => setLicenseForm({ ...licenseForm, expiry_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.licenseForm.issuingAuthority')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.issuing_authority}
                  onChange={(e) => setLicenseForm({ ...licenseForm, issuing_authority: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.licenseForm.status')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={licenseForm.status}
                  onChange={(e) => setLicenseForm({ ...licenseForm, status: e.target.value })}
                >
                  <option value="valid">{translateLicenseStatus(t, 'valid')}</option>
                  <option value="expired">{translateLicenseStatus(t, 'expired')}</option>
                  <option value="revoked">{translateLicenseStatus(t, 'revoked')}</option>
                </select>
              </FormField>
              <div className="md:col-span-2 flex justify-end gap-3">
                <Button variant="secondary" type="button" onClick={() => setLicenseModal({ open: false, mode: 'create', data: null })}>{t('common.cancel')}</Button>
                <Button type="submit" loading={licenseSaving}>
                  {licenseSaving ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </form>
        </ModalShell>
      )}

      {healthModal.open && (
        <ModalShell
          open={healthModal.open}
          title={healthModal.mode === 'edit' ? t('driverDetail.healthForm.editTitle') : t('driverDetail.healthForm.addTitle')}
          onClose={() => setHealthModal({ open: false, mode: 'create', data: null })}
          closeLabel={t('common.close')}
          maxWidth="max-w-xl"
        >
            <form onSubmit={handleHealthSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('driverDetail.healthForm.certificateCode')} required error={healthErrors.health_cert_code}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.health_cert_code}
                  onChange={(e) => setHealthForm({ ...healthForm, health_cert_code: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.healthForm.hospital')} required error={healthErrors.hospital_name}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.hospital_name}
                  onChange={(e) => setHealthForm({ ...healthForm, hospital_name: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.healthForm.doctor')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.doctor_name}
                  onChange={(e) => setHealthForm({ ...healthForm, doctor_name: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.healthForm.result')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.result}
                  onChange={(e) => setHealthForm({ ...healthForm, result: e.target.value })}
                >
                  <option value="pass">{translateHealthResult(t, 'pass')}</option>
                  <option value="fail">{translateHealthResult(t, 'fail')}</option>
                  <option value="recheck">{translateHealthResult(t, 'recheck')}</option>
                </select>
              </FormField>
              <FormField label={t('driverDetail.healthForm.issueDate')} required error={healthErrors.issue_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.issue_date}
                  onChange={(e) => setHealthForm({ ...healthForm, issue_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.healthForm.expiryDate')} required error={healthErrors.expiry_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={healthForm.expiry_date}
                  onChange={(e) => setHealthForm({ ...healthForm, expiry_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.healthForm.note')} className="md:col-span-2">
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  rows="3"
                  value={healthForm.note}
                  onChange={(e) => setHealthForm({ ...healthForm, note: e.target.value })}
                />
              </FormField>
              <div className="md:col-span-2 flex justify-end gap-3">
                <Button variant="secondary" type="button" onClick={() => setHealthModal({ open: false, mode: 'create', data: null })}>{t('common.cancel')}</Button>
                <Button type="submit" loading={healthSaving}>
                  {healthSaving ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </form>
        </ModalShell>
      )}

      {contractModal.open && (
        <ModalShell
          open={contractModal.open}
          title={contractModal.mode === 'edit' ? t('driverDetail.contractForm.editTitle') : t('driverDetail.contractForm.addTitle')}
          onClose={() => setContractModal({ open: false, mode: 'create', data: null })}
          closeLabel={t('common.close')}
          maxWidth="max-w-xl"
        >
            <form onSubmit={handleContractSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('driverDetail.contractForm.contractCode')} required error={contractErrors.contract_code}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.contract_code}
                  onChange={(e) => setContractForm({ ...contractForm, contract_code: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.contractType')} required error={contractErrors.contract_type}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.contract_type}
                  onChange={(e) => setContractForm({ ...contractForm, contract_type: e.target.value })}
                >
                  <option value="probation">{translateContractType(t, 'probation')}</option>
                  <option value="definite">{translateContractType(t, 'definite')}</option>
                  <option value="indefinite">{translateContractType(t, 'indefinite')}</option>
                </select>
              </FormField>
              <FormField label={t('driverDetail.contractForm.position')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.position}
                  onChange={(e) => setContractForm({ ...contractForm, position: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.baseSalary')} required error={contractErrors.base_salary}>
                <input
                  type="number"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.base_salary}
                  onChange={(e) => setContractForm({ ...contractForm, base_salary: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.startDate')} required error={contractErrors.start_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.start_date}
                  onChange={(e) => setContractForm({ ...contractForm, start_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.endDate')}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.end_date}
                  onChange={(e) => setContractForm({ ...contractForm, end_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.probationEndDate')}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.probation_end_date}
                  onChange={(e) => setContractForm({ ...contractForm, probation_end_date: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.signedAt')}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.signed_at}
                  onChange={(e) => setContractForm({ ...contractForm, signed_at: e.target.value })}
                />
              </FormField>
              <FormField label={t('driverDetail.contractForm.status')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={contractForm.status}
                  onChange={(e) => setContractForm({ ...contractForm, status: e.target.value })}
                >
                  <option value="active">{translateStatus(t, 'active')}</option>
                  <option value="probation">{translateStatus(t, 'probation')}</option>
                  <option value="expired">{translateStatus(t, 'expired')}</option>
                  <option value="terminated">{translateStatus(t, 'terminated')}</option>
                </select>
              </FormField>
              <div className="md:col-span-2 flex justify-end gap-3">
                <Button variant="secondary" type="button" onClick={() => setContractModal({ open: false, mode: 'create', data: null })}>{t('common.cancel')}</Button>
                <Button type="submit" loading={contractSaving}>
                  {contractSaving ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </form>
        </ModalShell>
      )}
    </div>
  )
}
