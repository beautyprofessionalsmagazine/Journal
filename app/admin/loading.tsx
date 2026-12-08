export default function AdminLoading() {
  return (
    <div
      className="admin-workspace min-h-screen"
      role="status"
      aria-busy="true"
      aria-label="Загрузка панели"
    >
      <div className="border-b border-[var(--border-subtle)] bg-white px-6 py-5">
        <div className="h-6 w-48 bg-[var(--surface-alt)]" />
      </div>
      <div
        className="flex flex-wrap gap-4 border-b border-[var(--border-subtle)] px-6 py-3"
        aria-hidden="true"
      >
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="h-8 w-24 bg-[var(--surface-alt)]" />
        ))}
      </div>
      <main className="mx-auto max-w-[1440px] space-y-6 p-6" aria-hidden="true">
        <div className="h-14 max-w-xl bg-[var(--surface-alt)]" />
        <div className="h-96 border border-[var(--border-subtle)] bg-white" />
      </main>
    </div>
  );
}
