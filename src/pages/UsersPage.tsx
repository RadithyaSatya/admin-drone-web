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
import type { PaginatedUsersResponse, User } from '../types/user'

type CreateUserResponse = {
  id: number
  message: string
}

type CreateUserForm = {
  email: string
  dob: string
  phone: string
  username: string
  pilot_cert: string
  password: string
}

const initialCreateForm: CreateUserForm = {
  email: '',
  dob: '',
  phone: '',
  username: '',
  pilot_cert: '',
  password: '',
}

function formatDate(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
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

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export default function UsersPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [usersResponse, setUsersResponse] = useState<PaginatedUsersResponse | null>(
    null,
  )
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [createForm, setCreateForm] = useState<CreateUserForm>(initialCreateForm)
  const [creatingUser, setCreatingUser] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')

  const loadUsers = async (targetPage: number) => {
    setLoadingUsers(true)
    setUsersError('')

    try {
      const response = await apiRequest<PaginatedUsersResponse>(
        `/users?page=${targetPage}&limit=10`,
        { method: 'GET' },
        { auth: true },
      )

      setUsersResponse(response)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }

      setUsersError(getApiErrorMessage(error, 'Failed to load user list'))
    } finally {
      setLoadingUsers(false)
    }
  }

  useEffect(() => {
    void loadUsers(page)
  }, [page])

  const handleCreateChange = (
    field: keyof CreateUserForm,
    value: CreateUserForm[keyof CreateUserForm],
  ) => {
    setCreateForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const email = createForm.email.trim()
    const username = createForm.username.trim()

    if (!email || !username) {
      setCreateError('Email and username are required')
      setCreateSuccess('')
      return
    }

    if (!createForm.password.trim()) {
      setCreateError('Password is required')
      setCreateSuccess('')
      return
    }

    if (createForm.dob && !isValidDate(createForm.dob)) {
      setCreateError('Date of birth must use YYYY-MM-DD format')
      setCreateSuccess('')
      return
    }

    setCreatingUser(true)
    setCreateError('')
    setCreateSuccess('')

    try {
      const response = await apiRequest<CreateUserResponse>(
        '/register-user',
        {
          method: 'POST',
          body: JSON.stringify({
            email,
            dob: createForm.dob || undefined,
            phone: createForm.phone.trim() || undefined,
            username,
            pilot_cert: createForm.pilot_cert.trim() || undefined,
            password: createForm.password,
          }),
        },
        { auth: true },
      )

      setCreateForm(initialCreateForm)
      setCreateSuccess(response.message || 'User created successfully')

      if (page === 1) {
        void loadUsers(1)
      } else {
        setPage(1)
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }

      if (error instanceof ApiError && error.status === 409) {
        setCreateError('Email or username already exists')
        return
      }

      if (error instanceof ApiError && error.status === 400) {
        setCreateError(error.message || 'Invalid user payload')
        return
      }

      setCreateError(getApiErrorMessage(error, 'Failed to create user'))
    } finally {
      setCreatingUser(false)
    }
  }

  const users: User[] = usersResponse?.items ?? []
  const pageOffset = ((usersResponse?.page ?? page) - 1) * (usersResponse?.limit ?? 10)

  return (
    <AdminLayout
      title="User Management"
      subtitle="Create operator accounts and review the current user registry connected to the active XFlight backend."
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Total Users</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {usersResponse?.total ?? '-'}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">Across all pages</p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Current Page</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {usersResponse?.page ?? page}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">
              Limit {usersResponse?.limit ?? 10} entries
            </p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Total Pages</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {usersResponse?.total_pages ?? '-'}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">
              Paginated server response
            </p>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-sm text-slate-400">Next Page</p>
            <p className="mt-4 text-3xl font-semibold text-white">
              {usersResponse?.has_next ? 'Yes' : 'No'}
            </p>
            <p className="mt-3 text-sm text-sky-200/75">
              Prev: {usersResponse?.has_prev ? 'Available' : 'None'}
            </p>
          </article>
        </section>

        <section className="space-y-6">
          <article className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
              Create Account
            </p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Register New User
            </h3>

            <form onSubmit={handleCreateUser} className="mt-6 space-y-4">
              <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Email
                  </span>
                  <input
                    value={createForm.email}
                    onChange={(event) =>
                      handleCreateChange('email', event.target.value)
                    }
                    type="email"
                    autoComplete="email"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="user@example.com"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Username
                  </span>
                  <input
                    value={createForm.username}
                    onChange={(event) =>
                      handleCreateChange('username', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="operator01"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Date of Birth
                  </span>
                  <input
                    value={createForm.dob}
                    onChange={(event) =>
                      handleCreateChange('dob', event.target.value)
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
                    value={createForm.phone}
                    onChange={(event) =>
                      handleCreateChange('phone', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="+628123456789"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Pilot Certificate
                  </span>
                  <input
                    value={createForm.pilot_cert}
                    onChange={(event) =>
                      handleCreateChange('pilot_cert', event.target.value)
                    }
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="CERT-001"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-200">
                    Password
                  </span>
                  <input
                    value={createForm.password}
                    onChange={(event) =>
                      handleCreateChange('password', event.target.value)
                    }
                    type="password"
                    autoComplete="new-password"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition duration-200 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-400/10"
                    placeholder="Minimum backend policy applies"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-4 border-t border-white/8 pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div
                  className={`min-h-6 text-sm ${
                    createError
                      ? 'text-rose-300'
                      : createSuccess
                        ? 'text-emerald-300'
                        : 'text-transparent'
                  }`}
                >
                  {createError || createSuccess || 'placeholder'}
                </div>

                <button
                  type="submit"
                  disabled={creatingUser}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 px-6 text-sm font-semibold text-slate-950 shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 lg:w-auto"
                >
                  {creatingUser ? 'Creating user...' : 'Create User'}
                </button>
              </div>
            </form>
          </article>

          <article className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.32em] text-sky-300/70">
                  Registry
                </p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  User Directory
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void loadUsers(page)}
                className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
              >
                Refresh
              </button>
            </div>

            {loadingUsers ? (
              <div className="mt-6 rounded-[24px] border border-white/8 bg-slate-950/35 p-6 text-sm text-slate-300">
                Loading users...
              </div>
            ) : usersError ? (
              <div className="mt-6 rounded-[24px] border border-rose-400/20 bg-rose-400/10 p-6 text-sm text-rose-200">
                {usersError}
              </div>
            ) : (
              <>
                <div className="mt-6 space-y-4">
                  {users.length === 0 ? (
                    <div className="rounded-[24px] border border-white/8 bg-slate-950/35 p-6 text-sm text-slate-300">
                      No users found on this page.
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4 md:hidden">
                        {users.map((user, index) => (
                          <div
                            key={user.id}
                            className="rounded-[24px] border border-white/8 bg-slate-950/35 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                                  No. {pageOffset + index + 1}
                                </p>
                                <p className="truncate text-base font-semibold text-white">
                                  {user.username}
                                </p>
                                <p className="mt-1 break-all text-sm text-slate-400">
                                  {user.email}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                                <p className="text-slate-500">DOB</p>
                                <p className="mt-1 break-words text-slate-200">
                                  {user.dob || '-'}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                                <p className="text-slate-500">Phone</p>
                                <p className="mt-1 break-all text-slate-200">
                                  {user.phone || '-'}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                                <p className="text-slate-500">Pilot Cert</p>
                                <p className="mt-1 break-all text-slate-200">
                                  {user.pilot_cert || '-'}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                                <p className="text-slate-500">Created</p>
                                <p className="mt-1 break-words text-slate-200">
                                  {formatDate(user.created_at)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="hidden md:block">
                        <div className="overflow-x-auto rounded-[24px] border border-white/8">
                          <table className="w-full min-w-full border-collapse text-left text-sm">
                            <thead className="bg-slate-950/55 text-xs uppercase tracking-[0.24em] text-slate-500">
                              <tr>
                                <th className="px-5 py-4 font-medium">No</th>
                                <th className="px-5 py-4 font-medium">User</th>
                                <th className="px-5 py-4 font-medium">Contact</th>
                                <th className="px-5 py-4 font-medium">DOB</th>
                                <th className="px-5 py-4 font-medium">Pilot Cert</th>
                                <th className="px-5 py-4 font-medium">Created</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/8">
                              {users.map((user, index) => (
                                <tr
                                  key={user.id}
                                  className="bg-white/[0.03] align-top transition duration-200 hover:bg-white/[0.05]"
                                >
                                  <td className="px-5 py-4 text-sky-200/85">
                                    {pageOffset + index + 1}
                                  </td>
                                  <td className="px-5 py-4">
                                    <div className="min-w-[160px]">
                                      <p className="font-medium text-white">
                                        {user.username}
                                      </p>
                                    </div>
                                  </td>
                                  <td className="px-5 py-4">
                                    <div className="min-w-[220px]">
                                      <p className="break-all text-slate-300">
                                        {user.email}
                                      </p>
                                      <p className="mt-1 break-all text-xs text-slate-500">
                                        {user.phone || '-'}
                                      </p>
                                    </div>
                                  </td>
                                  <td className="px-5 py-4 text-slate-300">
                                    {formatDate(user.dob)}
                                  </td>
                                  <td className="px-5 py-4 text-slate-300">
                                    <span className="break-all">
                                      {user.pilot_cert || '-'}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4 text-slate-300">
                                    {formatDateTime(user.created_at)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-400">
                    Page {usersResponse?.page ?? page} of{' '}
                    {usersResponse?.total_pages ?? 1}
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      disabled={!usersResponse?.has_prev}
                      onClick={() =>
                        usersResponse?.prev_page && setPage(usersResponse.prev_page)
                      }
                      className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={!usersResponse?.has_next}
                      onClick={() =>
                        usersResponse?.next_page && setPage(usersResponse.next_page)
                      }
                      className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </article>
        </section>
      </div>
    </AdminLayout>
  )
}
