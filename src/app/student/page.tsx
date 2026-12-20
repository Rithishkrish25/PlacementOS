"use client";
import {
  Award, BookOpenCheck, Briefcase, Building2, CalendarDays, LayoutDashboard,
  Megaphone, SlidersHorizontal, UserRound,
} from "lucide-react";
import { Shell } from "@/components/shell";
import {
  PrepAndExperiences, Simulator, StudentApplications, StudentDashboard,
  StudentDrives, StudentOffers, StudentProfilePage,
} from "@/components/student";
import { PlacementCalendar, StudentAnnouncements } from "@/components/product";
import { announcementForStudent } from "@/lib/engine";
import { currentStudent, usePlacement } from "@/lib/store";

const TITLES: Record<string, string> = {
  dashboard: "Student dashboard", drives: "Placement drives",
  applications: "My applications", prep: "Prep & interview experiences",
  simulator: "What-if eligibility simulator", offers: "Offer comparison",
  calendar: "Placement calendar", announcements: "Announcements", profile: "My profile",
};

export default function StudentPage() {
  const { view, setView, announcements, drives, students, applications } = usePlacement();
  const me = currentStudent(students);
  const unread = me ? announcements.filter(
    (a) => announcementForStudent(a, me, drives, applications) && !a.readBy.includes(me.id),
  ).length : 0;
  const nav = [
    { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} />, group: "Overview" },
    { key: "calendar", label: "Calendar", icon: <CalendarDays size={17} />, group: "Overview" },
    { key: "announcements", label: "Announcements", icon: <Megaphone size={17} />, group: "Overview", badge: unread },
    { key: "drives", label: "Drives", icon: <Building2 size={17} />, group: "Placement" },
    { key: "applications", label: "My Applications", icon: <Briefcase size={17} />, group: "Placement" },
    { key: "offers", label: "My Offers", icon: <Award size={17} />, group: "Placement" },
    { key: "prep", label: "Prep & Experiences", icon: <BookOpenCheck size={17} />, group: "Prepare" },
    { key: "simulator", label: "What-If Simulator", icon: <SlidersHorizontal size={17} />, group: "Prepare" },
    { key: "profile", label: "My Profile", icon: <UserRound size={17} />, group: "Account" },
  ];
  return (
    <Shell role="student" nav={nav} title={TITLES[view] ?? TITLES.dashboard}>
      {view === "dashboard" && <StudentDashboard go={setView} />}
      {view === "calendar" && <PlacementCalendar role="student" go={setView} />}
      {view === "announcements" && <StudentAnnouncements />}
      {view === "drives" && <StudentDrives />}
      {view === "applications" && <StudentApplications />}
      {view === "prep" && <PrepAndExperiences />}
      {view === "simulator" && <Simulator />}
      {view === "offers" && <StudentOffers />}
      {view === "profile" && <StudentProfilePage />}
    </Shell>
  );
}
