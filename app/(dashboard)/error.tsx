"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-[400px] px-4">
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-3">🥀</div>
        <h2 className="text-lg font-bold text-garden-900 mb-2">Something went wrong</h2>
        <p className="text-sm text-gray-500 mb-5">
          We couldn&apos;t load this page. Your data is safe — give it another try.
        </p>
        <button
          onClick={reset}
          className="px-5 py-2.5 bg-garden-500 hover:bg-garden-600 text-white font-medium rounded-xl text-sm transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
