import { useEffect, useMemo, useState } from 'react'
import { getDrivers } from '../api/driverApi'
import {
  createDriverAssignment,
  createWorkShift,
  deleteDriverAssignment,
  deleteWorkShift,
  getDriverAssignments,
  getWorkShifts,
  updateDriverAssignment,
  updateWorkShift
} from '../api/scheduleApi'
import Toast from '../components/Toast'
import { Button, Card, ErrorState, FormField, ModalShell, PageHeader, TableShell } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { translateAssignmentType, translateStatus } from '../utils/displayLabels'
import { getErrorMessage } from '../utils/errorMessages'
import { formatDateTime, formatTime } from '../utils/formatters'
import { hasPermission } from '../utils/permissions'

const LIMIT = 20
const TABS = ['workShifts', 'assignments']
const ASSIGNMENT_TYPES = ['shift', 'standby', 'training', 'admin', 'other']
const ASSIGNMENT_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled']
const INPUT_CLASS = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100'

const EMPTY_WORK_SHIFT_FORM = {
  shift_code: '',
  shift_name: '',
  default_start_time: '',
  default_end_time: '',
  description: '',
  is_active: true
}

const EMPTY_ASSIGNMENT_FORM = {
  driver_id: '',
  shift_id: '',
  start_datetime: '',
  end_datetime: '',
  assignment_type: 'shift',
  status: 'scheduled',
  location: '',
  task_description: '',
  notes: ''
}

function emptyListState() {
  return {
    rows: [],
    meta: { skip: 0, limit: LIMIT, total: 0 },
    loaded: false,
    loading: false,
    error: null
  }
}

function formatText(value) {
  return value === null || value === undefined || value === '' ? '-' : value
}

function normalizeTimeInput(value) {
  return typeof value === 'string' ? value.slice(0, 5) : ''
}

function toDateTimeLocalValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDateTimeLocalValue(value) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function dateInputToIso(value, endOfDay = false) {
  if (!value) return undefined
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function getAssignmentStatusOptions(currentStatus, isEditing) {
  if (!isEditing) return ['scheduled']
  if (currentStatus === 'scheduled') return ['scheduled', 'in_progress', 'cancelled']
  if (currentStatus === 'in_progress') return ['in_progress', 'completed', 'cancelled']
  return [currentStatus].filter(Boolean)
}

function canEditAssignment(row) {
  return !['completed', 'cancelled'].includes(row.status)
}

function canDeleteAssignment(row) {
  return ['scheduled', 'cancelled'].includes(row.status)
}

function StatusBadge({ value, t }) {
  const classes = {
    scheduled: 'bg-blue-50 text-blue-700 border-blue-100',
    in_progress: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    cancelled: 'bg-gray-50 text-gray-700 border-gray-200'
  }

  return (
    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${classes[value] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
      {translateStatus(t, value)}
    </span>
  )
}

export default function SchedulePage() {
  const { user } = useAuth()
  const { t, language } = useI18n()
  const canManage = hasPermission(user, 'schedule.manage')
  const [activeTab, setActiveTab] = useState('workShifts')
  const [workShiftFilters, setWorkShiftFilters] = useState({ search: '', is_active: '' })
  const [assignmentFilters, setAssignmentFilters] = useState({ driver_id: '', shift_id: '', status: '', assignment_type: '', date_from: '', date_to: '' })
  const [workShifts, setWorkShifts] = useState(emptyListState)
  const [assignments, setAssignments] = useState(emptyListState)
  const [drivers, setDrivers] = useState([])
  const [activeShifts, setActiveShifts] = useState([])
  const [dependenciesLoading, setDependenciesLoading] = useState(false)
  const [toast, setToast] = useState(null)

  const [workShiftModalOpen, setWorkShiftModalOpen] = useState(false)
  const [editingWorkShift, setEditingWorkShift] = useState(null)
  const [workShiftForm, setWorkShiftForm] = useState(EMPTY_WORK_SHIFT_FORM)
  const [workShiftErrors, setWorkShiftErrors] = useState({})
  const [submittingWorkShift, setSubmittingWorkShift] = useState(false)

  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState(null)
  const [assignmentForm, setAssignmentForm] = useState(EMPTY_ASSIGNMENT_FORM)
  const [assignmentErrors, setAssignmentErrors] = useState({})
  const [submittingAssignment, setSubmittingAssignment] = useState(false)

  const workShiftRows = workShifts.rows
  const assignmentRows = assignments.rows
  const assignmentStatusOptions = useMemo(
    () => getAssignmentStatusOptions(editingAssignment?.status, Boolean(editingAssignment)),
    [editingAssignment]
  )

  useEffect(() => {
    loadWorkShifts(0)
  }, [])

  useEffect(() => {
    if (activeTab === 'assignments') {
      ensureDependencies()
      if (!assignments.loaded && !assignments.loading) {
        loadAssignments(0)
      }
    }
  }, [activeTab])

  function showToast(type, message) {
    setToast({ type, message })
  }

  function buildWorkShiftParams(nextSkip = workShifts.meta.skip, filters = workShiftFilters) {
    return {
      search: filters.search.trim() || undefined,
      is_active: filters.is_active === '' ? undefined : filters.is_active === 'true',
      skip: nextSkip,
      limit: LIMIT
    }
  }

  function buildAssignmentParams(nextSkip = assignments.meta.skip, filters = assignmentFilters) {
    return {
      driver_id: filters.driver_id || undefined,
      shift_id: filters.shift_id || undefined,
      status: filters.status || undefined,
      assignment_type: filters.assignment_type || undefined,
      date_from: dateInputToIso(filters.date_from),
      date_to: dateInputToIso(filters.date_to, true),
      skip: nextSkip,
      limit: LIMIT
    }
  }

  async function loadWorkShifts(nextSkip = workShifts.meta.skip, filters = workShiftFilters) {
    setWorkShifts((previous) => ({ ...previous, loading: true, error: null }))
    try {
      const response = await getWorkShifts(buildWorkShiftParams(nextSkip, filters))
      const data = response.data || {}
      setWorkShifts({
        rows: data.rows || [],
        meta: data.meta || { skip: nextSkip, limit: LIMIT, total: 0 },
        loaded: true,
        loading: false,
        error: null
      })
    } catch (error) {
      setWorkShifts((previous) => ({
        ...previous,
        loaded: true,
        loading: false,
        error: getErrorMessage(error, t)
      }))
    }
  }

  async function loadAssignments(nextSkip = assignments.meta.skip, filters = assignmentFilters) {
    setAssignments((previous) => ({ ...previous, loading: true, error: null }))
    try {
      const response = await getDriverAssignments(buildAssignmentParams(nextSkip, filters))
      const data = response.data || {}
      setAssignments({
        rows: data.rows || [],
        meta: data.meta || { skip: nextSkip, limit: LIMIT, total: 0 },
        loaded: true,
        loading: false,
        error: null
      })
    } catch (error) {
      setAssignments((previous) => ({
        ...previous,
        loaded: true,
        loading: false,
        error: getErrorMessage(error, t)
      }))
    }
  }

  async function ensureDependencies() {
    if (dependenciesLoading || (drivers.length > 0 && activeShifts.length > 0)) return
    setDependenciesLoading(true)
    try {
      const [driversResponse, shiftsResponse] = await Promise.all([
        getDrivers({ limit: 100 }),
        getWorkShifts({ is_active: true, limit: 100 })
      ])
      setDrivers(driversResponse.data?.rows || [])
      setActiveShifts(shiftsResponse.data?.rows || [])
    } catch (error) {
      showToast('error', getErrorMessage(error, t))
    } finally {
      setDependenciesLoading(false)
    }
  }

  function handleWorkShiftSearch() {
    loadWorkShifts(0, workShiftFilters)
  }

  function handleWorkShiftReset() {
    const filters = { search: '', is_active: '' }
    setWorkShiftFilters(filters)
    loadWorkShifts(0, filters)
  }

  function handleAssignmentSearch() {
    loadAssignments(0, assignmentFilters)
  }

  function handleAssignmentReset() {
    const filters = { driver_id: '', shift_id: '', status: '', assignment_type: '', date_from: '', date_to: '' }
    setAssignmentFilters(filters)
    loadAssignments(0, filters)
  }

  function validateWorkShiftForm() {
    const errors = {}
    const code = workShiftForm.shift_code.trim()
    const name = workShiftForm.shift_name.trim()
    const description = workShiftForm.description.trim()
    if (!code) errors.shift_code = t('schedule.errors.shiftCodeRequired')
    if (code.length > 30) errors.shift_code = t('schedule.errors.shiftCodeTooLong')
    if (!name) errors.shift_name = t('schedule.errors.shiftNameRequired')
    if (name.length > 100) errors.shift_name = t('schedule.errors.shiftNameTooLong')
    if (!workShiftForm.default_start_time) errors.default_start_time = t('schedule.errors.startTimeRequired')
    if (!workShiftForm.default_end_time) errors.default_end_time = t('schedule.errors.endTimeRequired')
    if (description.length > 500) errors.description = t('schedule.errors.descriptionTooLong')
    return errors
  }

  function validateAssignmentForm() {
    const errors = {}
    if (!assignmentForm.driver_id) errors.driver_id = t('schedule.errors.driverRequired')
    if (!assignmentForm.shift_id) errors.shift_id = t('schedule.errors.shiftRequired')
    if (!assignmentForm.start_datetime) errors.start_datetime = t('schedule.errors.startDateTimeRequired')
    if (!assignmentForm.end_datetime) errors.end_datetime = t('schedule.errors.endDateTimeRequired')
    if (!ASSIGNMENT_TYPES.includes(assignmentForm.assignment_type)) errors.assignment_type = t('schedule.errors.assignmentTypeInvalid')
    if (!assignmentStatusOptions.includes(assignmentForm.status)) errors.status = t('schedule.errors.assignmentStatusInvalid')
    if (assignmentForm.start_datetime && assignmentForm.end_datetime && new Date(assignmentForm.start_datetime) >= new Date(assignmentForm.end_datetime)) {
      errors.end_datetime = t('schedule.errors.assignmentTimeInvalid')
    }
    if (assignmentForm.location.trim().length > 255) errors.location = t('schedule.errors.locationTooLong')
    if (assignmentForm.task_description.trim().length > 500) errors.task_description = t('schedule.errors.taskTooLong')
    if (assignmentForm.notes.trim().length > 500) errors.notes = t('schedule.errors.notesTooLong')
    return errors
  }

  function openCreateWorkShift() {
    setEditingWorkShift(null)
    setWorkShiftForm(EMPTY_WORK_SHIFT_FORM)
    setWorkShiftErrors({})
    setWorkShiftModalOpen(true)
  }

  function openEditWorkShift(row) {
    setEditingWorkShift(row)
    setWorkShiftForm({
      shift_code: row.shift_code || '',
      shift_name: row.shift_name || '',
      default_start_time: normalizeTimeInput(row.default_start_time),
      default_end_time: normalizeTimeInput(row.default_end_time),
      description: row.description || '',
      is_active: Boolean(row.is_active)
    })
    setWorkShiftErrors({})
    setWorkShiftModalOpen(true)
  }

  function closeWorkShiftModal() {
    if (submittingWorkShift) return
    setWorkShiftModalOpen(false)
    setEditingWorkShift(null)
    setWorkShiftErrors({})
  }

  async function handleWorkShiftSubmit(event) {
    event.preventDefault()
    const errors = validateWorkShiftForm()
    if (Object.keys(errors).length) {
      setWorkShiftErrors(errors)
      return
    }

    const payload = {
      shift_code: workShiftForm.shift_code.trim(),
      shift_name: workShiftForm.shift_name.trim(),
      default_start_time: workShiftForm.default_start_time,
      default_end_time: workShiftForm.default_end_time,
      description: workShiftForm.description.trim() || null,
      is_active: Boolean(workShiftForm.is_active)
    }

    setSubmittingWorkShift(true)
    try {
      if (editingWorkShift) {
        await updateWorkShift(editingWorkShift.id, payload)
        showToast('success', t('schedule.success.workShiftUpdated'))
      } else {
        await createWorkShift(payload)
        showToast('success', t('schedule.success.workShiftCreated'))
      }
      setWorkShiftModalOpen(false)
      setEditingWorkShift(null)
      await loadWorkShifts(editingWorkShift ? workShifts.meta.skip : 0)
      setActiveShifts([])
    } catch (error) {
      showToast('error', getErrorMessage(error, t))
    } finally {
      setSubmittingWorkShift(false)
    }
  }

  async function handleDeleteWorkShift(row) {
    if (!window.confirm(t('schedule.confirm.deleteWorkShift', { code: row.shift_code }))) return
    try {
      await deleteWorkShift(row.id)
      showToast('success', t('schedule.success.workShiftDeleted'))
      await loadWorkShifts(workShifts.meta.skip)
      setActiveShifts([])
    } catch (error) {
      showToast('error', getErrorMessage(error, t))
    }
  }

  async function openCreateAssignment() {
    await ensureDependencies()
    setEditingAssignment(null)
    setAssignmentForm(EMPTY_ASSIGNMENT_FORM)
    setAssignmentErrors({})
    setAssignmentModalOpen(true)
  }

  async function openEditAssignment(row) {
    if (!canEditAssignment(row)) return
    await ensureDependencies()
    setEditingAssignment(row)
    setAssignmentForm({
      driver_id: row.driver?.id ? String(row.driver.id) : '',
      shift_id: row.shift?.id ? String(row.shift.id) : '',
      start_datetime: toDateTimeLocalValue(row.start_datetime),
      end_datetime: toDateTimeLocalValue(row.end_datetime),
      assignment_type: row.assignment_type || 'shift',
      status: row.status || 'scheduled',
      location: row.location || '',
      task_description: row.task_description || '',
      notes: row.notes || ''
    })
    setAssignmentErrors({})
    setAssignmentModalOpen(true)
  }

  function closeAssignmentModal() {
    if (submittingAssignment) return
    setAssignmentModalOpen(false)
    setEditingAssignment(null)
    setAssignmentErrors({})
  }

  async function handleAssignmentSubmit(event) {
    event.preventDefault()
    const errors = validateAssignmentForm()
    if (Object.keys(errors).length) {
      setAssignmentErrors(errors)
      return
    }

    const payload = {
      driver_id: Number(assignmentForm.driver_id),
      shift_id: Number(assignmentForm.shift_id),
      start_datetime: fromDateTimeLocalValue(assignmentForm.start_datetime),
      end_datetime: fromDateTimeLocalValue(assignmentForm.end_datetime),
      assignment_type: assignmentForm.assignment_type,
      status: editingAssignment ? assignmentForm.status : 'scheduled',
      location: assignmentForm.location.trim() || null,
      task_description: assignmentForm.task_description.trim() || null,
      notes: assignmentForm.notes.trim() || null
    }

    setSubmittingAssignment(true)
    try {
      if (editingAssignment) {
        await updateDriverAssignment(editingAssignment.id, payload)
        showToast('success', t('schedule.success.assignmentUpdated'))
      } else {
        await createDriverAssignment(payload)
        showToast('success', t('schedule.success.assignmentCreated'))
      }
      setAssignmentModalOpen(false)
      setEditingAssignment(null)
      await loadAssignments(editingAssignment ? assignments.meta.skip : 0)
    } catch (error) {
      showToast('error', getErrorMessage(error, t))
    } finally {
      setSubmittingAssignment(false)
    }
  }

  async function handleDeleteAssignment(row) {
    if (!canDeleteAssignment(row)) return
    if (!window.confirm(t('schedule.confirm.deleteAssignment', { id: row.id }))) return
    try {
      await deleteDriverAssignment(row.id)
      showToast('success', t('schedule.success.assignmentDeleted'))
      await loadAssignments(assignments.meta.skip)
    } catch (error) {
      showToast('error', getErrorMessage(error, t))
    }
  }

  function renderWorkShiftsTab() {
    return (
      <div className="space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <input
              value={workShiftFilters.search}
              onChange={(event) => setWorkShiftFilters((previous) => ({ ...previous, search: event.target.value }))}
              placeholder={t('schedule.filters.searchWorkShifts')}
              className={`${INPUT_CLASS} md:col-span-2`}
            />
            <select
              value={workShiftFilters.is_active}
              onChange={(event) => setWorkShiftFilters((previous) => ({ ...previous, is_active: event.target.value }))}
              className={INPUT_CLASS}
            >
              <option value="">{t('schedule.filters.allActiveStates')}</option>
              <option value="true">{t('common.yes')}</option>
              <option value="false">{t('common.no')}</option>
            </select>
            <Button onClick={handleWorkShiftSearch}>{t('common.search')}</Button>
            <Button variant="secondary" onClick={handleWorkShiftReset}>{t('common.reset')}</Button>
          </div>
        </Card>

        {workShifts.error && <ErrorState message={workShifts.error} actions={<Button onClick={() => loadWorkShifts(workShifts.meta.skip)}>{t('common.refresh')}</Button>} />}

        <TableShell>
          <table className="w-full">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.shiftCode')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.shiftName')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.defaultStart')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.defaultEnd')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.active')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.description')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {workShifts.loading ? (
                <tr><td colSpan="7" className="p-6 text-center text-sm text-gray-500">{t('schedule.loading.workShifts')}</td></tr>
              ) : workShiftRows.length === 0 ? (
                <tr><td colSpan="7" className="p-6"><EmptyState message={t('schedule.noData.workShifts')} /></td></tr>
              ) : workShiftRows.map((row) => (
                <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3 text-sm font-medium text-gray-900 whitespace-nowrap">{row.shift_code}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{row.shift_name}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatTime(row.default_start_time, language)}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatTime(row.default_end_time, language)}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{row.is_active ? t('common.yes') : t('common.no')}</td>
                  <td className="p-3 text-sm text-gray-700 min-w-[220px]">{formatText(row.description)}</td>
                  <td className="p-3 text-sm whitespace-nowrap">
                    {canManage ? (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="ghost" onClick={() => openEditWorkShift(row)}>{t('common.edit')}</Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteWorkShift(row)}>{t('common.delete')}</Button>
                      </div>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>

        <Pagination meta={workShifts.meta} loading={workShifts.loading} onPrevious={() => loadWorkShifts(Math.max(0, workShifts.meta.skip - workShifts.meta.limit))} onNext={() => loadWorkShifts(workShifts.meta.skip + workShifts.meta.limit)} t={t} />
      </div>
    )
  }

  function renderAssignmentsTab() {
    return (
      <div className="space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 xl:grid-cols-8">
            <select value={assignmentFilters.driver_id} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, driver_id: event.target.value }))} className={INPUT_CLASS}>
              <option value="">{t('schedule.filters.allDrivers')}</option>
              {drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.driver_code} - {driver.full_name}</option>)}
            </select>
            <select value={assignmentFilters.shift_id} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, shift_id: event.target.value }))} className={INPUT_CLASS}>
              <option value="">{t('schedule.filters.allShifts')}</option>
              {activeShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.shift_code} - {shift.shift_name}</option>)}
            </select>
            <select value={assignmentFilters.status} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, status: event.target.value }))} className={INPUT_CLASS}>
              <option value="">{t('schedule.filters.allStatuses')}</option>
              {ASSIGNMENT_STATUSES.map((status) => <option key={status} value={status}>{translateStatus(t, status)}</option>)}
            </select>
            <select value={assignmentFilters.assignment_type} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, assignment_type: event.target.value }))} className={INPUT_CLASS}>
              <option value="">{t('schedule.filters.allTypes')}</option>
              {ASSIGNMENT_TYPES.map((type) => <option key={type} value={type}>{translateAssignmentType(t, type)}</option>)}
            </select>
            <input type="date" value={assignmentFilters.date_from} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, date_from: event.target.value }))} className={INPUT_CLASS} />
            <input type="date" value={assignmentFilters.date_to} onChange={(event) => setAssignmentFilters((previous) => ({ ...previous, date_to: event.target.value }))} className={INPUT_CLASS} />
            <Button onClick={handleAssignmentSearch}>{t('common.search')}</Button>
            <Button variant="secondary" onClick={handleAssignmentReset}>{t('common.reset')}</Button>
          </div>
        </Card>

        {assignments.error && <ErrorState message={assignments.error} actions={<Button onClick={() => loadAssignments(assignments.meta.skip)}>{t('common.refresh')}</Button>} />}

        <TableShell>
          <table className="w-full">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.driver')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.shift')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.start')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.end')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.type')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.status')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.location')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-600">{t('schedule.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {assignments.loading ? (
                <tr><td colSpan="8" className="p-6 text-center text-sm text-gray-500">{t('schedule.loading.assignments')}</td></tr>
              ) : assignmentRows.length === 0 ? (
                <tr><td colSpan="8" className="p-6"><EmptyState message={t('schedule.noData.assignments')} /></td></tr>
              ) : assignmentRows.map((row) => (
                <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{row.driver?.driver_code} - {row.driver?.full_name}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{row.shift?.shift_code} - {row.shift?.shift_name}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatDateTime(row.start_datetime, language)}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{formatDateTime(row.end_datetime, language)}</td>
                  <td className="p-3 text-sm text-gray-700 whitespace-nowrap">{translateAssignmentType(t, row.assignment_type)}</td>
                  <td className="p-3 text-sm whitespace-nowrap"><StatusBadge value={row.status} t={t} /></td>
                  <td className="p-3 text-sm text-gray-700 min-w-[180px]">{formatText(row.location)}</td>
                  <td className="p-3 text-sm whitespace-nowrap">
                    {canManage && (canEditAssignment(row) || canDeleteAssignment(row)) ? (
                      <div className="flex flex-wrap gap-2">
                        {canEditAssignment(row) && <Button size="sm" variant="ghost" onClick={() => openEditAssignment(row)}>{t('common.edit')}</Button>}
                        {canDeleteAssignment(row) && <Button size="sm" variant="ghost" onClick={() => handleDeleteAssignment(row)}>{t('common.delete')}</Button>}
                      </div>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>

        <Pagination meta={assignments.meta} loading={assignments.loading} onPrevious={() => loadAssignments(Math.max(0, assignments.meta.skip - assignments.meta.limit))} onNext={() => loadAssignments(assignments.meta.skip + assignments.meta.limit)} t={t} />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <PageHeader
        title={t('schedule.title')}
        subtitle={t('schedule.subtitle')}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => activeTab === 'workShifts' ? loadWorkShifts(workShifts.meta.skip) : loadAssignments(assignments.meta.skip)}>
              {t('common.refresh')}
            </Button>
            {canManage && activeTab === 'workShifts' && <Button onClick={openCreateWorkShift}>{t('schedule.actions.createWorkShift')}</Button>}
            {canManage && activeTab === 'assignments' && <Button onClick={openCreateAssignment} disabled={dependenciesLoading}>{t('schedule.actions.createAssignment')}</Button>}
          </div>
        )}
      />

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto border-b border-gray-200 px-4 pt-4">
          <div className="flex min-w-max gap-2">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
              >
                {t(`schedule.tabs.${tab}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4">
          {activeTab === 'workShifts' ? renderWorkShiftsTab() : renderAssignmentsTab()}
        </div>
      </Card>

      <ModalShell open={workShiftModalOpen} title={editingWorkShift ? t('schedule.workShifts.editTitle') : t('schedule.workShifts.createTitle')} onClose={closeWorkShiftModal}>
        <form onSubmit={handleWorkShiftSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label={t('schedule.form.shiftCode')} required error={workShiftErrors.shift_code}>
            <input className={INPUT_CLASS} value={workShiftForm.shift_code} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, shift_code: event.target.value }))} maxLength={30} />
          </FormField>
          <FormField label={t('schedule.form.shiftName')} required error={workShiftErrors.shift_name}>
            <input className={INPUT_CLASS} value={workShiftForm.shift_name} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, shift_name: event.target.value }))} maxLength={100} />
          </FormField>
          <FormField label={t('schedule.form.defaultStartTime')} required error={workShiftErrors.default_start_time}>
            <input type="time" className={INPUT_CLASS} value={workShiftForm.default_start_time} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, default_start_time: event.target.value }))} />
          </FormField>
          <FormField label={t('schedule.form.defaultEndTime')} required error={workShiftErrors.default_end_time}>
            <input type="time" className={INPUT_CLASS} value={workShiftForm.default_end_time} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, default_end_time: event.target.value }))} />
          </FormField>
          <FormField label={t('schedule.form.description')} error={workShiftErrors.description} className="md:col-span-2">
            <textarea rows="3" className={INPUT_CLASS} value={workShiftForm.description} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, description: event.target.value }))} maxLength={500} />
          </FormField>
          <label className="md:col-span-2 flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={workShiftForm.is_active} onChange={(event) => setWorkShiftForm((previous) => ({ ...previous, is_active: event.target.checked }))} />
            {t('schedule.form.isActive')}
          </label>
          <div className="md:col-span-2 flex justify-end gap-3">
            <Button variant="secondary" onClick={closeWorkShiftModal} disabled={submittingWorkShift}>{t('common.cancel')}</Button>
            <Button type="submit" loading={submittingWorkShift}>{editingWorkShift ? t('common.save') : t('common.create')}</Button>
          </div>
        </form>
      </ModalShell>

      <ModalShell open={assignmentModalOpen} title={editingAssignment ? t('schedule.assignments.editTitle') : t('schedule.assignments.createTitle')} onClose={closeAssignmentModal} maxWidth="max-w-4xl">
        <form onSubmit={handleAssignmentSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label={t('schedule.form.driver')} required error={assignmentErrors.driver_id}>
            <select className={INPUT_CLASS} value={assignmentForm.driver_id} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, driver_id: event.target.value }))}>
              <option value="">{t('schedule.form.selectDriver')}</option>
              {drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.driver_code} - {driver.full_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('schedule.form.shift')} required error={assignmentErrors.shift_id}>
            <select className={INPUT_CLASS} value={assignmentForm.shift_id} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, shift_id: event.target.value }))}>
              <option value="">{t('schedule.form.selectShift')}</option>
              {activeShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.shift_code} - {shift.shift_name}</option>)}
            </select>
          </FormField>
          <FormField label={t('schedule.form.startDateTime')} required error={assignmentErrors.start_datetime}>
            <input type="datetime-local" className={INPUT_CLASS} value={assignmentForm.start_datetime} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, start_datetime: event.target.value }))} />
          </FormField>
          <FormField label={t('schedule.form.endDateTime')} required error={assignmentErrors.end_datetime}>
            <input type="datetime-local" className={INPUT_CLASS} value={assignmentForm.end_datetime} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, end_datetime: event.target.value }))} />
          </FormField>
          <FormField label={t('schedule.form.assignmentType')} required error={assignmentErrors.assignment_type}>
            <select className={INPUT_CLASS} value={assignmentForm.assignment_type} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, assignment_type: event.target.value }))}>
              {ASSIGNMENT_TYPES.map((type) => <option key={type} value={type}>{translateAssignmentType(t, type)}</option>)}
            </select>
          </FormField>
          <FormField label={t('schedule.form.status')} required error={assignmentErrors.status}>
            <select className={INPUT_CLASS} value={assignmentForm.status} disabled={!editingAssignment} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, status: event.target.value }))}>
              {assignmentStatusOptions.map((status) => <option key={status} value={status}>{translateStatus(t, status)}</option>)}
            </select>
          </FormField>
          <FormField label={t('schedule.form.location')} error={assignmentErrors.location}>
            <input className={INPUT_CLASS} value={assignmentForm.location} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, location: event.target.value }))} maxLength={255} />
          </FormField>
          <FormField label={t('schedule.form.taskDescription')} error={assignmentErrors.task_description}>
            <input className={INPUT_CLASS} value={assignmentForm.task_description} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, task_description: event.target.value }))} maxLength={500} />
          </FormField>
          <FormField label={t('schedule.form.notes')} error={assignmentErrors.notes} className="md:col-span-2">
            <textarea rows="3" className={INPUT_CLASS} value={assignmentForm.notes} onChange={(event) => setAssignmentForm((previous) => ({ ...previous, notes: event.target.value }))} maxLength={500} />
          </FormField>
          <div className="md:col-span-2 flex justify-end gap-3">
            <Button variant="secondary" onClick={closeAssignmentModal} disabled={submittingAssignment}>{t('common.cancel')}</Button>
            <Button type="submit" loading={submittingAssignment}>{editingAssignment ? t('common.save') : t('common.create')}</Button>
          </div>
        </form>
      </ModalShell>
    </div>
  )
}

function Pagination({ meta, loading, onPrevious, onNext, t }) {
  const skip = meta?.skip || 0
  const limit = meta?.limit || LIMIT
  const total = meta?.total || 0
  const hasPrevious = skip > 0
  const hasNext = skip + limit < total

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm text-gray-600">
        {t('schedule.pagination.showing', {
          start: total === 0 ? 0 : skip + 1,
          end: Math.min(skip + limit, total),
          total
        })}
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={!hasPrevious || loading} onClick={onPrevious}>{t('common.previous')}</Button>
        <Button variant="secondary" size="sm" disabled={!hasNext || loading} onClick={onNext}>{t('common.next')}</Button>
      </div>
    </div>
  )
}
