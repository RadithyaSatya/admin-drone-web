import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import SatelliteLocationMap from '../components/SatelliteLocationMap'
import {
  ApiError,
  apiRequest,
  clearAuthToken,
  getApiErrorMessage,
  resolveApiAssetUrl,
} from '../lib/api'
import type {
  CreateDockingPayload,
  Docking,
  UavDetail,
  UpdateDockingPayload,
} from '../types/uav'

type DockingFormState = {
  name: string
  location_name: string
  latitude: string
  longitude: string
  is_primary: boolean
  is_active: boolean
}

type MutationResponse = {
  id?: number
  message: string
}

type UploadResponse = {
  uav_id: number
  image_url: string
  message: string
}

const initialDockingForm: DockingFormState = {
  name: '',
  location_name: '',
  latitude: '',
  longitude: '',
  is_primary: false,
  is_active: true,
}

function formatDateTime(value: string | null | undefined) {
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

function formatNumber(value: number | null | undefined, suffix = '') {
  if (value == null) {
    return '-'
  }

  return `${value}${suffix}`
}

function parseCoordinate(value: string) {
  if (!value.trim()) {
    return null
  }

  return Number(value)
}

function isValidCoordinatePair(latitude: number | null, longitude: number | null) {
  return latitude != null && longitude != null && !Number.isNaN(latitude) && !Number.isNaN(longitude)
}

function buildDockingFormState(docking?: Docking | null): DockingFormState {
  if (!docking) {
    return initialDockingForm
  }

  return {
    name: docking.name ?? '',
    location_name: docking.location_name ?? '',
    latitude: docking.latitude == null ? '' : String(docking.latitude),
    longitude: docking.longitude == null ? '' : String(docking.longitude),
    is_primary: docking.is_primary,
    is_active: docking.is_active,
  }
}

export default function UavDetailPage() {
  const navigate = useNavigate()
  const params = useParams<{ id: string }>()
  const uavId = Number(params.id)
  const [detail, setDetail] = useState<UavDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(true)
  const [detailError, setDetailError] = useState('')
  const [editingDocking, setEditingDocking] = useState<Docking | null>(null)
  const [dockingForm, setDockingForm] = useState<DockingFormState>(initialDockingForm)
  const [savingDocking, setSavingDocking] = useState(false)
  const [dockingError, setDockingError] = useState('')
  const [dockingSuccess, setDockingSuccess] = useState('')
  const [deletingDockingId, setDeletingDockingId] = useState<number | null>(null)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const imageUrl = resolveApiAssetUrl(detail?.image_url)
  const selectedLatitude = parseCoordinate(dockingForm.latitude)
  const selectedLongitude = parseCoordinate(dockingForm.longitude)
  const mapLatitude = isValidCoordinatePair(selectedLatitude, selectedLongitude)
    ? selectedLatitude
    : null
  const mapLongitude = isValidCoordinatePair(selectedLatitude, selectedLongitude)
    ? selectedLongitude
    : null

  const handleUnauthorized = () => {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const loadDetail = async () => {
    if (!Number.isFinite(uavId)) {
      setDetailError('Invalid UAV id')
      setLoadingDetail(false)
      return
    }

    setLoadingDetail(true)
    setDetailError('')

    try {
      const response = await apiRequest<UavDetail>(
        `/uavs/${uavId}`,
        { method: 'GET' },
        { auth: true },
      )

      setDetail(response)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setDetailError('No access to this UAV')
        return
      }

      if (error instanceof ApiError && error.status === 404) {
        setDetailError('UAV not found')
        return
      }

      setDetailError(getApiErrorMessage(error, 'Failed to load UAV detail'))
    } finally {
      setLoadingDetail(false)
    }
  }

  useEffect(() => {
    void loadDetail()
  }, [uavId])

  const resetDockingForm = () => {
    setEditingDocking(null)
    setDockingForm(initialDockingForm)
    setDockingError('')
    setDockingSuccess('')
  }

  const handleDockingField = (
    field: keyof DockingFormState,
    value: DockingFormState[keyof DockingFormState],
  ) => {
    setDockingForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const buildDockingCreatePayload = (): CreateDockingPayload => ({
    uav_id: uavId,
    name: dockingForm.name.trim() || null,
    location_name: dockingForm.location_name.trim() || null,
    latitude: parseCoordinate(dockingForm.latitude),
    longitude: parseCoordinate(dockingForm.longitude),
    is_primary: dockingForm.is_primary,
    is_active: dockingForm.is_active,
  })

  const buildDockingUpdatePayload = (): UpdateDockingPayload => ({
    name: dockingForm.name.trim() || null,
    location_name: dockingForm.location_name.trim() || null,
    latitude: parseCoordinate(dockingForm.latitude),
    longitude: parseCoordinate(dockingForm.longitude),
    is_primary: dockingForm.is_primary,
    is_active: dockingForm.is_active,
  })

  const handleSubmitDocking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!Number.isFinite(uavId)) {
      setDockingError('Invalid UAV id')
      return
    }

    const latitude = parseCoordinate(dockingForm.latitude)
    const longitude = parseCoordinate(dockingForm.longitude)

    if (latitude != null && Number.isNaN(latitude)) {
      setDockingError('Latitude must be a valid number')
      setDockingSuccess('')
      return
    }

    if (longitude != null && Number.isNaN(longitude)) {
      setDockingError('Longitude must be a valid number')
      setDockingSuccess('')
      return
    }

    setSavingDocking(true)
    setDockingError('')
    setDockingSuccess('')

    try {
      if (editingDocking) {
        const response = await apiRequest<MutationResponse>(
          `/dockings/${editingDocking.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(buildDockingUpdatePayload()),
          },
          { auth: true },
        )

        resetDockingForm()
        setDockingSuccess(response.message || 'Docking updated successfully')
      } else {
        const response = await apiRequest<MutationResponse>(
          '/dockings',
          {
            method: 'POST',
            body: JSON.stringify(buildDockingCreatePayload()),
          },
          { auth: true },
        )

        resetDockingForm()
        setDockingSuccess(response.message || 'Docking created successfully')
      }
      await loadDetail()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setDockingError('No access to modify docking data')
        return
      }

      if (error instanceof ApiError && error.status === 400) {
        setDockingError(error.message || 'Invalid docking payload')
        return
      }

      setDockingError(getApiErrorMessage(error, 'Failed to save docking'))
    } finally {
      setSavingDocking(false)
    }
  }

  const handleDeleteDocking = async (docking: Docking) => {
    const confirmed = window.confirm(
      `Delete docking "${docking.name || docking.location_name || `#${docking.id}`}"?`,
    )

    if (!confirmed) {
      return
    }

    setDeletingDockingId(docking.id)
    setDockingError('')

    try {
      await apiRequest<MutationResponse>(
        `/dockings/${docking.id}`,
        { method: 'DELETE' },
        { auth: true },
      )

      await loadDetail()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setDockingError('No access to delete docking')
        return
      }

      setDockingError(getApiErrorMessage(error, 'Failed to delete docking'))
    } finally {
      setDeletingDockingId(null)
    }
  }

  const handleQuickDockingUpdate = async (
    docking: Docking,
    payload: UpdateDockingPayload,
  ) => {
    setDockingError('')
    setDockingSuccess('')

    try {
      await apiRequest<MutationResponse>(
        `/dockings/${docking.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        },
        { auth: true },
      )

      await loadDetail()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setDockingError('No access to update docking')
        return
      }

      setDockingError(getApiErrorMessage(error, 'Failed to update docking'))
    }
  }

  const handleUploadImage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!uploadFile) {
      setUploadError('Please choose an image file')
      setUploadSuccess('')
      return
    }

    if (!uploadFile.type.startsWith('image/')) {
      setUploadError('File must be an image')
      setUploadSuccess('')
      return
    }

    if (uploadFile.size > 20 * 1024 * 1024) {
      setUploadError('Image must be smaller than 20MB')
      setUploadSuccess('')
      return
    }

    const formData = new FormData()
    formData.append('file', uploadFile)

    setUploadingImage(true)
    setUploadError('')
    setUploadSuccess('')

    try {
      const response = await apiRequest<UploadResponse>(
        `/uavs/${uavId}/image`,
        {
          method: 'POST',
          body: formData,
        },
        { auth: true },
      )

      setUploadSuccess(response.message || 'Image uploaded successfully')
      setUploadFile(null)
      await loadDetail()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 403) {
        setUploadError('No access to upload UAV image')
        return
      }

      if (error instanceof ApiError && error.status === 400) {
        setUploadError(error.message || 'Invalid upload payload')
        return
      }

      setUploadError(getApiErrorMessage(error, 'Failed to upload image'))
    } finally {
      setUploadingImage(false)
    }
  }

  return (
    <AdminLayout
      title="UAV Detail"
      subtitle="Review UAV detail, live status, upload aircraft image, and manage dockings attached to this aircraft."
    >
      {loadingDetail ? (
        <div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 text-sm text-slate-300 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
          Loading UAV detail...
        </div>
      ) : detailError ? (
        <div className="rounded-[28px] border border-rose-400/20 bg-rose-400/10 p-6 text-sm text-rose-200 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
          {detailError}
        </div>
      ) : detail ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => navigate('/uavs')}
              className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] sm:w-auto"
            >
              Back to UAV List
            </button>
            <button
              type="button"
              onClick={() => void loadDetail()}
              className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] sm:w-auto"
            >
              Refresh Detail
            </button>
          </div>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.8fr)]">
            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                UAV Information
              </p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                {detail.name || detail.serial_number || `UAV #${detail.id}`}
              </h3>

              <div className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Serial Number</p>
                    <p className="mt-2 break-all text-base font-medium text-white">
                      {detail.serial_number || '-'}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Model</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {detail.model || '-'}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Firmware</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {detail.firmware_version || '-'}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Camera</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {detail.camera_spec || '-'}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Max Range</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {formatNumber(detail.max_range_meter, ' m')}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Flight Time</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {formatNumber(detail.max_flight_time_min, ' min')}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Active</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {detail.is_active ? 'Yes' : 'No'}
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                    <p className="text-sm text-slate-400">Created</p>
                    <p className="mt-2 text-base font-medium text-white">
                      {formatDateTime(detail.created_at)}
                    </p>
                  </div>
                </div>

                <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                  <p className="text-sm text-slate-400">UAV Image</p>
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={detail.name || detail.serial_number || 'UAV image'}
                      className="mt-4 h-72 w-full rounded-[20px] object-cover lg:h-96"
                    />
                  ) : (
                    <div className="mt-4 flex h-72 items-center justify-center rounded-[20px] border border-dashed border-white/10 bg-white/[0.03] text-sm text-slate-500 lg:h-96">
                      No image uploaded
                    </div>
                  )}
                </div>
              </div>
            </article>

            <div className="space-y-6">
              <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
                <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                  Live Status
                </p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  Telemetry Snapshot
                </h3>
                <div className="mt-6 grid gap-3 text-sm">
                  <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
                    <span className="text-slate-400">Battery</span>
                    <span className="font-medium text-white">
                      {formatNumber(detail.status?.battery_percent, '%')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
                    <span className="text-slate-400">In Flight</span>
                    <span className="font-medium text-white">
                      {detail.status?.is_in_flight == null
                        ? '-'
                        : detail.status.is_in_flight
                          ? 'Yes'
                          : 'No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
                    <span className="text-slate-400">Docked</span>
                    <span className="font-medium text-white">
                      {detail.status?.is_docked == null
                        ? '-'
                        : detail.status.is_docked
                          ? 'Yes'
                          : 'No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
                    <span className="text-slate-400">Last Heartbeat</span>
                    <span className="font-medium text-white">
                      {formatDateTime(detail.status?.last_heartbeat)}
                    </span>
                  </div>
                </div>
              </article>

              <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
                <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                  Image Upload
                </p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  Upload UAV Image
                </h3>

                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={detail.name || detail.serial_number || 'UAV image'}
                    className="mt-5 h-48 w-full rounded-[24px] object-cover"
                  />
                ) : (
                  <div className="mt-5 flex h-48 items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-white/[0.03] text-sm text-slate-500">
                    Uploaded image will appear here
                  </div>
                )}

                <form onSubmit={handleUploadImage} className="mt-5 space-y-4">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setUploadFile(event.target.files?.[0] ?? null)
                    }
                    className="block w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-sky-400/12 file:px-4 file:py-2 file:text-sm file:font-medium file:text-sky-100"
                  />

                  <div
                    className={`min-h-6 text-sm ${
                      uploadError
                        ? 'text-rose-300'
                        : uploadSuccess
                          ? 'text-emerald-300'
                          : 'text-transparent'
                    }`}
                  >
                    {uploadError || uploadSuccess || 'placeholder'}
                  </div>

                  <button
                    type="submit"
                    disabled={uploadingImage}
                    className="inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] px-5 text-sm font-semibold text-slate-100 transition duration-300 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {uploadingImage ? 'Uploading image...' : 'Upload Image'}
                  </button>
                </form>
              </article>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                    Docking Form
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white">
                    {editingDocking ? 'Edit Docking' : 'Create Docking'}
                  </h3>
                </div>
                {editingDocking ? (
                  <button
                    type="button"
                    onClick={resetDockingForm}
                    className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>

              <form onSubmit={handleSubmitDocking} className="mt-6 space-y-4">
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-200">
                      Docking Location Map
                    </span>
                    <span className="text-xs text-slate-500">
                      Click map to set latitude and longitude
                    </span>
                  </div>
                  <SatelliteLocationMap
                    latitude={mapLatitude}
                    longitude={mapLongitude}
                    onChange={(latitude, longitude) => {
                      handleDockingField('latitude', latitude.toFixed(6))
                      handleDockingField('longitude', longitude.toFixed(6))
                    }}
                  />
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Docking Name
                  </span>
                  <input
                    value={dockingForm.name}
                    onChange={(event) =>
                      handleDockingField('name', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="Hangar Alpha"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Location Name
                  </span>
                  <input
                    value={dockingForm.location_name}
                    onChange={(event) =>
                      handleDockingField('location_name', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="West Pad"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Latitude
                    </span>
                    <input
                      value={dockingForm.latitude}
                      onChange={(event) =>
                        handleDockingField('latitude', event.target.value)
                      }
                      type="number"
                      step="any"
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                      placeholder="-6.200000"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Longitude
                    </span>
                    <input
                      value={dockingForm.longitude}
                      onChange={(event) =>
                        handleDockingField('longitude', event.target.value)
                      }
                      type="number"
                      step="any"
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                      placeholder="106.816666"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-200">
                    <input
                      checked={dockingForm.is_primary}
                      onChange={(event) =>
                        handleDockingField('is_primary', event.target.checked)
                      }
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/20 bg-slate-950/50 text-sky-400 focus:ring-2 focus:ring-sky-400/30 focus:ring-offset-0"
                    />
                    <span>Primary docking</span>
                  </label>
                  <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-200">
                    <input
                      checked={dockingForm.is_active}
                      onChange={(event) =>
                        handleDockingField('is_active', event.target.checked)
                      }
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/20 bg-slate-950/50 text-sky-400 focus:ring-2 focus:ring-sky-400/30 focus:ring-offset-0"
                    />
                    <span>Docking active</span>
                  </label>
                </div>

                <div
                  className={`min-h-6 text-sm ${
                    dockingError
                      ? 'text-rose-300'
                      : dockingSuccess
                        ? 'text-emerald-300'
                        : 'text-transparent'
                  }`}
                >
                  {dockingError || dockingSuccess || 'placeholder'}
                </div>

                <button
                  type="submit"
                  disabled={savingDocking}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 px-5 text-sm font-semibold text-slate-950 shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {savingDocking
                    ? editingDocking
                      ? 'Saving docking...'
                      : 'Creating docking...'
                    : editingDocking
                      ? 'Save Docking'
                      : 'Create Docking'}
                </button>
              </form>
            </article>

            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                    Docking Registry
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white">
                    Attached Dockings
                  </h3>
                </div>
                <p className="text-sm text-slate-400">
                  Refetched from UAV detail after each mutation
                </p>
              </div>

              <div className="mt-6 space-y-4">
                {(detail.dockings ?? []).length === 0 ? (
                  <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-6 text-sm text-slate-300">
                    No docking registered for this UAV yet.
                  </div>
                ) : (
                  detail.dockings?.map((docking) => (
                    <div
                      key={docking.id}
                      className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap gap-2">
                            <span className="text-base font-semibold text-white">
                              {docking.name || docking.location_name || `Docking #${docking.id}`}
                            </span>
                            {docking.is_primary ? (
                              <span className="rounded-full bg-sky-400/12 px-3 py-1 text-xs font-medium text-sky-100">
                                Primary
                              </span>
                            ) : null}
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                docking.is_active
                                  ? 'bg-emerald-400/12 text-emerald-300'
                                  : 'bg-slate-700/50 text-slate-300'
                              }`}
                            >
                              {docking.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <p className="mt-2 break-all text-sm text-slate-400">
                            {docking.location_name || '-'}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDocking(docking)
                              setDockingForm(buildDockingFormState(docking))
                              setDockingError('')
                              setDockingSuccess('')
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                            className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickDockingUpdate(docking, {
                                is_primary: !docking.is_primary,
                              })
                            }
                            className="rounded-xl border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-xs font-medium text-sky-100 transition duration-200 hover:bg-sky-400/15"
                          >
                            {docking.is_primary ? 'Unset Primary' : 'Set Primary'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickDockingUpdate(docking, {
                                is_active: !docking.is_active,
                              })
                            }
                            className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                          >
                            {docking.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteDocking(docking)}
                            disabled={deletingDockingId === docking.id}
                            className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs font-medium text-rose-200 transition duration-200 hover:bg-rose-400/15 disabled:opacity-60"
                          >
                            {deletingDockingId === docking.id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <div className="overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] p-2 sm:col-span-2 xl:col-span-3">
                          {isValidCoordinatePair(docking.latitude ?? null, docking.longitude ?? null) ? (
                            <SatelliteLocationMap
                              latitude={docking.latitude ?? null}
                              longitude={docking.longitude ?? null}
                              heightClassName="h-48"
                            />
                          ) : (
                            <div className="flex h-48 items-center justify-center rounded-[18px] border border-dashed border-white/10 bg-slate-950/35 text-sm text-slate-500">
                              No location coordinates available
                            </div>
                          )}
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Latitude</p>
                          <p className="mt-1 text-slate-200">
                            {docking.latitude ?? '-'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Longitude</p>
                          <p className="mt-1 text-slate-200">
                            {docking.longitude ?? '-'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Created</p>
                          <p className="mt-1 text-slate-200">
                            {formatDateTime(docking.created_at)}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Door Open</p>
                          <p className="mt-1 text-slate-200">
                            {docking.status?.door_open == null
                              ? '-'
                              : docking.status.door_open
                                ? 'Yes'
                                : 'No'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Drone Present</p>
                          <p className="mt-1 text-slate-200">
                            {docking.status?.drone_present == null
                              ? '-'
                              : docking.status.drone_present
                                ? 'Yes'
                                : 'No'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Charging</p>
                          <p className="mt-1 text-slate-200">
                            {docking.status?.charging == null
                              ? '-'
                              : docking.status.charging
                                ? 'Yes'
                                : 'No'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Temperature</p>
                          <p className="mt-1 text-slate-200">
                            {formatNumber(docking.status?.temperature, '°C')}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Online</p>
                          <p className="mt-1 text-slate-200">
                            {docking.status?.is_online == null
                              ? '-'
                              : docking.status.is_online
                                ? 'Yes'
                                : 'No'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                          <p className="text-slate-500">Last Heartbeat</p>
                          <p className="mt-1 text-slate-200">
                            {formatDateTime(docking.status?.last_heartbeat)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          </section>
        </div>
      ) : null}
    </AdminLayout>
  )
}
