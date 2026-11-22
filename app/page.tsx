export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-5xl font-bold">AI Code Reviewer</h1>
      <p className="max-w-xl text-lg text-gray-600">
        Встав свій код і отримай аналіз помилок, безпеки та якості за секунди.
      </p>
      <div className="flex gap-4">
        <a href="/login" className="rounded-lg bg-black px-6 py-3 text-white">
          Увійти
        </a>
        <a href="/dashboard" className="rounded-lg border px-6 py-3">
          Dashboard
        </a>
      </div>
    </main>
  );
}
