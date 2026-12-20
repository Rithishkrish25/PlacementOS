"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { CheckCircle2, Info, TrendingDown, TrendingUp, X } from "lucide-react";
import { usePlacement } from "@/lib/store";
import type { AccentKey, Stage } from "@/lib/types";
import { accentTheme } from "@/lib/types";

export const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={`min-w-0 ${className ?? ""}`} initial="initial" whileInView="animate" viewport={{ once: true, margin: "-40px" }}
      variants={fadeUp} transition={{ duration: 0.45, delay, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

/** CSS variables for the college's chosen accent — re-themes the whole subtree. */
export function accentStyle(key: AccentKey): React.CSSProperties {
  const t = accentTheme(key);
  return {
    "--color-brand": t.brand,
    "--color-brand-dark": t.brandDark,
    "--color-brand-soft": t.brandSoft,
  } as React.CSSProperties;
}

export function CountUp({ value, suffix = "", prefix = "" }: { value: number; suffix?: string; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const dur = 900;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);
  return <span ref={ref}>{prefix}{shown.toLocaleString("en-IN")}{suffix}</span>;
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) =>
    `${(i / (data.length - 1)) * 64},${20 - ((v - min) / Math.max(1, max - min)) * 16}`).join(" ");
  return (
    <svg viewBox="0 0 64 22" className="h-[22px] w-16" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--color-brand)" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="64" cy={20 - ((data[data.length - 1] - min) / Math.max(1, max - min)) * 16} r="2.6" fill="var(--color-brand)" />
    </svg>
  );
}

export function Kpi({ label, value, sub, icon, delta, spark }: {
  label: string; value: string | number; sub?: string; icon?: React.ReactNode;
  delta?: string; spark?: number[];
}) {
  const numeric = typeof value === "number" ? value
    : /^\d+$/.test(String(value)) ? Number(value) : null;
  const down = delta?.trim().startsWith("-");
  return (
    <div className="card card-hover relative overflow-hidden p-4 sm:p-5">
      <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-brand-soft opacity-70 blur-xl" />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{label}</p>
        {icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-[11px] text-white shadow-md"
            style={{ background: "linear-gradient(135deg, var(--color-brand), var(--color-ink-2))" }}>{icon}</span>
        )}
      </div>
      <p className="relative mt-1 font-display text-[28px] font-extrabold leading-none text-ink">
        {numeric !== null ? <CountUp value={numeric} /> : value}
      </p>
      <div className="relative mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        {sub && <p className="text-xs text-muted">{sub}</p>}
        {delta && (
          <span className={`chip ${down ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-dark"}`}>
            {down ? <TrendingDown size={12} /> : <TrendingUp size={12} />}{delta}
          </span>
        )}
        {spark && <span className="ml-auto hidden sm:block"><Sparkline data={spark} /></span>}
      </div>
    </div>
  );
}

export function Bar({ value, tone = "brand" }: { value: number; tone?: "brand" | "warn" | "danger" | "ink" }) {
  const color = { brand: "bg-brand", warn: "bg-warn", danger: "bg-danger", ink: "bg-ink" }[tone];
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#eee8d8]" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
    </div>
  );
}

export function Ring({ value, size = 104, label }: { value: number; size?: number; label?: string }) {
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#eee8d8" strokeWidth="10" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="10"
          strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (Math.min(100, value) / 100) * c }}
          transition={{ duration: 0.9, ease: "easeOut" }} />
      </svg>
      <span className="text-center">
        <span className="block font-display text-2xl font-extrabold leading-none text-ink">{value}%</span>
        {label && <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide text-muted">{label}</span>}
      </span>
    </div>
  );
}

const STAGE_STYLE: Record<Stage, string> = {
  Applied: "bg-[#e8eef5] text-ink-2",
  Shortlisted: "bg-[#e3ecfa] text-[#2456a6]",
  Aptitude: "bg-warn-soft text-warn",
  Coding: "bg-warn-soft text-warn",
  Technical: "bg-[#f3e8fa] text-[#6d3ba3]",
  HR: "bg-[#fdeeda] text-[#9a5b13]",
  Offer: "bg-brand-soft text-brand-dark",
  Rejected: "bg-danger-soft text-danger",
};

export function StageChip({ stage }: { stage: Stage }) {
  return (
    <span className={`chip ${STAGE_STYLE[stage]}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />{stage}
    </span>
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-bold text-ink sm:text-xl">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, detail, icon }: { title: string; detail: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-gradient-to-b from-[#fdfbf6] to-brand-soft/40 px-5 py-10 text-center">
      {icon && <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-white text-brand-dark shadow-sm">{icon}</span>}
      <p className="font-display font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{detail}</p>
    </div>
  );
}

export const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const HUES: [string, string][] = [
  ["#e3f4ec", "#076e4c"], ["#e3ecfa", "#2456a6"], ["#f0e8fa", "#6d3ba3"],
  ["#fae7ec", "#9b2c4a"], ["#faf0dc", "#a86f14"], ["#e0f2f1", "#0f766e"],
  ["#e8eef5", "#16324f"], ["#fdeeda", "#9a5b13"],
];
const hueFor = (name: string) =>
  HUES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % HUES.length];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const [bg, fg] = hueFor(name);
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-display font-bold ring-2 ring-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: bg, color: fg }} aria-hidden>
      {initials(name)}
    </span>
  );
}

/** Company monogram mark — distinct muted hue per company, original identity. */
export function CompanyMark({ company, size = 44 }: { company: string; size?: number }) {
  const [bg, fg] = hueFor(company);
  const letters = company.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span className="grid shrink-0 place-items-center font-display font-extrabold shadow-sm ring-1 ring-black/5"
      style={{
        width: size, height: size, fontSize: size * (letters.length > 1 ? 0.32 : 0.42),
        borderRadius: size * 0.3, background: `linear-gradient(140deg, ${bg}, #ffffff)`, color: fg,
      }} aria-hidden>
      {letters}
    </span>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = usePlacement();
  return (
    <div className="no-print pointer-events-none fixed bottom-5 left-1/2 z-[80] flex w-[min(440px,92vw)] -translate-x-1/2 flex-col items-stretch gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ duration: 0.22 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-[#f4f1e8] shadow-2xl">
            {t.tone === "success"
              ? <CheckCircle2 size={17} className="shrink-0 text-[#5fd3a5]" />
              : <Info size={17} className="shrink-0 text-[#f3d38a]" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="shrink-0 text-[#a9bfd2] hover:text-white">
              <X size={15} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
