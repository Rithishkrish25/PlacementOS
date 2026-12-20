import { create } from "zustand";
import type {
  ActivityEvent, Announcement, AppNotification, AppUser, Application,
  CollegeSettings, Drive, Experience, Offer, OfferStatus, Role, Stage, Student,
} from "./types";

export interface Toast { id: string; message: string; tone: "success" | "info" }

const EMPTY_SETTINGS: CollegeSettings = {
  name: "Your College", shortName: "College", city: "",
  accent: "emerald", season: "Placement Season 2026–27", academicYear: "2026–27",
};

interface Bootstrap {
  user: AppUser;
  college: CollegeSettings;
  settings: CollegeSettings;
  drives: Drive[];
  students: Student[];
  applications: Application[];
  offers: Offer[];
  announcements: Announcement[];
  notifications: AppNotification[];
  activity: ActivityEvent[];
  experiences: Experience[];
  prepChecks: Record<string, boolean>;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
  return body as T;
}

interface PlacementState {
  role: Role | null;
  user: AppUser | null;
  view: string;
  drives: Drive[];
  students: Student[];
  applications: Application[];
  offers: Offer[];
  activity: ActivityEvent[];
  prepChecks: Record<string, boolean>;
  settings: CollegeSettings;
  announcements: Announcement[];
  notifications: AppNotification[];
  experiences: Experience[];
  toasts: Toast[];
  hydrated: boolean;
  loading: boolean;

  bootstrap: () => Promise<boolean>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setView: (view: string) => void;
  apply: (driveId: string, resumeVersion: string) => Promise<void>;
  setStage: (applicationId: string, stage: Stage, opts?: { silent?: boolean }) => Promise<void>;
  bulkAdvance: (applicationIds: string[]) => Promise<void>;
  addDrive: (drive: Omit<Drive, "id">) => Promise<void>;
  togglePrep: (key: string) => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  updateSettings: (patch: Partial<CollegeSettings>) => Promise<void>;
  regenerateCodes: () => Promise<void>;
  postAnnouncement: (ann: Omit<Announcement, "id" | "at" | "readBy">) => Promise<void>;
  markAnnouncementRead: (id: string) => Promise<void>;
  importStudents: (rows: Record<string, unknown>[]) => Promise<{ imported: number; skipped: number }>;
  setOfferStatus: (offerId: string, status: OfferStatus) => Promise<void>;
  addExperience: (exp: Omit<Experience, "id" | "authorName" | "at">) => Promise<void>;
  updateProfile: (patch: Record<string, unknown>) => Promise<void>;
  toast: (message: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: string) => void;
}

let seq = 1000;
const uid = (p: string) => `${p}-${Date.now()}-${seq++}`;

