export default function RootLoading() {
  return (
    <div className="min-h-screen bg-garden-50 flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="text-5xl animate-bounce">🌱</div>
        <div className="flex gap-1 justify-center">
          <span className="w-2 h-2 bg-garden-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 bg-garden-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 bg-garden-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
        <p className="text-garden-600 font-semibold text-sm">Growing…</p>
      </div>
    </div>
  );
}
