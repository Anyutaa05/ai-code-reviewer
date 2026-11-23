import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-7xl font-bold text-indigo-600">404</p>
      <h1 className="text-2xl font-bold">Сторінку не знайдено</h1>
      <p className="max-w-md text-slate-500">
        Можливо, адресу введено з помилкою або сторінку було видалено.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
      >
        На головну
      </Link>
    </main>
  );
}
