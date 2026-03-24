import AdminLayout from '../components/AdminLayout'

export default function DashboardPage() {
  return (
    <AdminLayout
      title="Dashboard"
      subtitle="The main operational dashboard is being prepared and will be available in a future update."
    >
      <section className="rounded-[28px] border border-white/10 bg-white/[0.06] p-8 shadow-[0_20px_60px_rgba(2,6,23,0.25)] backdrop-blur-2xl sm:p-10">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-[28px] border border-sky-300/20 bg-sky-400/10 shadow-[0_0_40px_rgba(56,189,248,0.18)]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              className="h-9 w-9 text-sky-300"
              aria-hidden="true"
            >
              <path
                d="M12 8v4l2.5 2.5"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.34em] text-sky-300/70">
            Module Status
          </p>
          <h3 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Coming Soon
          </h3>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            This dashboard page is intentionally left without dummy operational
            data. UAV, user, profile, and docking management are already
            available through the sidebar.
          </p>
        </div>
      </section>
    </AdminLayout>
  )
}
