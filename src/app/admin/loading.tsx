import { Skeleton } from "@/components/ui/feedback";

export default function AdminLoading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
      aria-busy="true"
      aria-label="Memuat halaman administrator"
    >
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <div className="grid min-w-0 grid-cols-1 gap-2 border-b border-border pb-5">
          <Skeleton className="h-3 w-1/3 max-w-40" />
          <Skeleton className="h-9 w-2/3 max-w-80" />
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        <div className="admin-kpi-strip">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="admin-kpi-card min-w-0 gap-2">
              <Skeleton className="h-3 w-2/3 max-w-24" />
              <Skeleton className="h-7 w-1/2 max-w-16" />
            </div>
          ))}
        </div>
        <div className="admin-toolbar">
          <Skeleton className="h-10 min-w-0 flex-1 basis-40" />
          <Skeleton className="h-10 w-32 max-w-full" />
          <Skeleton className="h-10 w-32 max-w-full" />
        </div>
        <div className="admin-panel grid min-w-0 grid-cols-1 gap-3 overflow-hidden p-4">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
            >
              <div className="grid min-w-0 flex-1 basis-40 grid-cols-1 gap-1.5">
                <Skeleton className="h-4 w-2/3 max-w-52" />
                <Skeleton className="h-3 w-full max-w-xs" />
              </div>
              <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
              <Skeleton className="h-8 w-20 shrink-0 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
