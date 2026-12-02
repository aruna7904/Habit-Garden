import Spinner from "@/components/ui/Spinner";

export default function DashboardLoading() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center space-y-3">
        <Spinner size={36} />
        <p className="text-sm text-gray-400 font-medium">Loading your garden…</p>
      </div>
    </div>
  );
}
