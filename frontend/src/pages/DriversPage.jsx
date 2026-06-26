import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createDriver, deleteDriver, getDrivers, updateDriver, linkDriverUser } from '../api/driverApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDate } from '../utils/formatters'
import { hasPermission } from '../utils/permissions'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'probation', label: 'Probation' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'terminated', label: 'Terminated' }
]

const STATUS_BADGE = {
  active: 'bg-green-100 text-green-700',
  probation: 'bg-yellow-100 text-yellow-700',
  suspended: 'bg-orange-100 text-orange-700',
  terminated: 'bg-gray-200 text-gray-700'
}

const EMPTY_FORM = {
  driver_code: '',
  full_name: '',
  date_of_birth: '',
  gender: 'male',
  citizen_id: '',
  phone: '',
  email: '',
  address: '',
  emergency_contact: '',
  emergency_phone: '',
  hire_date: '',
  termination_date: '',
  status: 'active',
  user_id: ''
}

function validateForm(form, t) {
  const errors = {}
  if (!form.driver_code) errors.driver_code = t('drivers.errors.required')
  if (!form.full_name) errors.full_name = t('drivers.errors.required')
  if (!form.date_of_birth) errors.date_of_birth = t('drivers.errors.required')
  if (!form.citizen_id) errors.citizen_id = t('drivers.errors.required')
  if (!form.phone) errors.phone = t('drivers.errors.required')
  if (!form.hire_date) errors.hire_date = t('drivers.errors.required')
  return errors
}

