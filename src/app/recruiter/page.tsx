"use client";
import { Building2, CalendarDays, LayoutDashboard, Users } from "lucide-react";
import { Shell } from "@/components/shell";
import {
  PlacementCalendar, RecruiterCandidates, RecruiterDashboard, RecruiterDrives,
} from "@/components/product";
import { usePlacement } from "@/lib/store";

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, group: "Overview" },
  { key: "calendar", label: "Calendar", icon: <CalendarDays size={17} />, group: "Overview" },
  { key: "candidates", label: "Candidates", icon: <Users size={17} />, group: "Hiring" },
  { key: "drives", label: "Our Drives", icon: <Building2 size={17} />, group: "Hiring" },
];
const TITLES: Record<string, string> = {
  dashboard: "Recruiter dashboard", calendar: "Placement calendar",
  candidates: "Candidates", drives: "Our drives",
};

export default function RecruiterPage() {
  const { view, setView } = usePlacement();
  return (
    <Shell role="recruiter" nav={NAV} title={TITLES[view] ?? TITLES.dashboard}>
      {view === "dashboard" && <RecruiterDashboard go={setView} />}
      {view === "calendar" && <PlacementCalendar role="recruiter" go={setView} />}
      {view === "candidates" && <RecruiterCandidates />}
      {view === "drives" && <RecruiterDrives />}
    </Shell>
  );
}
