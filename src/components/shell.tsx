"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, Building2, GraduationCap, LogOut, MapPin,
  Megaphone, Menu, Search, X,
} from "lucide-react";
import { announcementForStudent } from "@/lib/engine";
import { currentStudent, usePlacement } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Avatar, CompanyMark, Toasts, accentStyle } from "./ui";

export interface NavItem {
  key: string; label: string; icon: React.ReactNode; group?: string; badge?: number;
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-[11px] font-display text-lg font-extrabold text-white shadow-lg"
        style={{ background: "linear-gradient(135deg, var(--color-brand), var(--color-ink-2))" }}>P</span>
      <span className={`font-display text-[17px] font-bold tracking-tight ${light ? "text-[#f4f1e8]" : "text-ink"}`}>
        Placement<span className="text-brand">OS</span>
      </span>
    </span>
  );
}

/* ---------------- App shell ---------------- */

export function Shell({
  role, nav, title, children,
}: {
  role: Role;
  nav: NavItem[];
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const store = usePlacement();
  const {
    role: session, user, hydrated, logout, notifications, markNotificationsRead,
    drives, students, settings, announcements, applications,
    view, setView, markAnnouncementRead, updateSettings, bootstrap,
  } = store;
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const me = currentStudent(students);

  const myAnnouncements = useMemo(
    () => role === "student" && me
      ? announcements.filter((a) => announcementForStudent(a, me, drives, applications))
      : announcements,
    [announcements, role, me, drives, applications],
  );
  const unreadAnn = role === "student" && me
    ? myAnnouncements.filter((a) => !a.readBy.includes(me.id)).length : 0;
  const unread = notifications.filter((n) => !n.read).length + unreadAnn;

  useEffect(() => { void bootstrap(); }, [bootstrap]);
  useEffect(() => {
    if (!hydrated) return;
    if (!session) router.replace("/login");
    else if (session !== role) router.replace(`/${session}`);
  }, [hydrated, session, role, router]);

  useEffect(() => {
    document.querySelector(`[data-navkey="${view}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") { setPaletteOpen(false); setBellOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated || session !== role) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory" style={accentStyle(settings.accent)}>
        <div className="text-center">
          <Logo />
          <p className="mt-3 text-sm text-muted">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const groups: { name: string; items: NavItem[] }[] = [];
  for (const item of nav) {
    const g = item.group ?? "";
    const found = groups.find((x) => x.name === g);
    if (found) found.items.push(item); else groups.push({ name: g, items: [item] });
  }

  const userName = user?.name ?? "PlacementOS user";
  const userSub = role === "student" && me ? `${me.branch} · CGPA ${me.cgpa.toFixed(1)}`
    : role === "recruiter" ? `${user?.company ?? "Recruiter"} · Recruiter workspace`
    : "Training & Placement Office";

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-3 pt-6"><Logo light /></div>
      {/* College identity block (white-label) */}
      <div className="mx-4 mb-4 flex items-center gap-3 rounded-2xl bg-white/7 p-3.5 ring-1 ring-white/10">
        <span className="grid size-11 shrink-0 place-items-center rounded-[13px] font-display text-[13px] font-extrabold text-white shadow-md"
          style={{ background: "linear-gradient(135deg, var(--color-brand), var(--color-brand-dark))" }}>
          {settings.shortName.slice(0, 4)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-bold leading-tight text-[#f4f1e8]" title={settings.name}>
            {settings.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8fb3a4]">
            <MapPin size={11} /> {settings.city} · {settings.season.replace("Placement Season ", "")}
          </span>
        </span>
      </div>
      <p className="px-5 pb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8fb3a4]">
        {role === "student" ? "Student workspace" : role === "recruiter" ? "Recruiter workspace" : "Placement cell · TPO"}
      </p>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-2" aria-label="Main">
        {groups.map((g) => (
          <div key={g.name || "main"} className="mb-1">
            {g.name && (
              <p className="px-3.5 pb-1 pt-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6f8aa3]">{g.name}</p>
            )}
            <div className="space-y-1">
              {g.items.map((item) => (
                <button key={item.key} data-navkey={item.key} onClick={() => { setView(item.key); setMenuOpen(false); }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-semibold transition ${
                    view === item.key
                      ? "text-white shadow-lg"
                      : "text-[#c3d2e0] hover:bg-white/8 hover:text-white"
                  }`}
                  style={view === item.key
                    ? { background: "linear-gradient(135deg, var(--color-brand), var(--color-brand-dark))" }
                    : undefined}
                  aria-current={view === item.key ? "page" : undefined}>
                  {item.icon}<span className="flex-1">{item.label}</span>
                  {!!item.badge && (
                    <span className="grid size-5 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
                      {Math.min(item.badge, 9)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="space-y-2 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-white/7 p-3 ring-1 ring-white/10">
          {role === "recruiter"
            ? <CompanyMark company={user?.company ?? "Company"} size={38} />
            : <Avatar name={userName} size={38} />}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold text-[#f4f1e8]">{userName}</span>
            <span className="block truncate text-[11px] text-[#8fb3a4]">{userSub}</span>
          </span>
          <button aria-label="Log out" title="Log out"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-[#c3d2e0] hover:bg-white/10 hover:text-white"
            onClick={async () => { await logout(); router.push("/"); }}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory lg:flex" style={accentStyle(settings.accent)}>
      <aside className="no-print sticky top-0 hidden h-screen w-[272px] shrink-0 lg:block"
        style={{ background: "linear-gradient(180deg, #10283f, var(--color-ink) 55%, #0a1a2b)" }}>
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] shadow-2xl"
            style={{ background: "linear-gradient(180deg, #10283f, var(--color-ink) 55%, #0a1a2b)" }}>{sidebar}</aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 border-b border-line bg-ivory/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-3.5 sm:px-6">
            <button className="btn btn-ghost btn-sm lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-bold text-ink sm:text-xl">{title}</h1>
              <p className="hidden truncate text-xs text-muted sm:block">
                {settings.name} · {userSub}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <label className="hidden items-center gap-2 md:flex">
                <span className="sr-only">Placement season</span>
                <select className="input w-auto py-2 text-[13px] font-semibold" value={settings.season}
                  onChange={(e) => updateSettings({ season: e.target.value })} aria-label="Placement season">
                  {["Placement Season 2025–26", "Placement Season 2026–27", "Placement Season 2027–28"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-ghost btn-sm" onClick={() => setPaletteOpen(true)}>
                <Search size={15} /> <span className="hidden sm:inline">Jump to…</span>
                <kbd className="hidden rounded bg-[#efe9da] px-1.5 py-0.5 text-[10px] font-bold text-muted md:inline">Ctrl K</kbd>
              </button>
              <div className="relative">
                <button className="btn btn-ghost btn-sm relative" aria-label={`Notifications, ${unread} unread`}
                  onClick={() => {
                    const opening = !bellOpen;
                    setBellOpen(opening);
                    if (opening) {
                      void markNotificationsRead();
                      if (role === "student") myAnnouncements.forEach((a) => void markAnnouncementRead(a.id));
                    }
                  }}>
                  <Bell size={16} />
                  {unread > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
                      {Math.min(unread, 9)}
                    </span>
                  )}
                </button>
                {bellOpen && (
                  <div className="card absolute right-0 top-[calc(100%+8px)] z-40 w-[min(360px,88vw)] p-2">
                    <div className="scrollbar-thin max-h-[400px] overflow-y-auto">
                      {myAnnouncements.length > 0 && (
                        <>
                          <p className="flex items-center gap-1.5 px-2.5 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                            <Megaphone size={12} /> Announcements
                          </p>
                          <ul>
                            {myAnnouncements.slice(0, 4).map((a) => (
                              <li key={a.id} className="rounded-xl bg-brand-soft/60 px-2.5 py-2 text-[13px] leading-snug">
                                <strong className="text-ink">{a.title}</strong>
                                <span className="mt-0.5 block text-xs text-[#3d4f63]">{a.body}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      <p className="px-2.5 pb-1.5 pt-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Notifications</p>
                      {notifications.length === 0 && (
                        <p className="px-2.5 py-2 text-[13px] text-muted">No notifications yet.</p>
                      )}
                      <ul>
                        {notifications.slice(0, 10).map((n) => (
                          <li key={n.id} className="rounded-xl px-2.5 py-2 text-[13px] leading-snug hover:bg-[#faf6ea]">
                            <strong className="text-ink">{n.title}</strong>
                            <span className="mt-0.5 block text-xs text-[#3d4f63]">{n.body}</span>
                            <span className="mt-0.5 block text-[11px] text-muted">
                              {new Date(n.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
              {role === "student" ? <Avatar name={userName} /> : role === "recruiter"
                ? <CompanyMark company={user?.company ?? "Company"} size={36} />
                : <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand-dark"><Building2 size={17} /></span>}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="no-print mx-auto max-w-[1280px] px-4 pb-8 text-xs text-muted sm:px-6">
          PlacementOS for {settings.name} · Your college workspace data is private to your college.{" "}
          <Link href="/" className="font-semibold text-brand-dark underline underline-offset-2">Back to home</Link>
        </footer>
      </div>

      {paletteOpen && (
        <CommandPalette
          nav={nav}
          drives={drives.map((d) => ({ id: d.id, label: `${d.company} — ${d.role}` }))}
          onClose={() => setPaletteOpen(false)}
          onNav={(v) => { setView(v); setPaletteOpen(false); }}
          onDrive={(id) => {
            setPaletteOpen(false);
            setView("drives");
            sessionStorage.setItem("pos-open-drive", id);
            window.dispatchEvent(new Event("pos-open-drive"));
          }}
        />
      )}
      <Toasts />
    </div>
  );
}

function CommandPalette({
  nav, drives, onClose, onNav, onDrive,
}: {
  nav: NavItem[];
  drives: { id: string; label: string }[];
  onClose: () => void;
  onNav: (v: string) => void;
  onDrive: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const views = nav.filter((n) => !query || n.label.toLowerCase().includes(query))
      .map((n) => ({ key: `view-${n.key}`, label: n.label, hint: "View", run: () => onNav(n.key) }));
    const driveHits = drives.filter((d) => query && d.label.toLowerCase().includes(query))
      .map((d) => ({ key: `drive-${d.id}`, label: d.label, hint: "Drive", run: () => onDrive(d.id) }));
    return [...views, ...driveHits].slice(0, 10);
  }, [q, nav, drives, onNav, onDrive]);

  return (
    <div className="no-print fixed inset-0 z-50 grid place-items-start justify-center bg-ink/45 px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <button aria-label="Close" className="absolute inset-0" onClick={onClose} />
      <div className="card relative w-full max-w-[520px] overflow-hidden p-2">
        <div className="flex items-center gap-2 px-2">
          <Search size={17} className="shrink-0 text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && results[0]) results[0].run(); }}
            placeholder="Jump to a view or search a drive…" className="w-full bg-transparent py-3 text-[15px] outline-none" />
          <button onClick={onClose} aria-label="Close palette" className="text-muted hover:text-ink"><X size={17} /></button>
        </div>
        <ul className="border-t border-line pt-1.5">
          {results.length === 0 && <li className="px-3 py-4 text-sm text-muted">No matches for “{q}”.</li>}
          {results.map((r) => (
            <li key={r.key}>
              <button onClick={r.run} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-brand-soft">
                {r.label}<span className="chip bg-[#efe9da] text-muted">{r.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-1.5 px-3 pb-2 pt-1 text-[11px] text-muted">
          <GraduationCap size={13} /> Press Enter for the first result · Esc to close
        </p>
      </div>
    </div>
  );
}