export const usePlacement = create<PlacementState>()((set, get) => {
  const fail = (e: unknown) =>
    get().toast(e instanceof Error ? e.message : "Something went wrong.", "info");

  const applyBootstrap = (b: Bootstrap) => set({
    user: b.user, role: b.user.role, settings: b.settings ?? b.college,
    drives: b.drives, students: b.students, applications: b.applications,
    offers: b.offers, announcements: b.announcements,
    notifications: b.notifications, activity: b.activity,
    experiences: b.experiences, prepChecks: b.prepChecks,
    hydrated: true, loading: false,
  });

  return {
    role: null, user: null, view: "dashboard",
    drives: [], students: [], applications: [], offers: [], activity: [],
    prepChecks: {}, settings: EMPTY_SETTINGS, announcements: [],
    notifications: [], experiences: [], toasts: [],
    hydrated: false, loading: false,

    bootstrap: async () => {
      if (get().loading) return !!get().user;
      set({ loading: true });
      try {
        applyBootstrap(await api<Bootstrap>("/api/bootstrap"));
        return true;
      } catch {
        set({ user: null, role: null, hydrated: true, loading: false });
        return false;
      }
    },
    refresh: async () => {
      try { applyBootstrap(await api<Bootstrap>("/api/bootstrap")); } catch { /* keep current */ }
    },
    logout: async () => {
      try { await api("/api/auth/logout", { method: "POST" }); } catch { /* still clear locally */ }
      set({
        user: null, role: null, view: "dashboard", drives: [], students: [],
        applications: [], offers: [], activity: [], prepChecks: {},
        settings: EMPTY_SETTINGS, announcements: [], notifications: [], experiences: [],
      });
    },
    setView: (view) => set({ view }),

    toast: (message, tone = "success") => {
      const id = uid("toast");
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
      setTimeout(() => get().dismissToast(id), 4200);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    apply: async (driveId, resumeVersion) => {
      const drive = get().drives.find((d) => d.id === driveId);
      try {
        await api("/api/applications", {
          method: "POST", body: JSON.stringify({ driveId, resumeVersion }),
        });
        await get().refresh();
        get().toast(`Applied to ${drive?.company ?? "drive"} — track it in My Applications.`);
      } catch (e) { fail(e); }
    },

    setStage: async (applicationId, stage, opts) => {
      const s = get();
      const app = s.applications.find((a) => a.id === applicationId);
      const student = s.students.find((x) => x.id === app?.studentId);
      const drive = s.drives.find((d) => d.id === app?.driveId);
      try {
        await api(`/api/applications/${applicationId}`, {
          method: "PATCH", body: JSON.stringify({ stage }),
        });
        await get().refresh();
        if (!opts?.silent) {
          get().toast(
            stage === "Rejected"
              ? `${student?.name ?? "Student"} marked not selected at ${drive?.company ?? "the company"}.`
              : `${student?.name ?? "Student"} → ${stage} at ${drive?.company ?? "the company"}. The student has been notified.`,
            stage === "Rejected" ? "info" : "success",
          );
        }
      } catch (e) { fail(e); }
    },

    bulkAdvance: async (ids) => {
      try {
        const { moved } = await api<{ moved: number }>("/api/applications/bulk", {
          method: "POST", body: JSON.stringify({ ids, action: "advance" }),
        });
        await get().refresh();
        if (moved) get().toast(`${moved} student(s) advanced to their next round.`);
      } catch (e) { fail(e); }
    },

    addDrive: async (drive) => {
      try {
        await api("/api/drives", { method: "POST", body: JSON.stringify(drive) });
        await get().refresh();
        get().toast(`${drive.company} drive is live for students.`);
      } catch (e) { fail(e); throw e; }
    },

    togglePrep: async (key) => {
      const done = !get().prepChecks[key];
      set((s) => ({ prepChecks: { ...s.prepChecks, [key]: done } }));
      const [driveId, itemId] = key.split(":");
      try {
        await api("/api/prep", {
          method: "POST", body: JSON.stringify({ driveId, itemId, done }),
        });
      } catch (e) {
        set((s) => ({ prepChecks: { ...s.prepChecks, [key]: !done } }));
        fail(e);
      }
    },

    markNotificationsRead: async () => {
      if (!get().notifications.some((n) => !n.read)) return;
      set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      try { await api("/api/notifications/read-all", { method: "POST" }); } catch { /* non-critical */ }
    },

    updateSettings: async (patch) => {
      const prev = get().settings;
      set({ settings: { ...prev, ...patch } });
      try {
        const { college } = await api<{ college: CollegeSettings }>("/api/settings", {
          method: "PATCH", body: JSON.stringify(patch),
        });
        set({ settings: college });
      } catch (e) { set({ settings: prev }); fail(e); }
    },

    regenerateCodes: async () => {
      try {
        const { college } = await api<{ college: CollegeSettings }>("/api/settings", {
          method: "PATCH", body: JSON.stringify({ regenerateCodes: true }),
        });
        set({ settings: college });
        get().toast("New invite codes generated. Old codes no longer work.");
      } catch (e) { fail(e); }
    },

    postAnnouncement: async (ann) => {
      try {
        await api("/api/announcements", { method: "POST", body: JSON.stringify(ann) });
        await get().refresh();
        get().toast("Announcement posted — targeted students have been notified.");
      } catch (e) { fail(e); throw e; }
    },

    markAnnouncementRead: async (id) => {
      const me = currentStudent(get().students);
      if (!me) return;
      set((s) => ({
        announcements: s.announcements.map((a) =>
          a.id === id && !a.readBy.includes(me.id)
            ? { ...a, readBy: [...a.readBy, me.id] } : a),
      }));
      try { await api(`/api/announcements/${id}/read`, { method: "POST" }); } catch { /* non-critical */ }
    },

    importStudents: async (rows) => {
      const result = await api<{ imported: number; skipped: number }>("/api/import/students", {
        method: "POST", body: JSON.stringify({ rows }),
      });
      await get().refresh();
      if (result.imported) get().toast(`${result.imported} student(s) imported into the directory.`);
      return result;
    },

    setOfferStatus: async (offerId, status) => {
      const s = get();
      const offer = s.offers.find((o) => o.id === offerId);
      const student = s.students.find((x) => x.id === offer?.studentId);
      try {
        await api(`/api/offers/${offerId}`, {
          method: "PATCH", body: JSON.stringify({ status }),
        });
        await get().refresh();
        get().toast(
          status === "accepted"
            ? `${student?.name ?? "Student"} is now a confirmed placement.`
            : `Offer marked ${status}.`,
        );
      } catch (e) { fail(e); }
    },

    addExperience: async (exp) => {
      try {
        await api("/api/experiences", { method: "POST", body: JSON.stringify(exp) });
        await get().refresh();
        get().toast("Experience shared with your college.");
      } catch (e) { fail(e); throw e; }
    },

    updateProfile: async (patch) => {
      await api("/api/profile", { method: "PATCH", body: JSON.stringify(patch) });
      await get().refresh();
    },
  };
});

/** For a signed-in student, bootstrap returns exactly their own profile. */
export const currentStudent = (students: Student[]): Student | undefined => students[0];
