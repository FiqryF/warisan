export default function PartnerLoading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      aria-busy="true"
      aria-label="Memuat halaman mitra"
      className="user-content user-feature-page"
    >
      <div className="grid gap-2">
        <div className="partner-skeleton h-3 w-1/4 max-w-28" />
        <div className="partner-skeleton h-8 w-2/3 max-w-72" />
        <div className="partner-skeleton h-4 w-5/6 max-w-96" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((key) => (
          <div key={key} className="partner-panel grid gap-3 p-4">
            <div className="partner-skeleton h-3 w-1/2" />
            <div className="partner-skeleton h-7 w-2/3" />
            <div className="partner-skeleton h-3 w-3/4" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="partner-panel grid gap-3 p-5">
          <div className="partner-skeleton h-5 w-1/3" />
          <div className="partner-skeleton h-52 w-full" />
        </div>
        <div className="partner-panel grid gap-3 p-5">
          <div className="partner-skeleton h-5 w-1/2" />
          <div className="partner-skeleton h-12 w-full" />
          <div className="partner-skeleton h-12 w-full" />
          <div className="partner-skeleton h-12 w-full" />
        </div>
      </div>
    </main>
  );
}
