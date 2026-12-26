import { useId } from "react";
import { Card } from "@/components/ui/surfaces";
import { cn } from "@/lib/utils/cn";

const numberFormat = new Intl.NumberFormat("id-ID");

export function AdminBarChart({
  title,
  description,
  rows,
  unit = "item",
  accent = "emerald",
}: Readonly<{
  title: string;
  description: string;
  rows: readonly { label: string; count: number }[];
  unit?: string;
  accent?: "emerald" | "gold";
}>) {
  const id = useId();
  const ceiling = rows.reduce(
    (largest, { count }) => Math.max(largest, count),
    1,
  );
  const total = rows.reduce((sum, { count }) => sum + count, 0);

  return (
    <section className="min-w-0" aria-labelledby={id}>
      <Card className="admin-chart grid h-full content-start gap-4 border-border">
        <header className="grid gap-1">
          <h2 id={id} className="admin-section-title">
            {title}
          </h2>
          <p className="text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </header>
        {rows.length ? (
          <ul className="admin-chart-rows" role="list">
            {rows.map(({ label, count }) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <li key={label}>
                  <span className="admin-chart-label">{label}</span>
                  <span
                    className={cn(
                      "admin-bar-track",
                      accent === "gold" && "admin-bar-track-gold",
                    )}
                    aria-hidden="true"
                  >
                    <span
                      style={{ inlineSize: `${(count / ceiling) * 100}%` }}
                    />
                  </span>
                  <span className="admin-chart-count">
                    {numberFormat.format(count)}
                    <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                      ({pct}%)
                    </span>
                    <span className="sr-only"> {unit}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="admin-empty">Belum ada data untuk ditampilkan.</p>
        )}
      </Card>
    </section>
  );
}
