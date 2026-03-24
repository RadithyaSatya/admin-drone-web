import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

type AdminLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
}

type NavigationItem = {
  label: string
  to?: string
}

const primaryNavigation: NavigationItem[] = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'UAVs', to: '/uavs' },
  { label: 'Users', to: '/users' },
]

const secondaryNavigation: NavigationItem[] = [
  { label: 'Profile', to: '/profile' },
]

function NavigationLink({ item }: { item: NavigationItem }) {
  return (
    <NavLink
      to={item.to!}
      className={({ isActive }) =>
        `flex items-center justify-between rounded-2xl border px-4 py-3 text-sm transition duration-200 ${
          isActive
            ? 'border-sky-300/30 bg-sky-400/12 text-white shadow-[0_0_30px_rgba(56,189,248,0.12)]'
            : 'border-white/8 bg-white/[0.03] text-slate-300 hover:border-sky-400/20 hover:bg-white/[0.05]'
        }`
      }
    >
      <span>{item.label}</span>
    </NavLink>
  )
}

export default function AdminLayout({
  title,
  subtitle,
  children,
}: AdminLayoutProps) {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('xflight_token')
    navigate('/login')
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(29,78,216,0.18),_transparent_24%),linear-gradient(135deg,_#020617_0%,_#081226_45%,_#0f172a_100%)]" />
      <div className="absolute left-[-8rem] top-12 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
      <div className="absolute bottom-0 right-[-6rem] h-80 w-80 rounded-full bg-blue-700/10 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:70px_70px] opacity-20" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1680px] flex-col gap-6 px-4 py-4 lg:flex-row lg:px-6 xl:px-8">
        <aside className="w-full shrink-0 rounded-[28px] border border-white/10 bg-white/[0.06] p-5 shadow-[0_24px_80px_rgba(2,6,23,0.45)] backdrop-blur-2xl lg:min-h-[calc(100vh-2rem)] lg:w-80">
          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-400/10 shadow-[0_0_40px_rgba(56,189,248,0.18)]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                className="h-7 w-7 text-sky-300"
                aria-hidden="true"
              >
                <path
                  d="M3 14.5 21 6l-6.5 12-2.8-4.2L7.5 17l1.2-4.7L3 14.5Z"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-sky-300/75">
                XFlight
              </p>
              <h1 className="mt-1 text-xl font-semibold text-white">
                Admin Console
              </h1>
            </div>
          </div>

          <nav className="mt-2 space-y-3">
            <p className="px-1 text-xs uppercase tracking-[0.3em] text-slate-500">
              Navigation
            </p>
            {primaryNavigation.map((item) => (
              <NavigationLink key={item.label} item={item} />
            ))}
          </nav>

          <div className="mt-6 space-y-3">
            <p className="px-1 text-xs uppercase tracking-[0.3em] text-slate-500">
              Workspace
            </p>
            {secondaryNavigation.map((item) => (
              <NavigationLink key={item.label} item={item} />
            ))}
          </div>

          <div className="mt-6 rounded-[24px] border border-sky-400/15 bg-sky-400/8 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-sky-200/70">
              Flight Integrity
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              All critical telemetry streams are nominal. No active emergency
              channel alerts in the last 6 hours.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="rounded-[28px] border border-white/10 bg-white/[0.06] px-5 py-4 shadow-[0_20px_60px_rgba(2,6,23,0.35)] backdrop-blur-2xl sm:px-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.34em] text-sky-300/70">
                  UAV Control Dashboard
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
                  {title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
                  {subtitle}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-medium text-slate-200 transition duration-200 hover:border-sky-400/25 hover:bg-white/[0.08]"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  )
}
