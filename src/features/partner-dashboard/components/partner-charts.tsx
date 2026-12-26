"use client";

import { useState } from "react";

const integerFmt = new Intl.NumberFormat("id-ID");
const monthFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});
const fullMonthFmt = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatRupiahValue(amount: number): string {
  return `Rp${integerFmt.format(Math.round(amount))}`;
}

function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    return `Rp${(amount / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (amount >= 1_000) {
    return `Rp${Math.round(amount / 1_000)} rb`;
  }
  return `Rp${amount}`;
}

export interface RevenueMonthPoint {
  readonly month: string;
  readonly partner: string;
  readonly platform?: string;
}

export function PartnerRevenueAreaChart({
  months,
  emptyMessage = "Belum ada pendapatan terverifikasi pada periode ini.",
}: Readonly<{
  months: readonly RevenueMonthPoint[];
  emptyMessage?: string;
}>) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 680;
  const height = 224;
  const padLeft = 64;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 36;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  if (months.length === 0) {
    const emptyTicks = [0, 250_000, 500_000, 1_000_000];
    const yForEmpty = (v: number) => padTop + innerH - (v / 1_000_000) * innerH;
    const xTicks = ["Bulan 1", "Bulan 2", "Bulan 3", "Bulan 4", "Bulan 5"];

    return (
      <div className="partner-chart-shell grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span
              className="inline-block size-2.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span>Pendapatan bersih mitra (setelah komisi &amp; refund)</span>
          </div>
          <span className="partner-mono rounded-md border border-border bg-surface-warm px-2.5 py-0.5 text-[11px] text-muted-foreground">
            Menunggu transaksi
          </span>
        </div>

        <div className="relative w-full overflow-hidden rounded-lg border border-border bg-[#fbfaf7]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
            className="h-auto w-full min-w-[260px]"
          >
            {emptyTicks.map((tick) => {
              const y = yForEmpty(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e5e0d5"
                    strokeDasharray={tick === 0 ? undefined : "3 5"}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#787268"
                    fontSize="10"
                    fontFamily="var(--partner-mono, monospace)"
                  >
                    {formatCompactRupiah(tick)}
                  </text>
                </g>
              );
            })}
            <line
              x1={padLeft}
              y1={yForEmpty(0)}
              x2={width - padRight}
              y2={yForEmpty(0)}
              stroke="#1a3a2e"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
            {xTicks.map((lbl, idx) => {
              const x = padLeft + (idx / (xTicks.length - 1)) * innerW;
              return (
                <text
                  key={lbl}
                  x={x}
                  y={height - 12}
                  textAnchor="middle"
                  fill="#787268"
                  fontSize="10"
                  fontFamily="var(--partner-mono, monospace)"
                >
                  {lbl}
                </text>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-items-center p-4">
            <p className="max-w-sm rounded-lg border border-border bg-background/95 px-4 py-2.5 text-center text-xs leading-relaxed text-muted-foreground shadow-sm">
              {emptyMessage}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const parsed = months.map((m) => {
    const val = Number(BigInt(m.partner));
    const dt = new Date(`${m.month}-01T00:00:00Z`);
    return {
      monthKey: m.month,
      shortLabel: monthFmt.format(dt),
      fullLabel: fullMonthFmt.format(dt),
      value: val,
    };
  });

  const rawMax = Math.max(...parsed.map((p) => p.value), 0);
  const maxVal = rawMax > 0 ? Math.ceil(rawMax * 1.15) : 100_000;
  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => Math.round(maxVal * ratio));

  const xFor = (idx: number) =>
    parsed.length === 1
      ? padLeft + innerW / 2
      : padLeft + (idx / (parsed.length - 1)) * innerW;
  const yFor = (val: number) => padTop + innerH - (val / maxVal) * innerH;

  const coords = parsed.map((p, idx) => ({
    ...p,
    x: xFor(idx),
    y: yFor(p.value),
  }));

  const linePath = coords
    .map(
      (pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`,
    )
    .join(" ");
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + innerH).toFixed(1)} Z`
      : "";

  const activePoint =
    hoveredIdx !== null
      ? (coords[hoveredIdx] ?? null)
      : coords[coords.length - 1];

  return (
    <div className="partner-chart-shell grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span
            className="inline-block size-2.5 rounded-full bg-primary"
            aria-hidden="true"
          />
          <span>Pendapatan bersih mitra (setelah komisi &amp; refund)</span>
        </div>
        {activePoint && (
          <div className="partner-mono rounded-md border border-border bg-surface-warm px-2.5 py-1 text-foreground">
            <span className="text-muted-foreground">
              {activePoint.fullLabel}:{" "}
            </span>
            <strong className="text-primary">
              {formatRupiahValue(activePoint.value)}
            </strong>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto rounded-lg border border-border bg-[#fbfaf7] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="group"
          aria-label="Grafik perkembangan pendapatan bersih mitra"
          className="h-auto w-full min-w-[300px]"
        >
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e5e0d5"
                  strokeDasharray={tick === 0 ? undefined : "3 4"}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#58534b"
                  fontSize="10.5"
                  fontFamily="var(--partner-mono, monospace)"
                >
                  {formatCompactRupiah(tick)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="#1a3a2e" fillOpacity="0.11" />}

          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#1a3a2e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((pt, idx) => {
            const isActive = activePoint?.monthKey === pt.monthKey;
            return (
              <g
                key={pt.monthKey}
                tabIndex={0}
                role="button"
                aria-label={`${pt.fullLabel}: ${formatRupiahValue(pt.value)}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className="cursor-pointer outline-none"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 11 : 10}
                  fill="transparent"
                />
                {isActive && (
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={pt.x}
                    y2={padTop + innerH}
                    stroke="#a84627"
                    strokeOpacity="0.35"
                    strokeDasharray="2 3"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.5 : 4}
                  fill={isActive ? "#a84627" : "#ffffff"}
                  stroke={isActive ? "#ffffff" : "#1a3a2e"}
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={height - 12}
                  textAnchor="middle"
                  fill={isActive ? "#181715" : "#58534b"}
                  fontWeight={isActive ? 700 : 500}
                  fontSize="10.5"
                  fontFamily="var(--partner-mono, monospace)"
                >
                  {pt.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
