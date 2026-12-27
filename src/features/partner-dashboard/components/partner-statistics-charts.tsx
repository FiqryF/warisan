"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { PartnerActivityTrendPoint } from "../statistics-trend";

const numFmt = new Intl.NumberFormat("id-ID");

export interface PartnerChartDatum {
  readonly label: string;
  readonly count: number;
}

export interface PartnerDonutSlice {
  readonly label: string;
  readonly count: number;
  readonly color: string;
}

export interface PartnerStatRadialGaugeItem {
  readonly label: string;
  readonly value: number;
  readonly caption: string;
  readonly accent?: "emerald" | "gold";
}

function truncateLabel(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

function niceTicks(maxVal: number): number[] {
  const safeMax = Math.max(4, Math.ceil(maxVal / 4) * 4);
  return [0, safeMax / 4, safeMax / 2, (safeMax * 3) / 4, safeMax];
}

export function PartnerActivityAreaChart({
  title,
  description,
  points,
}: Readonly<{
  title: string;
  description: string;
  points: readonly PartnerActivityTrendPoint[];
}>) {
  const headingId = useId();
  const gradId = useId();
  const [activeIdx, setActiveIdx] = useState<number>(
    Math.max(0, points.length - 1),
  );

  const width = 760;
  const height = 248;
  const pad = { top: 20, right: 20, bottom: 38, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxRaw = points.reduce((m, p) => Math.max(m, p.total), 0);
  const ticks = niceTicks(maxRaw);
  const yMax = ticks[ticks.length - 1] ?? 4;
  const xStep = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const xAt = (i: number) =>
    points.length > 1 ? pad.left + i * xStep : pad.left + plotW / 2;
  const yAt = (v: number) => pad.top + plotH - (v / yMax) * plotH;

  const totalLine = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.total).toFixed(1)}`,
    )
    .join(" ");
  const totalArea = points.length
    ? `${totalLine} L${xAt(points.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${xAt(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`
    : "";

  const activityLine = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.applications + p.bookings).toFixed(1)}`,
    )
    .join(" ");

  const activePoint = points[activeIdx] ?? points[points.length - 1];
  const sumAll = points.reduce((s, p) => s + p.total, 0);

  return (
    <section
      aria-labelledby={headingId}
      className="partner-chart-panel min-w-0 overflow-hidden"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid gap-0.5">
          <h2 id={headingId} className="partner-chart-title">
            {title}
          </h2>
          <p className="text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full bg-[#1a3a2e]"
              aria-hidden="true"
            />
            Total Aktivitas ({numFmt.format(sumAll)})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full bg-[#b4821a]"
              aria-hidden="true"
            />
            Regenerasi &amp; Workshop
          </span>
        </div>
      </header>

      <div className="grid gap-3 p-4 sm:p-5">
        <div className="w-full min-w-0 overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="group"
            aria-label={`${title}. Total ${numFmt.format(sumAll)} peristiwa tercatat.`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1a3a2e" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1a3a2e" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {ticks.map((t) => {
              const y = yAt(t);
              return (
                <g key={t}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#e4dfd4"
                    strokeDasharray={t === 0 ? undefined : "4 4"}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#57524a"
                    fontSize="11"
                    fontFamily="Sometype Mono, ui-monospace, monospace"
                  >
                    {Math.round(t)}
                  </text>
                </g>
              );
            })}

            {totalArea && <path d={totalArea} fill={`url(#${gradId})`} />}
            {totalLine && (
              <path
                d={totalLine}
                fill="none"
                stroke="#1a3a2e"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {activityLine && (
              <path
                d={activityLine}
                fill="none"
                stroke="#b4821a"
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((p, i) => {
              const x = xAt(i);
              const y = yAt(p.total);
              const isSelected = i === activeIdx;
              return (
                <g
                  key={p.label}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setActiveIdx(i)}
                  onFocus={() => setActiveIdx(i)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.label}: ${p.total} aktivitas (${p.applications} pendaftar, ${p.bookings} reservasi, ${p.milestones} milestone, ${p.validations} kompetensi)`}
                >
                  {isSelected && (
                    <line
                      x1={x}
                      y1={pad.top}
                      x2={x}
                      y2={pad.top + plotH}
                      stroke="#c49a3c"
                      strokeWidth="1.25"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle cx={x} cy={y} r="14" fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 5.5 : 4}
                    fill={isSelected ? "#b4821a" : "#ffffff"}
                    stroke="#1a3a2e"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    fill={isSelected ? "#1a3a2e" : "#57524a"}
                    fontWeight={isSelected ? "700" : "500"}
                    fontSize="11"
                    fontFamily="Sometype Mono, ui-monospace, monospace"
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activePoint && (
          <dl className="partner-chart-tooltip" aria-live="polite">
            <div>
              <dt>Periode</dt>
              <dd>{activePoint.label}</dd>
            </div>
            <div>
              <dt>Pendaftar Regenerasi</dt>
              <dd>{numFmt.format(activePoint.applications)}</dd>
            </div>
            <div>
              <dt>Reservasi Workshop</dt>
              <dd>{numFmt.format(activePoint.bookings)}</dd>
            </div>
            <div>
              <dt>Milestone Disetujui</dt>
              <dd>{numFmt.format(activePoint.milestones)}</dd>
            </div>
            <div>
              <dt>Kompetensi Valid</dt>
              <dd>{numFmt.format(activePoint.validations)}</dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}

export function PartnerVerticalColumnChart({
  title,
  description,
  rows,
  unit = "peserta",
  emptyMessage = "Belum ada data untuk ditampilkan.",
}: Readonly<{
  title: string;
  description: string;
  rows: readonly PartnerChartDatum[];
  unit?: string;
  emptyMessage?: string;
}>) {
  const headingId = useId();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const width = 520;
  const height = 250;
  const pad = { top: 24, right: 16, bottom: 52, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const total = rows.reduce((s, r) => s + r.count, 0);
  const maxRaw = rows.reduce((m, r) => Math.max(m, r.count), 0);
  const ticks = niceTicks(maxRaw);
  const yMax = ticks[ticks.length - 1] ?? 4;

  const slotW = rows.length > 0 ? plotW / rows.length : plotW;
  const barW = Math.min(48, Math.max(20, slotW * 0.56));
  const yAt = (v: number) => pad.top + plotH - (v / yMax) * plotH;
  const focused = selectedIdx !== null ? rows[selectedIdx] : null;

  return (
    <section
      aria-labelledby={headingId}
      className="partner-chart-panel flex h-full min-w-0 flex-col overflow-hidden"
    >
      <header className="grid gap-1 border-b border-border px-5 py-4">
        <h2 id={headingId} className="partner-chart-title">
          {title}
        </h2>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </header>

      <div className="grid flex-1 content-start gap-3 p-4 sm:p-5">
        {rows.length === 0 || total === 0 ? (
          <p className="partner-empty py-10 text-center">{emptyMessage}</p>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full"
              role="group"
              aria-label={`${title}. Total ${numFmt.format(total)} ${unit}.`}
            >
              {ticks.map((t) => {
                const y = yAt(t);
                return (
                  <g key={t}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="#e4dfd4"
                      strokeDasharray={t === 0 ? undefined : "4 4"}
                    />
                    <text
                      x={pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#57524a"
                      fontSize="11"
                      fontFamily="Sometype Mono, ui-monospace, monospace"
                    >
                      {Math.round(t)}
                    </text>
                  </g>
                );
              })}

              {rows.map((row, idx) => {
                const cx = pad.left + idx * slotW + slotW / 2;
                const x = cx - barW / 2;
                const y = yAt(row.count);
                const h = Math.max(row.count > 0 ? 4 : 2, pad.top + plotH - y);
                const active = selectedIdx === idx;
                return (
                  <g
                    key={row.label}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onMouseLeave={() => setSelectedIdx(null)}
                    onFocus={() => setSelectedIdx(idx)}
                    onBlur={() => setSelectedIdx(null)}
                    tabIndex={0}
                    role="button"
                    aria-label={`${row.label}: ${row.count} ${unit}`}
                  >
                    <rect
                      x={x}
                      y={pad.top + plotH - h}
                      width={barW}
                      height={h}
                      rx="5"
                      fill={
                        active
                          ? "#b4821a"
                          : row.count > 0
                            ? "#1a3a2e"
                            : "#e4dfd4"
                      }
                    />
                    <text
                      x={cx}
                      y={pad.top + plotH - h - 6}
                      textAnchor="middle"
                      fill="#1a3a2e"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="Sometype Mono, ui-monospace, monospace"
                    >
                      {numFmt.format(row.count)}
                    </text>
                    <text
                      x={cx}
                      y={pad.top + plotH + 18}
                      textAnchor="middle"
                      fill={active ? "#1a3a2e" : "#57524a"}
                      fontSize="10.5"
                      fontWeight={active ? "700" : "500"}
                    >
                      {truncateLabel(row.label, rows.length > 4 ? 12 : 16)}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="partner-mono text-xs text-muted-foreground">
              {focused
                ? `${focused.label}: ${numFmt.format(focused.count)} ${unit} (${total > 0 ? Math.round((focused.count / total) * 100) : 0}%)`
                : `Total ${numFmt.format(total)} ${unit} pada ${rows.length} status. Arahkan kursor ke batang untuk detail.`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function PartnerHorizontalBarSvgChart({
  title,
  description,
  rows,
  unit = "peserta",
  emptyMessage = "Belum ada data untuk ditampilkan.",
}: Readonly<{
  title: string;
  description: string;
  rows: readonly PartnerChartDatum[];
  unit?: string;
  emptyMessage?: string;
}>) {
  const headingId = useId();
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 540;
  const rowH = 30;
  const pad = { top: 10, right: 72, bottom: 26, left: 158 };
  const height = Math.max(150, pad.top + pad.bottom + rows.length * rowH);
  const plotW = width - pad.left - pad.right;

  const total = rows.reduce((s, r) => s + r.count, 0);
  const maxRaw = rows.reduce((m, r) => Math.max(m, r.count), 0);
  const ticks = niceTicks(maxRaw);
  const xMax = ticks[ticks.length - 1] ?? 4;

  return (
    <section
      aria-labelledby={headingId}
      className="partner-chart-panel flex h-full min-w-0 flex-col overflow-hidden"
    >
      <header className="grid gap-1 border-b border-border px-5 py-4">
        <h2 id={headingId} className="partner-chart-title">
          {title}
        </h2>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </header>

      <div className="grid flex-1 content-start gap-3 p-4 sm:p-5">
        {rows.length === 0 ? (
          <p className="partner-empty py-10 text-center">{emptyMessage}</p>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label={`${title}. Total ${numFmt.format(total)} ${unit}.`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1a3a2e" />
                <stop offset="100%" stopColor="#c49a3c" />
              </linearGradient>
            </defs>

            {ticks.map((t) => {
              const x = pad.left + (t / xMax) * plotW;
              return (
                <g key={t}>
                  <line
                    x1={x}
                    y1={pad.top}
                    x2={x}
                    y2={height - pad.bottom}
                    stroke="#e4dfd4"
                    strokeDasharray={t === 0 ? undefined : "3 4"}
                  />
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    fill="#57524a"
                    fontSize="10.5"
                    fontFamily="Sometype Mono, ui-monospace, monospace"
                  >
                    {Math.round(t)}
                  </text>
                </g>
              );
            })}

            {rows.map((row, idx) => {
              const y = pad.top + idx * rowH;
              const barW =
                row.count > 0 ? Math.max(4, (row.count / xMax) * plotW) : 0;
              const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
              const active = hoveredIdx === idx;
              return (
                <g
                  key={row.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <text
                    x={pad.left - 10}
                    y={y + rowH / 2 + 4}
                    textAnchor="end"
                    fill={active ? "#1a3a2e" : "#433f39"}
                    fontWeight={active ? "700" : "500"}
                    fontSize="11.5"
                  >
                    {truncateLabel(row.label, 22)}
                  </text>
                  <rect
                    x={pad.left}
                    y={y + 8}
                    width={plotW}
                    height={14}
                    rx="7"
                    fill="#f2efe7"
                  />
                  {barW > 0 && (
                    <rect
                      x={pad.left}
                      y={y + 8}
                      width={barW}
                      height={14}
                      rx="7"
                      fill={active ? "#b4821a" : `url(#${gradId})`}
                    />
                  )}
                  <text
                    x={width - pad.right + 8}
                    y={y + rowH / 2 + 4}
                    textAnchor="start"
                    fill="#1a3a2e"
                    fontWeight="700"
                    fontSize="11"
                    fontFamily="Sometype Mono, ui-monospace, monospace"
                  >
                    {numFmt.format(row.count)} ({pct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </section>
  );
}

export function PartnerDonutChart({
  title,
  description,
  slices,
  totalLabel = "Total",
}: Readonly<{
  title: string;
  description: string;
  slices: readonly PartnerDonutSlice[];
  totalLabel?: string;
}>) {
  const headingId = useId();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const total = slices.reduce((s, x) => s + x.count, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = slices.reduce<
    { slice: PartnerDonutSlice; dash: number; offset: number }[]
  >((acc, slice) => {
    const used = acc.reduce((s, item) => s + item.dash, 0);
    const dash = total > 0 ? (slice.count / total) * circumference : 0;
    acc.push({ slice, dash, offset: -used });
    return acc;
  }, []);

  const active = activeIdx !== null ? slices[activeIdx] : null;
  const centerValue = active ? active.count : total;
  const centerCaption = active
    ? `${total > 0 ? Math.round((active.count / total) * 100) : 0}%`
    : totalLabel;

  return (
    <section
      aria-labelledby={headingId}
      className="partner-chart-panel flex h-full min-w-0 flex-col overflow-hidden"
    >
      <header className="grid gap-1 border-b border-border px-5 py-4">
        <h2 id={headingId} className="partner-chart-title">
          {title}
        </h2>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </header>

      <div className="partner-donut-layout p-5">
        <svg
          viewBox="0 0 160 160"
          className="mx-auto size-40 shrink-0"
          role="img"
          aria-label={`${title}: ${totalLabel} ${numFmt.format(total)}`}
        >
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#ece8de"
            strokeWidth="22"
          />
          {total > 0 &&
            segments.map(({ slice, dash, offset }, idx) => (
              <circle
                key={slice.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={activeIdx === idx ? 26 : 22}
                strokeDasharray={`${Math.max(0, dash - 1.5)} ${circumference}`}
                strokeDashoffset={offset}
                transform="rotate(-90 80 80)"
                className="cursor-pointer transition-[stroke-width] duration-150"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            ))}
          <text
            x="80"
            y="76"
            textAnchor="middle"
            fill="#1a3a2e"
            fontSize="23"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          >
            {numFmt.format(centerValue)}
          </text>
          <text
            x="80"
            y="95"
            textAnchor="middle"
            fill="#57524a"
            fontSize="11"
            fontFamily="Sometype Mono, ui-monospace, monospace"
          >
            {centerCaption}
          </text>
        </svg>

        <ul className="grid min-w-0 flex-1 content-center gap-2.5 text-xs">
          {slices.map((slice, idx) => {
            const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
            const isHighlighted = activeIdx === idx;
            return (
              <li
                key={slice.label}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-md px-2 py-1.5 transition-colors",
                  isHighlighted && "bg-surface-warm",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-foreground">
                    {slice.label}
                  </span>
                </span>
                <span className="partner-mono shrink-0 font-bold text-primary">
                  {numFmt.format(slice.count)}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({pct}%)
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function PartnerStatRadialGaugeGroup({
  title,
  gauges,
}: Readonly<{
  title: string;
  gauges: readonly PartnerStatRadialGaugeItem[];
}>) {
  const headingId = useId();
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  return (
    <section
      aria-labelledby={headingId}
      className="partner-chart-panel min-w-0 overflow-hidden"
    >
      <header className="border-b border-border px-5 py-4">
        <h2 id={headingId} className="partner-chart-title">
          {title}
        </h2>
      </header>
      <div className="partner-gauge-grid p-5">
        {gauges.map((gauge) => {
          const clamped = Math.min(100, Math.max(0, gauge.value));
          const dash = (clamped / 100) * circumference;
          const strokeColor = gauge.accent === "gold" ? "#b4821a" : "#1a3a2e";
          return (
            <div
              key={gauge.label}
              className="grid justify-items-center gap-2.5 text-center"
            >
              <svg
                viewBox="0 0 112 112"
                className="size-28"
                role="img"
                aria-label={`${gauge.label}: ${clamped}%`}
              >
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#ece8de"
                  strokeWidth="10"
                />
                {clamped > 0 && (
                  <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${dash} ${circumference}`}
                    transform="rotate(-90 56 56)"
                  />
                )}
                <text
                  x="56"
                  y="61"
                  textAnchor="middle"
                  fill="#1a3a2e"
                  fontSize="19"
                  fontWeight="700"
                  fontFamily="Sometype Mono, ui-monospace, monospace"
                >
                  {clamped}%
                </text>
              </svg>
              <div className="grid gap-0.5">
                <p className="text-xs font-semibold text-foreground">
                  {gauge.label}
                </p>
                <p className="partner-mono text-[11px] text-muted-foreground">
                  {gauge.caption}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
