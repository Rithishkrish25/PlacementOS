"use client";
import {
  Award, BarChart3, Building2, CalendarDays, FileBarChart, History,
  LayoutDashboard, Megaphone, Settings, Upload, Users, UserSquare2,
} from "lucide-react";
import { Shell } from "@/components/shell";
import {
  TpoActivity, TpoAnalytics, TpoDashboard, TpoDrives, TpoPipeline,
} from "@/components/tpo";
import {
  CollegeSettingsPage, CsvImport, OffersTracker, PlacementCalendar,
  Reports, StudentDirectory, TpoAnnouncements,
} from "@/components/product";
import { usePlacement } from "@/lib/store";

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, group: "Overview" },
  { key: "calendar", label: "Calendar", icon: <CalendarDays size={17} />, group: "Overview" },
  { key: "drives", label: "Drives & Builder", icon: <Building2 size={17} />, group: "Manage" },
  { key: "pipeline", label: "Student Pipeline", icon: <Users size={17} />, group: "Manage" },
  { key: "directory", label: "Student Directory", icon: <UserSquare2 size={17} />, group: "Manage" },
  { key: "offers", label: "Offer Tracker", icon: <Award size={17} />, group: "Manage" },
  { key: "announcements", label: "Announcements", icon: <Megaphone size={17} />, group: "Manage" },
  { key: "import", label: "Import Students", icon: <Upload size={17} />, group: "Manage" },
  { key: "analytics", label: "Analytics", icon: <BarChart3 size={17} />, group: "Insights" },
  { key: "reports", label: "Reports", icon: <FileBarChart size={17} />, group: "Insights" },
  { key: "activity", label: "Activity Log", icon: <History size={17} />, group: "Insights" },
  { key: "settings", label: "College Settings", icon: <Settings size={17} />, group: "Workspace" },
];
const TITLES: Record<string, string> = {
  dashboard: "Placement cell dashboard", calendar: "Placement calendar",
  drives: "Drives & drive builder", pipeline: "Student pipeline",
  directory: "Student directory", offers: "Offer tracker",
  announcements: "Announcements", import: "Import students",
  analytics: "Placement analytics", reports: "Reports",
  activity: "Activity & audit log", settings: "College settings & branding",
};

export default function TpoPage() {
  const { view, setView } = usePlacement();
  return (
    <Shell role="tpo" nav={NAV} title={TITLES[view] ?? TITLES.dashboard}>
      {view === "dashboard" && <TpoDashboard go={setView} />}
      {view === "calendar" && <PlacementCalendar role="tpo" go={setView} />}
      {view === "drives" && <TpoDrives />}
      {view === "pipeline" && <TpoPipeline />}
      {view === "directory" && <StudentDirectory />}
      {view === "offers" && <OffersTracker />}
      {view === "announcements" && <TpoAnnouncements />}
      {view === "import" && <CsvImport />}
      {view === "analytics" && <TpoAnalytics />}
      {view === "reports" && <Reports />}
      {view === "activity" && <TpoActivity />}
      {view === "settings" && <CollegeSettingsPage />}
    </Shell>
  );
}
