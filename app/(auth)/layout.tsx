import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-garden-50 via-cream-50 to-garden-100 flex flex-col">
      {/* Top bar */}
      <header className="px-6 py-4">
        <Link href="/" className="inline-flex items-center gap-2 group">
          <span className="text-2xl transition-transform group-hover:scale-110 duration-200">🌱</span>
          <span className="text-lg font-bold text-garden-800 group-hover:text-garden-600 transition-colors">
            Habit Garden
          </span>
        </Link>
      </header>

      {/* Centred card area */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Habit Garden — Grow your best self 🌿
      </footer>
    </div>
  );
}
