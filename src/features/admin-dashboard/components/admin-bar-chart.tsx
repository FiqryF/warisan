import { useId } from "react";
import { Card } from "@/components/ui/surfaces";

const numberFormat = new Intl.NumberFormat("id-ID");

export function AdminBarChart({
  title,
  description,
  rows,
  unit = "item",
}: Readonly<{
  title: string;
  description: string;
  rows: readonly { label: string; count: number }[];
  unit?: string;
}>) {
  const id = useId();
  const ceiling = rows.reduce(
    (largest, { count }) => Math.max(largest, count),
    1,
  );

  return (
    <section className="min-w-0" aria-labelledby={id}>
      <Card className="admin-chart grid h-full content-start gap-4">
        <header className="grid gap-1">
          <h2 id={id}>{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </header>
        {rows.length ? (
          <ul className="admin-chart-rows" role="list">
            {rows.map(({ label, count }) => (
              <li key={label}>
                <span>{label}</span>
                <span className="admin-bar-track" aria-hidden="true">
                  <span style={{ inlineSize: `${(count / ceiling) * 100}%` }} />
                </span>
                <span className="admin-chart-count">
                  {numberFormat.format(count)}
                  <span className="sr-only"> {unit}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-empty">Belum ada data untuk ditampilkan.</p>
        )}
      </Card>
    </section>
  );
}
