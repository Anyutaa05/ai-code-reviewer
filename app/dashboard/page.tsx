export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Перевірок</p>
          <p className="text-3xl font-bold">0</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Середній score</p>
          <p className="text-3xl font-bold">—</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Critical issues</p>
          <p className="text-3xl font-bold">0</p>
        </div>
      </div>

      <a
        href="/review"
        className="inline-block rounded-lg bg-black px-6 py-3 text-white"
      >
        + New Code Review
      </a>
            <a href="/history" className="ml-3 inline-block rounded-lg border px-6 py-3">
        Історія
      </a>

    </main>
  );
}
