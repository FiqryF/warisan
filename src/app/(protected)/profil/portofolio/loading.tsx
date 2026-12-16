export default function PortfolioLoading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content grid gap-6"
      aria-busy="true"
    >
      <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface-sage" />
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-48 animate-pulse rounded-2xl border border-border bg-surface-sage"
          />
        ))}
      </div>
    </main>
  );
}
