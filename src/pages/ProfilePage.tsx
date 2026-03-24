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
import type { User } from '../types/user'

type ProfileFormState = {
  email: string
  username: string
  dob: string
  phone: string
  pilot_cert: string
}

type PasswordFormState = {
  current_password: string
  new_password: string
}

type PasswordResponse = {
  message: string
}

const initialProfileForm: ProfileFormState = {
  email: '',
  username: '',
  dob: '',
  phone: '',
  pilot_cert: '',
}

const initialPasswordForm: PasswordFormState = {
  current_password: '',
  new_password: '',
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function normalizeDateInput(value: string | null) {
  if (!value) {
    return ''
  }

  const datePart = value.split('T')[0]
  return isValidDate(datePart) ? datePart : ''
}

function buildProfileForm(user: User): ProfileFormState {
  return {
    email: user.email,
    username: user.username,
    dob: normalizeDateInput(user.dob),
    phone: user.phone ?? '',
    pilot_cert: user.pilot_cert ?? '',
  }
}

function formatBirthDate(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<User | null>(null)
  const [profileForm, setProfileForm] = useState<ProfileFormState>(initialProfileForm)
  const [passwordForm, setPasswordForm] =
    useState<PasswordFormState>(initialPasswordForm)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [saveProfileError, setSaveProfileError] = useState('')
  const [saveProfileSuccess, setSaveProfileSuccess] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  const handleUnauthorized = () => {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const loadProfile = async () => {
    setLoadingProfile(true)
    setProfileError('')

    try {
      const response = await apiRequest<User>(
        '/users/me',
        { method: 'GET' },
        { auth: true },
      )

      setProfile(response)
      setProfileForm(buildProfileForm(response))
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      setProfileError(getApiErrorMessage(error, 'Failed to load profile'))
    } finally {
      setLoadingProfile(false)
    }
  }

  useEffect(() => {
    void loadProfile()
  }, [])

  const handleProfileField = (
    field: keyof ProfileFormState,
    value: ProfileFormState[keyof ProfileFormState],
  ) => {
    setProfileForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handlePasswordField = (
    field: keyof PasswordFormState,
    value: PasswordFormState[keyof PasswordFormState],
  ) => {
    setPasswordForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!profile) {
      return
    }

    const payload: Partial<ProfileFormState> = {}
    const trimmedEmail = profileForm.email.trim()
    const trimmedUsername = profileForm.username.trim()
    const normalizedDob = profileForm.dob.trim()
    const normalizedPhone = profileForm.phone.trim()
    const normalizedPilotCert = profileForm.pilot_cert.trim()

    if (trimmedEmail !== profile.email) {
      if (!trimmedEmail) {
        setSaveProfileError('Email cannot be empty')
        setSaveProfileSuccess('')
        return
      }

      payload.email = trimmedEmail
    }

    if (trimmedUsername !== profile.username) {
      if (!trimmedUsername) {
        setSaveProfileError('Username cannot be empty')
        setSaveProfileSuccess('')
        return
      }

      payload.username = trimmedUsername
    }

    if (normalizedDob !== (profile.dob ?? '')) {
      if (normalizedDob && !isValidDate(normalizedDob)) {
        setSaveProfileError('Date of birth must use YYYY-MM-DD format')
        setSaveProfileSuccess('')
        return
      }

      payload.dob = normalizedDob
    }

    if (normalizedPhone !== (profile.phone ?? '')) {
      payload.phone = normalizedPhone
    }

    if (normalizedPilotCert !== (profile.pilot_cert ?? '')) {
      payload.pilot_cert = normalizedPilotCert
    }

    if (Object.keys(payload).length === 0) {
      setSaveProfileError('No changes to update')
      setSaveProfileSuccess('')
      return
    }

    setSavingProfile(true)
    setSaveProfileError('')
    setSaveProfileSuccess('')

    try {
      const response = await apiRequest<User>(
        '/users/me',
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        },
        { auth: true },
      )

      setProfile(response)
      setProfileForm(buildProfileForm(response))
      setSaveProfileSuccess('Profile updated successfully')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized()
        return
      }

      if (error instanceof ApiError && error.status === 409) {
        setSaveProfileError('Email or username already exists')
        return
      }

      setSaveProfileError(getApiErrorMessage(error, 'Failed to update profile'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!passwordForm.current_password || !passwordForm.new_password) {
      setPasswordError('Current password and new password are required')
      setPasswordSuccess('')
      return
    }

    setChangingPassword(true)
    setPasswordError('')
    setPasswordSuccess('')

    try {
      const response = await apiRequest<PasswordResponse>(
        '/users/me/password',
        {
          method: 'PATCH',
          body: JSON.stringify(passwordForm),
        },
        { auth: true },
      )

      setPasswordForm(initialPasswordForm)
      setPasswordSuccess(response.message || 'Password updated successfully')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setPasswordError(error.message || 'Current password is incorrect')
        return
      }

      if (error instanceof ApiError && error.status === 404) {
        setPasswordError('User not found')
        return
      }

      setPasswordError(getApiErrorMessage(error, 'Failed to update password'))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <AdminLayout
      title="My Profile"
      subtitle="Review the authenticated user record, update personal details, and manage account password from the active XFlight session."
    >
      {loadingProfile ? (
        <div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 text-sm text-slate-300 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
          Loading profile...
        </div>
      ) : profileError ? (
        <div className="rounded-[28px] border border-rose-400/20 bg-rose-400/10 p-6 text-sm text-rose-200 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
          {profileError}
        </div>
      ) : profile ? (
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="space-y-6">
            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <div className="flex items-start gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-sky-400 via-blue-500 to-blue-700 text-2xl font-semibold text-slate-950 shadow-[0_0_40px_rgba(56,189,248,0.2)]">
                  {profile.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                    Active Identity
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-white">
                    {profile.username}
                  </h3>
                  <p className="mt-2 break-all text-sm text-slate-300">
                    {profile.email}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                  <p className="text-sm text-slate-400">Date of Birth</p>
                  <p className="mt-2 text-base font-medium text-white">
                    {formatBirthDate(profile.dob)}
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4">
                  <p className="text-sm text-slate-400">Phone</p>
                  <p className="mt-2 text-base font-medium text-white">
                    {profile.phone || '-'}
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4 sm:col-span-2">
                  <p className="text-sm text-slate-400">Pilot Certificate</p>
                  <p className="mt-2 text-base font-medium text-white">
                    {profile.pilot_cert || '-'}
                  </p>
                </div>
              </div>
            </article>
          </section>

          <section className="space-y-6">
            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                Edit Profile
              </p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Update My Details
              </h3>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Email
                    </span>
                    <input
                      value={profileForm.email}
                      onChange={(event) =>
                        handleProfileField('email', event.target.value)
                      }
                      type="email"
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Username
                    </span>
                    <input
                      value={profileForm.username}
                      onChange={(event) =>
                        handleProfileField('username', event.target.value)
                      }
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Date of Birth
                    </span>
                    <input
                      value={profileForm.dob}
                      onChange={(event) =>
                        handleProfileField('dob', event.target.value)
                      }
                      type="date"
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-200">
                      Phone
                    </span>
                    <input
                      value={profileForm.phone}
                      onChange={(event) =>
                        handleProfileField('phone', event.target.value)
                      }
                      className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                      placeholder="Empty string allowed"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Pilot Certificate
                  </span>
                  <input
                    value={profileForm.pilot_cert}
                    onChange={(event) =>
                      handleProfileField('pilot_cert', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="Empty string allowed"
                  />
                </label>

                <div
                  className={`min-h-6 text-sm ${
                    saveProfileError
                      ? 'text-rose-300'
                      : saveProfileSuccess
                        ? 'text-emerald-300'
                        : 'text-transparent'
                  }`}
                >
                  {saveProfileError || saveProfileSuccess || 'placeholder'}
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 px-5 text-sm font-semibold text-slate-950 shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {savingProfile ? 'Saving changes...' : 'Save Profile'}
                </button>
              </form>
            </article>

            <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
              <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                Security
              </p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Change Password
              </h3>

              <form onSubmit={handleChangePassword} className="mt-6 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Current Password
                  </span>
                  <input
                    value={passwordForm.current_password}
                    onChange={(event) =>
                      handlePasswordField('current_password', event.target.value)
                    }
                    type="password"
                    autoComplete="current-password"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    New Password
                  </span>
                  <input
                    value={passwordForm.new_password}
                    onChange={(event) =>
                      handlePasswordField('new_password', event.target.value)
                    }
                    type="password"
                    autoComplete="new-password"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                  />
                </label>

                <div
                  className={`min-h-6 text-sm ${
                    passwordError
                      ? 'text-rose-300'
                      : passwordSuccess
                        ? 'text-emerald-300'
                        : 'text-transparent'
                  }`}
                >
                  {passwordError || passwordSuccess || 'placeholder'}
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] px-5 text-sm font-semibold text-slate-100 transition duration-300 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {changingPassword ? 'Updating password...' : 'Change Password'}
                </button>
              </form>
            </article>
          </section>
        </div>
      ) : null}
    </AdminLayout>
  )
}
