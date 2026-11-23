const colors = [
  "bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600",
  "bg-sky-600", "bg-violet-600", "bg-teal-600", "bg-pink-600",
];

export function avatarColor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return colors[h % colors.length];
}

export function initial(name?: string | null) {
  return (name?.trim().charAt(0) || "?").toUpperCase();
}
