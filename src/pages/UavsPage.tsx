import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import {
  ApiError,
  apiRequest,
  clearAuthToken,
  getApiErrorMessage,
} from '../lib/api'
import type {
  CreateOrUpdateUavPayload,
  PaginationResponse,
  Uav,
} from '../types/uav'

type UavFormState = {
  serial_number: string
  name: string
  model: string
  firmware_version: string
  camera_spec: string
  max_range_meter: string
  max_flight_time_min: string
  is_active: boolean
}

type MutationResponse = {
  id?: number
  message: string
}

const initialUavForm: UavFormState = {
  serial_number: '',
  name: '',
  model: '',
  firmware_version: '',
  camera_spec: '',
  max_range_meter: '',
  max_flight_time_min: '',
  is_active: true,
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" className="h-4 w-4">
      <path
        d="M1.667 10S4.697 4.167 10 4.167 18.333 10 18.333 10 15.303 15.833 10 15.833 1.667 10 1.667 10Z"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" className="h-4 w-4">
      <path
        d="m14.167 2.5 3.333 3.333M3.333 16.667l2.82-.513a2.5 2.5 0 0 0 1.306-.695l8.194-8.193a1.667 1.667 0 0 0 0-2.357l-.562-.562a1.667 1.667 0 0 0-2.357 0L4.54 12.54a2.5 2.5 0 0 0-.694 1.307l-.513 2.82Z"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" className="h-4 w-4">
      <path
        d="M3.333 5h13.334M8.333 8.333v5M11.667 8.333v5M5.833 5l.234 10.058A1.667 1.667 0 0 0 7.733 16.667h4.534a1.667 1.667 0 0 0 1.666-1.609L14.167 5M7.5 5V3.333c0-.46.373-.833.833-.833h3.334c.46 0 .833.373.833.833V5"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function formatDateTime(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatBattery(value: number | null | undefined) {
  return value == null ? '-' : `${value}%`
}

function formatDocked(value: boolean | null | undefined) {
  if (value == null) {
    return '-'
  }

  return value ? 'Docked' : 'Undocked'
}

function buildUavFormState(uav?: Uav | null): UavFormState {
  if (!uav) {
    return initialUavForm
  }

  return {
    serial_number: uav.serial_number ?? '',
    name: uav.name ?? '',
    model: uav.model ?? '',
    firmware_version: uav.firmware_version ?? '',
    camera_spec: uav.camera_spec ?? '',
    max_range_meter:
      uav.max_range_meter == null ? '' : String(uav.max_range_meter),
    max_flight_time_min:
      uav.max_flight_time_min == null ? '' : String(uav.max_flight_time_min),
    is_active: uav.is_active,
  }
}

function parseNullableNumber(value: string) {
  if (!value.trim()) {
    return null
  }

  return Number(value)
}

function buildUavPayload(form: UavFormState): CreateOrUpdateUavPayload {
  return {
    serial_number: form.serial_number.trim() || null,
    name: form.name.trim() || null,
    model: form.model.trim() || null,
    firmware_version: form.firmware_version.trim() || null,
    camera_spec: form.camera_spec.trim() || null,
    max_range_meter: parseNullableNumber(form.max_range_meter),
    max_flight_time_min: parseNullableNumber(form.max_flight_time_min),
    is_active: form.is_active,
  }
}

export default function UavsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [uavResponse, setUavResponse] = useState<PaginationResponse<Uav> | null>(
    null,
  )
  const [loadingUavs, setLoadingUavs] = useState(true)
  const [uavError, setUavError] = useState('')
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [editingUav, setEditingUav] = useState<Uav | null>(null)
  const [uavForm, setUavForm] = useState<UavFormState>(initialUavForm)
  const [savingUav, setSavingUav] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const handleUnauthorized = () => {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const loadUavs = async (targetPage: number) => {
    setLoadingUavs(true)
    setUavError('')

    try {
      const response = await apiRequest<PaginationResponse<Uav>>(
        `/uavs?page=${targetPage}&limit=10`,
        { method: 'GET' },
        { auth: true },
      )

      setUavResponse(response)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setUavError('No access to UAV resources')
        return
      }

      setUavError(getApiErrorMessage(error, 'Failed to load UAV list'))
    } finally {
      setLoadingUavs(false)
    }
  }

  useEffect(() => {
    void loadUavs(page)
  }, [page])

  const resetUavForm = () => {
    setFormMode('create')
    setEditingUav(null)
    setUavForm(initialUavForm)
    setSaveError('')
    setSaveSuccess('')
  }

  const handleFormChange = (
    field: keyof UavFormState,
    value: UavFormState[keyof UavFormState],
  ) => {
    setUavForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const validateUavForm = () => {
    const range = parseNullableNumber(uavForm.max_range_meter)
    const flightTime = parseNullableNumber(uavForm.max_flight_time_min)

    if (range != null && range < 0) {
      return 'Max range must be greater than or equal to 0'
    }

    if (flightTime != null && flightTime < 0) {
      return 'Max flight time must be greater than or equal to 0'
    }

    return ''
  }

  const handleSubmitUav = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationError = validateUavForm()

    if (validationError) {
      setSaveError(validationError)
      setSaveSuccess('')
      return
    }

    setSavingUav(true)
    setSaveError('')
    setSaveSuccess('')

    try {
      const payload = buildUavPayload(uavForm)

      if (formMode === 'create') {
        const response = await apiRequest<MutationResponse>(
          '/uavs',
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
          { auth: true },
        )

        resetUavForm()
        setSaveSuccess(response.message || 'UAV created successfully')
      } else if (editingUav) {
        await apiRequest<Uav>(
          `/uavs/${editingUav.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
          { auth: true },
        )

        resetUavForm()
        setSaveSuccess('UAV updated successfully')
      }

      if (page === 1) {
        void loadUavs(1)
      } else {
        setPage(1)
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setSaveError('No access to modify UAV data')
        return
      }

      if (error instanceof ApiError && error.status === 400) {
        setSaveError(error.message || 'Invalid UAV payload')
        return
      }

      setSaveError(getApiErrorMessage(error, 'Failed to save UAV'))
    } finally {
      setSavingUav(false)
    }
  }

  const handleEdit = (uav: Uav) => {
    setFormMode('edit')
    setEditingUav(uav)
    setUavForm(buildUavFormState(uav))
    setSaveError('')
    setSaveSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (uav: Uav) => {
    const confirmed = window.confirm(
      `Delete UAV "${uav.name || uav.serial_number || `#${uav.id}`}"?`,
    )

    if (!confirmed) {
      return
    }

    setDeletingId(uav.id)
    setUavError('')

    try {
      await apiRequest<MutationResponse>(
        `/uavs/${uav.id}`,
        { method: 'DELETE' },
        { auth: true },
      )

      if (uavResponse?.items.length === 1 && page > 1) {
        setPage((current) => current - 1)
      } else {
        void loadUavs(page)
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setUavError('No access to delete this UAV')
        return
      }

      setUavError(getApiErrorMessage(error, 'Failed to delete UAV'))
    } finally {
      setDeletingId(null)
    }
  }

  const uavs = uavResponse?.items ?? []
  const totalActive = uavs.filter((item) => item.is_active).length
  const totalDocked = uavs.filter((item) => item.status?.is_docked).length
  const pageOffset = ((uavResponse?.page ?? page) - 1) * (uavResponse?.limit ?? 10)

  return (
    <AdminLayout
      title="UAV Management"
      subtitle="Manage all UAV assets from the admin console, review owner assignment, and open detail view for docking operations per aircraft."
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Total UAVs</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {uavResponse?.total ?? '-'}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">Across all users</p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Active on Page</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {loadingUavs ? '-' : totalActive}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">Current page snapshot</p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Docked on Page</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {loadingUavs ? '-' : totalDocked}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">Reported by live status</p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Page</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {uavResponse?.page ?? page}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">
              {uavResponse?.total_pages ?? '-'} total pages
            </p>
          </article>
        </section>

        <section>
          <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                  UAV Form
                </p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  {formMode === 'create' ? 'Create UAV' : 'Edit UAV'}
                </h3>
              </div>
              {formMode === 'edit' ? (
                <button
                  type="button"
                  onClick={resetUavForm}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                >
                  Cancel Edit
                </button>
              ) : null}
            </div>

            <form onSubmit={handleSubmitUav} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Serial Number
                  </span>
                  <input
                    value={uavForm.serial_number}
                    onChange={(event) =>
                      handleFormChange('serial_number', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="XF-204-ALPHA"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Name
                  </span>
                  <input
                    value={uavForm.name}
                    onChange={(event) =>
                      handleFormChange('name', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="Survey Hawk"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Model
                  </span>
                  <input
                    value={uavForm.model}
                    onChange={(event) =>
                      handleFormChange('model', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="XF-Aero Mk II"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Firmware Version
                  </span>
                  <input
                    value={uavForm.firmware_version}
                    onChange={(event) =>
                      handleFormChange('firmware_version', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="v2.8.4"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Camera Spec
                  </span>
                  <input
                    value={uavForm.camera_spec}
                    onChange={(event) =>
                      handleFormChange('camera_spec', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="4K gimbal / IR"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Max Range (meter)
                  </span>
                  <input
                    value={uavForm.max_range_meter}
                    onChange={(event) =>
                      handleFormChange('max_range_meter', event.target.value)
                    }
                    type="number"
                    min="0"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="15000"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Max Flight Time (min)
                  </span>
                  <input
                    value={uavForm.max_flight_time_min}
                    onChange={(event) =>
                      handleFormChange('max_flight_time_min', event.target.value)
                    }
                    type="number"
                    min="0"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="38"
                  />
                </label>
                <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-200">
                  <input
                    checked={uavForm.is_active}
                    onChange={(event) =>
                      handleFormChange('is_active', event.target.checked)
                    }
                    type="checkbox"
                    className="h-4 w-4 rounded border-white/20 bg-slate-950/50 text-sky-400 focus:ring-2 focus:ring-sky-400/30 focus:ring-offset-0"
                  />
                  <span>UAV is active</span>
                </label>
              </div>

              <div className="flex flex-col gap-4 border-t border-white/8 pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">
                    UAV image is uploaded later from the UAV detail page.
                  </p>
                  <div
                    className={`min-h-6 text-sm ${
                      saveError
                        ? 'text-rose-300'
                        : saveSuccess
                          ? 'text-emerald-300'
                          : 'text-transparent'
                    }`}
                  >
                    {saveError || saveSuccess || 'placeholder'}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingUav}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 px-6 text-sm font-semibold text-slate-950 shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 lg:w-auto"
                >
                  {savingUav
                    ? formMode === 'create'
                      ? 'Creating UAV...'
                      : 'Saving UAV...'
                    : formMode === 'create'
                      ? 'Create UAV'
                      : 'Save Changes'}
                </button>
              </div>
            </form>
          </article>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                Fleet Registry
              </p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                All UAVs
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void loadUavs(page)}
              className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
            >
              Refresh
            </button>
          </div>

          {loadingUavs ? (
            <div className="mt-6 rounded-[24px] border border-white/8 bg-slate-950/35 p-6 text-sm text-slate-300">
              Loading UAVs...
            </div>
          ) : uavError ? (
            <div className="mt-6 rounded-[24px] border border-rose-400/20 bg-rose-400/10 p-6 text-sm text-rose-200">
              {uavError}
            </div>
          ) : uavs.length === 0 ? (
            <div className="mt-6 rounded-[24px] border border-white/8 bg-slate-950/35 p-6 text-sm text-slate-300">
              No UAV found in the admin registry.
            </div>
          ) : (
            <>
              <div className="mt-6 space-y-4 md:hidden">
                {uavs.map((uav, index) => (
                  <div
                    key={uav.id}
                    className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                          No. {pageOffset + index + 1}
                        </p>
                        <p className="truncate text-base font-semibold text-white">
                          {uav.name || '-'}
                        </p>
                        <p className="mt-1 break-all text-sm text-slate-400">
                          {uav.serial_number || '-'}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          uav.is_active
                            ? 'bg-emerald-400/12 text-emerald-300'
                            : 'bg-slate-700/50 text-slate-300'
                        }`}
                      >
                        {uav.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-slate-500">Owner ID</p>
                        <p className="mt-1 text-slate-200">
                          {uav.owner_id ?? '-'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-slate-500">Model</p>
                        <p className="mt-1 text-slate-200">{uav.model || '-'}</p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-slate-500">Camera</p>
                        <p className="mt-1 text-slate-200">
                          {uav.camera_spec || '-'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-slate-500">Battery</p>
                        <p className="mt-1 text-slate-200">
                          {formatBattery(uav.status?.battery_percent)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-slate-500">Docking</p>
                        <p className="mt-1 text-slate-200">
                          {formatDocked(uav.status?.is_docked)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs text-slate-500">
                      Created {formatDateTime(uav.created_at)}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/uavs/${uav.id}`)}
                        className="rounded-2xl border border-sky-400/20 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-100 transition duration-200 hover:bg-sky-400/15"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(uav)}
                        className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(uav)}
                        disabled={deletingId === uav.id}
                        className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-2 text-sm font-medium text-rose-200 transition duration-200 hover:bg-rose-400/15 disabled:opacity-60"
                      >
                        {deletingId === uav.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 hidden md:block">
                <div className="overflow-x-auto rounded-[24px] border border-white/8">
                  <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
                    <thead className="bg-slate-950/55 text-xs uppercase tracking-[0.24em] text-slate-500">
                      <tr>
                        <th className="px-5 py-4 font-medium">No</th>
                        <th className="px-5 py-4 font-medium">Owner</th>
                        <th className="px-5 py-4 font-medium">Name</th>
                        <th className="px-5 py-4 font-medium">Serial</th>
                        <th className="px-5 py-4 font-medium">Model</th>
                        <th className="px-5 py-4 font-medium">Camera</th>
                        <th className="px-5 py-4 font-medium">Battery</th>
                        <th className="px-5 py-4 font-medium">Docking</th>
                        <th className="px-5 py-4 font-medium">Created</th>
                        <th className="px-5 py-4 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8">
                      {uavs.map((uav, index) => (
                        <tr
                          key={uav.id}
                          className="bg-white/[0.03] align-top transition duration-200 hover:bg-white/[0.05]"
                        >
                          <td className="px-5 py-4 text-sky-200/85">
                            {pageOffset + index + 1}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {uav.owner_id ?? '-'}
                          </td>
                          <td className="px-5 py-4 text-white">
                            {uav.name || '-'}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {uav.serial_number || '-'}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {uav.model || '-'}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {uav.camera_spec || '-'}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {formatBattery(uav.status?.battery_percent)}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {formatDocked(uav.status?.is_docked)}
                          </td>
                          <td className="px-5 py-4 text-slate-300">
                            {formatDateTime(uav.created_at)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => navigate(`/uavs/${uav.id}`)}
                                title="View detail"
                                aria-label={`View detail for ${uav.name || uav.serial_number || 'UAV'}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-100 transition duration-200 hover:bg-sky-400/15"
                              >
                                <EyeIcon />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEdit(uav)}
                                title="Edit UAV"
                                aria-label={`Edit ${uav.name || uav.serial_number || 'UAV'}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                              >
                                <PencilIcon />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(uav)}
                                disabled={deletingId === uav.id}
                                title="Delete UAV"
                                aria-label={`Delete ${uav.name || uav.serial_number || 'UAV'}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/20 bg-rose-400/10 text-rose-200 transition duration-200 hover:bg-rose-400/15 disabled:opacity-60"
                              >
                                {deletingId === uav.id ? (
                                  <span className="h-4 w-4 rounded-full border-2 border-rose-200/30 border-t-rose-200 animate-spin" />
                                ) : (
                                  <TrashIcon />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">
                  Page {uavResponse?.page ?? page} of {uavResponse?.total_pages ?? 1}
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={!uavResponse?.has_prev}
                    onClick={() =>
                      uavResponse?.prev_page && setPage(uavResponse.prev_page)
                    }
                    className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!uavResponse?.has_next}
                    onClick={() =>
                      uavResponse?.next_page && setPage(uavResponse.next_page)
                    }
                    className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}
