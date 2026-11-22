export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-4 rounded-xl border p-6">
        <h1 className="text-2xl font-bold">Вхід</h1>
        <input
          type="email"
          placeholder="Email"
          className="w-full rounded-lg border p-3"
        />
        <input
          type="password"
          placeholder="Пароль"
          className="w-full rounded-lg border p-3"
        />
        <button className="w-full rounded-lg bg-black p-3 text-white">
          Увійти
        </button>
        <a href="/" className="block text-center text-sm text-gray-500">
          ← На головну
        </a>
      </div>
    </main>
  );
}
