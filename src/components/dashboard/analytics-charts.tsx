"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/format";

type TrendPoint = { label: string; value: number };

type TrendTooltipProps = {
  active?: boolean;
  label?: string;
  payload?: ReadonlyArray<{ value?: number | string }>;
  prefix?: string;
};

function TrendTooltip({ active, label, payload, prefix = "$" }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const raw = Number(payload[0]?.value ?? 0);
  const formatted =
    prefix === "$" ? formatPrice(raw) : `${prefix}${raw.toLocaleString()}`;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-bold text-brand-deep">{label}</p>
      <p className="mt-0.5 font-semibold text-emerald-600">{formatted}</p>
    </div>
  );
}

/**
 * Recharts area chart for daily revenue / spending trends. Rendered inside an
 * explicit-height wrapper so ResponsiveContainer measures cleanly on mobile.
 */
export function TrendAreaChart({
  data,
  prefix = "$",
}: {
  data: TrendPoint[];
  prefix?: string;
}) {
  const gradientId = `gb-trend-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <div
      className="mt-6 w-full"
      role="img"
      aria-label="Daily trend chart over the last 7 days"
    >
      <ResponsiveContainer width="100%" height={216}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(16, 185, 129, 0.15)"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={58}
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickFormatter={(value: number) =>
              `${prefix}${value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}`
            }
          />
          <Tooltip
            content={<TrendTooltip prefix={prefix} />}
            cursor={{ stroke: "rgba(16, 185, 129, 0.3)", strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#10b981"
            strokeWidth={3}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export type DonutSlice = {
  name: string;
  value: number;
  color: string;
};

type DonutTooltipProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ name?: string; value?: number | string }>;
};

function DonutTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-bold text-brand-deep">{payload[0]?.name}</p>
      <p className="mt-0.5 font-semibold text-emerald-600">
        {Number(payload[0]?.value ?? 0)} orders
      </p>
    </div>
  );
}

/** Recharts donut chart with an accessible side legend for status breakdowns. */
export function StatusDonutChart({ data }: { data: DonutSlice[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
      <div className="relative h-44 w-44 shrink-0" role="img" aria-label="Orders by status donut chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={78}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold text-brand-deep">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            orders
          </span>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-2.5">
        {data.map((slice) => {
          const percent =
            total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <li
              key={slice.name}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2 font-semibold text-foreground/80">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.name}</span>
              </span>
              <span className="shrink-0 font-bold text-muted-foreground">
                {slice.value} · {percent}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