export default function DriversPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { language, t } = useI18n()
  const canCreate = hasPermission(user, 'driver.create')
  const canUpdate = hasPermission(user, 'driver.update')
  const canDelete = hasPermission(user, 'driver.delete')
  const [searchParams, setSearchParams] = useSearchParams()
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [skip, setSkip] = useState(0)
  const [limit] = useState(10)

  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    const initialSearch = searchParams.get('search') || ''
    const initialStatus = searchParams.get('status') || ''
    const pageParam = Number(searchParams.get('page') || '1')
    const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1
    setSearch(initialSearch)
    setDebouncedSearch(initialSearch)
    setStatus(initialStatus)
    setSkip((initialPage - 1) * limit)
  }, [])

  useEffect(() => {
    const page = Math.floor(skip / limit) + 1
    const params = {}
    if (search) params.search = search
    if (status) params.status = status
    if (page > 1) params.page = page.toString()
    setSearchParams(params, { replace: true })
  }, [search, status, skip, limit, setSearchParams])

  useEffect(() => {
    if (!toast || toast.type !== 'success') return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  function showToast(type, message) {
    setToast({ type, message })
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

  useEffect(() => {
    setLoading(true)
    setError(null)
    getDrivers({ search: debouncedSearch || undefined, status: status || undefined, skip, limit })
      .then(res => setDrivers(res.data))
      .catch((err) => {
        setError(getErrorMessage(err, t))
      })
      .finally(() => setLoading(false))
  }, [debouncedSearch, status, skip, limit])

  const totalLabel = useMemo(() => (skip + drivers.length).toString(), [skip, drivers.length])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setShowModal(true)
  }

  function openEdit(driver) {
    setEditing(driver)
    setForm({
      driver_code: driver.driver_code ?? '',
      full_name: driver.full_name ?? '',
      date_of_birth: driver.date_of_birth ?? '',
      gender: driver.gender ?? 'male',
      citizen_id: driver.citizen_id ?? '',
      phone: driver.phone ?? '',
      email: driver.email ?? '',
      address: driver.address ?? '',
      emergency_contact: driver.emergency_contact ?? '',
      emergency_phone: driver.emergency_phone ?? '',
      hire_date: driver.hire_date ?? '',
      termination_date: driver.termination_date ?? '',
      status: driver.status ?? 'active',
      user_id: driver.user_id ?? ''
    })
    setFormErrors({})
    setShowModal(true)
  }

  function closeModal() {
    if (saving) return
    setShowModal(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errors = validateForm(form, t)
    if (Object.keys(errors).length) {
      setFormErrors(errors)
      return
    }

    setSaving(true)
    const payload = { ...form }
    if (!payload.email) delete payload.email
    if (!payload.address) delete payload.address
    if (!payload.emergency_contact) delete payload.emergency_contact
    if (!payload.emergency_phone) delete payload.emergency_phone
    if (!payload.termination_date) delete payload.termination_date
    if (payload.user_id === '') delete payload.user_id

    try {
      if (editing) {
        await updateDriver(editing.id, payload)
      } else {
        await createDriver(payload)
      }
      setShowModal(false)
      setSkip(0)
      setSearch('')
      setDebouncedSearch('')
      setStatus('')
      const res = await getDrivers({ skip: 0, limit })
      setDrivers(res.data)
      showToast('success', t(editing ? 'drivers.success.updated' : 'drivers.success.created'))
    } catch (err) {
      const status = err.response?.status
      if (status === 422) {
        const fieldErrors = parseValidationErrors(err)
        if (fieldErrors) setFormErrors(fieldErrors)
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
      setSaving(false)
    }
  }

  async function handleDelete(driver) {
    const ok = window.confirm(t('drivers.confirmDelete', { name: driver.full_name }))
    if (!ok) return
    try {
      await deleteDriver(driver.id)
      const res = await getDrivers({ search: debouncedSearch || undefined, status: status || undefined, skip, limit })
      setDrivers(res.data)
      showToast('success', t('drivers.success.deleted'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  async function handleLinkUser(driver) {
    const value = window.prompt(t('drivers.prompts.linkUser'), driver.user_id ?? '')
    if (value === null) return
    const userId = value.trim() === '' ? null : Number(value)
    if (userId !== null && Number.isNaN(userId)) {
      setError(t('drivers.errors.invalidUserId'))
      return
    }
    try {
      await linkDriverUser(driver.id, userId)
      const res = await getDrivers({ search: debouncedSearch || undefined, status: status || undefined, skip, limit })
      setDrivers(res.data)
      showToast('success', t('drivers.success.linked'))
    } catch (err) {
      const status = err.response?.status
      if (status >= 500) {
        showToast('error', t('common.systemError'))
        return
      }
      showToast('error', getErrorMessage(err, t))
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-500">
      {t('drivers.loading')}
    </div>
  )

  return (
    <div className="p-8">
      <Toast
        type={toast?.type}
        message={toast?.message}
        onClose={() => setToast(null)}
      />
      <div className="flex flex-col gap-4 mb-6">
        <PageHeader
          title={t('drivers.title')}
          actions={canCreate && (
            <Button onClick={openCreate}>
              {t('drivers.addDriver')}
            </Button>
          )}
        />

        <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <input
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm w-full md:w-80 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
            placeholder={t('drivers.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setSkip(0)
            }}
          />
          <select
            className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm w-full md:w-56 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setSkip(0)
            }}
          >
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.value ? translateStatus(t, opt.value) : t('drivers.filters.all')}</option>
            ))}
          </select>
        </div>
        </Card>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorState title={t('drivers.errors.loadFailed')} message={error} />
        </div>
      )}

      <TableShell>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.code')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.fullName')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.phone')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.status')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.account')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.hireDate')}</th>
              <th className="text-left p-4 text-sm font-medium text-gray-600">{t('drivers.columns.detail')}</th>
              <th className="text-right p-4 text-sm font-medium text-gray-600">{t('drivers.columns.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {drivers.map(d => (
              <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                <td className="p-4 font-mono text-sm text-gray-700">{d.driver_code}</td>
                <td className="p-4 font-medium text-gray-900">{d.full_name}</td>
                <td className="p-4 text-sm text-gray-600">{d.phone}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE[d.status] || 'bg-gray-100 text-gray-600'}`}>
                    {translateStatus(t, d.status)}
                  </span>
                </td>
                <td className="p-4 text-sm text-gray-500">
                  {d.user_info?.username || '-'}
                </td>
                <td className="p-4 text-sm text-gray-500">{formatDate(d.hire_date, language)}</td>
                <td className="p-4 text-sm">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/drivers/${d.id}`)}
                    className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    {t('drivers.actions.view')}
                  </Button>
                </td>
                <td className="p-4 text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                  {canUpdate && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(d)}
                        className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                      >
                        {t('drivers.actions.edit')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleLinkUser(d)}
                        className="text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {t('drivers.actions.link')}
                      </Button>
                    </>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(d)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      {t('drivers.actions.delete')}
                    </Button>
                  )}
                  {!canUpdate && !canDelete && <span className="text-sm text-gray-400">-</span>}
                  </div>
                </td>
              </tr>
            ))}
            {drivers.length === 0 && (
              <tr>
                <td colSpan="8" className="p-6 text-center text-gray-500">{t('drivers.noData')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </TableShell>

      <div className="flex justify-between items-center mt-4">
        <span className="text-sm text-gray-500">{t('drivers.showing', { count: totalLabel })}</span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={skip === 0}
            onClick={() => setSkip(Math.max(skip - limit, 0))}
          >
            {t('common.previous')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={drivers.length < limit}
            onClick={() => setSkip(skip + limit)}
          >
            {t('common.next')}
          </Button>
        </div>
      </div>

      <ModalShell
        open={showModal}
        title={t(editing ? 'drivers.updateDriver' : 'drivers.addDriver')}
        onClose={closeModal}
        closeLabel={t('common.close')}
        maxWidth="max-w-2xl"
      >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('drivers.form.driverCode')} required error={formErrors.driver_code}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.driver_code}
                  onChange={(e) => setForm({ ...form, driver_code: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.fullName')} required error={formErrors.full_name}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.dateOfBirth')} required error={formErrors.date_of_birth}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.gender')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="male">{t('gender.male')}</option>
                  <option value="female">{t('gender.female')}</option>
                  <option value="other">{t('gender.other')}</option>
                </select>
              </FormField>

              <FormField label={t('drivers.form.citizenId')} required error={formErrors.citizen_id}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.citizen_id}
                  onChange={(e) => setForm({ ...form, citizen_id: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.phone')} required error={formErrors.phone}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.email')}>
                <input
                  type="email"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.address')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.emergencyContact')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.emergency_contact}
                  onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.emergencyPhone')}>
                <input
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.emergency_phone}
                  onChange={(e) => setForm({ ...form, emergency_phone: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.hireDate')} required error={formErrors.hire_date}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.hire_date}
                  onChange={(e) => setForm({ ...form, hire_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.terminationDate')}>
                <input
                  type="date"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.termination_date}
                  onChange={(e) => setForm({ ...form, termination_date: e.target.value })}
                />
              </FormField>

              <FormField label={t('drivers.form.status')}>
                <select
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {['active', 'probation', 'suspended', 'terminated'].map((value) => (
                    <option key={value} value={value}>{translateStatus(t, value)}</option>
                  ))}
                </select>
              </FormField>

              <FormField label={t('drivers.form.linkedUserId')}>
                <input
                  type="number"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  value={form.user_id}
                  onChange={(e) => setForm({ ...form, user_id: e.target.value })}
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
                  loading={saving}
                >
                  {saving ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </form>
      </ModalShell>
    </div>
  )
}
