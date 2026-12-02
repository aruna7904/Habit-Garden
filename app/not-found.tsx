import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-garden-50 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="text-7xl mb-4">🌵</div>
        <h1 className="text-5xl font-extrabold text-garden-900 mb-2">404</h1>
        <h2 className="text-xl font-semibold text-garden-700 mb-3">Page not found</h2>
        <p className="text-gray-500 text-sm mb-8">
          This page wandered off into the wilderness. Let&apos;s get you back to your garden.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Link
            href="/dashboard"
            className="px-6 py-3 bg-garden-500 hover:bg-garden-600 text-white font-semibold rounded-xl transition-colors shadow-sm shadow-garden-200"
          >
            🏠 Back to Dashboard
          </Link>
          <Link
            href="/"
            className="px-6 py-3 border border-garden-300 text-garden-700 hover:bg-garden-50 font-semibold rounded-xl transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
