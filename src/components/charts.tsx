"use client";
import {
  Bar, BarChart, CartesianGrid, Cell, PolarAngleAxis, PolarGrid, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const BRAND = "var(--color-brand)";
const INK = "#16324f";
const SOFT = "color-mix(in srgb, var(--color-brand) 38%, white)";
const GRID = "#e6e1d3";

const tooltipStyle = {
  borderRadius: 12, border: "1px solid #e6e1d3", fontSize: 13,
  boxShadow: "0 12px 30px -14px rgb(13 33 54 / .35)",
};

export function BranchChart({ data }: { data: { branch: string; pct: number; placed: number; students: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="branch" tick={{ fontSize: 12, fill: "#5c6b7c" }} axisLine={false} tickLine={false} />
        <YAxis unit="%" tick={{ fontSize: 12, fill: "#5c6b7c" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`${v}% (${p.payload.placed}/${p.payload.students})`, "Placed"]} />
        <Bar dataKey="pct" radius={[8, 8, 0, 0]} fill={BRAND} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function FunnelChart({ data }: { data: { stage: string; count: number; conversion?: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12, fill: "#5c6b7c" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="stage" width={86} tick={{ fontSize: 12, fill: "#24344a" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle}
          formatter={(v, _n, p) => [`${v} applications${p.payload.conversion !== undefined ? ` · ${p.payload.conversion}% from previous` : ""}`, "Reached"]} />
        <Bar dataKey="count" radius={[0, 8, 8, 0]} maxBarSize={26}>
          {data.map((d, i) => (
            <Cell key={d.stage} fill={i === data.length - 1 ? BRAND : INK} opacity={1 - i * 0.09} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PackageChart({ data }: { data: { range: string; drives: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#5c6b7c" }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={44} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#5c6b7c" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} drives`, "Midpoint package"]} />
        <Bar dataKey="drives" radius={[8, 8, 0, 0]} fill={SOFT} stroke={BRAND} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SkillRadar({ data }: { data: { skill: string; you: number; needed: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <RadarChart data={data} outerRadius="66%">
        <PolarGrid stroke={GRID} />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: "#24344a" }} />
        <Radar name="Needed" dataKey="needed" stroke={INK} fill={INK} fillOpacity={0.12} />
        <Radar name="You" dataKey="you" stroke={BRAND} fill={BRAND} fillOpacity={0.35} />
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
