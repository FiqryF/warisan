export default function WorkshopLoading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content grid gap-6"
      aria-busy="true"
    >
      <div className="h-10 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div
            key={item}
            className="h-72 animate-pulse rounded-2xl border border-border bg-surface-sage"
          />
        ))}
      </div>
    </main>
  );
}
