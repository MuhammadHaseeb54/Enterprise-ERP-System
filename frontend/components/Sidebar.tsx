"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/lib/auth";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  CalendarCheck,
  FileText,
  BarChart3,
  Wallet,
  TrendingUp,
  Database,
  UserCircle,
  ChevronDown,
  LogOut,
  Building2,
  CreditCard,
  Menu,
  X,
  Banknote,
} from "lucide-react";

type NavItem = {
  href?: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { href: string; label: string; icon?: React.ComponentType<{ className?: string }> }[];
};

const navMap: Record<"admin" | "teacher" | "student", { group: string; items: NavItem[] }[]> = {
  admin: [
    {
      group: "MAIN MENU",
      items: [
        { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/students", label: "Students", icon: GraduationCap },
        { href: "/admin/teachers", label: "Teachers", icon: Users },
        { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
      ],
    },
    {
      group: "ACADEMICS",
      items: [
        { href: "/admin/exams", label: "Exams", icon: FileText },
        { href: "/admin/results", label: "Results", icon: BarChart3 },
      ],
    },
    {
      group: "FINANCE & REPORTS",
      items: [
        {
          label: "Finance",
          icon: Wallet,
          children: [
            { href: "/admin/fees", label: "Student Fees", icon: CreditCard },
            { href: "/admin/salaries", label: "Teacher Salaries", icon: Banknote },
          ],
        },
        { href: "/admin/reports", label: "Reports", icon: TrendingUp },
      ],
    },
    {
      group: "SYSTEM",
      items: [
        { href: "/admin/db-viewer", label: "DB View", icon: Database },
        { href: "/admin/profile", label: "Profile", icon: UserCircle },
      ],
    },
  ],
  teacher: [
    {
      group: "FACULTY WORKSPACE",
      items: [
        { href: "/teacher/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/teacher/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/teacher/exams", label: "Exams", icon: FileText },
        { href: "/teacher/results", label: "Results", icon: BarChart3 },
      ],
    },
    {
      group: "ACCOUNT",
      items: [{ href: "/teacher/profile", label: "Profile", icon: UserCircle }],
    },
  ],
  student: [
    {
      group: "STUDENT PORTAL",
      items: [
        { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/student/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/student/results", label: "My Results", icon: BarChart3 },
        { href: "/student/fees", label: "Fees", icon: CreditCard },
      ],
    },
    {
      group: "ACCOUNT",
      items: [{ href: "/student/profile", label: "Profile", icon: UserCircle }],
    },
  ],
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = user?.role || "admin";
  const sections = navMap[role] || [];

  const roleTheme = {
    admin: {
      sidebarBg: "bg-gradient-to-b from-[#0A1931] via-[#102648] to-[#0B2D3A]",
      mobileBarBg: "bg-gradient-to-r from-[#0A1931] via-[#112A4E] to-[#0C313E]",
      topGlow: "bg-emerald-400/18",
      bottomGlow: "bg-sky-400/15",
      brandIcon: "from-emerald-400 via-teal-500 to-cyan-500 shadow-emerald-950/50",
      brandAccent: "text-emerald-300",
      activePill:
        "bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold shadow-md shadow-emerald-950/45",
      groupIcon: "text-emerald-300",
      avatarRing: "from-emerald-400/35 to-cyan-400/35 border-emerald-300/50 text-emerald-200",
      dot: "bg-emerald-400",
      roleLabel: "text-emerald-300/95",
      footerBg: "bg-[#071427]/75",
    },
    teacher: {
      sidebarBg: "bg-gradient-to-b from-[#082032] via-[#0E3144] to-[#0B393B]",
      mobileBarBg: "bg-gradient-to-r from-[#082032] via-[#0E3144] to-[#0B393B]",
      topGlow: "bg-teal-400/20",
      bottomGlow: "bg-amber-400/14",
      brandIcon: "from-teal-400 via-emerald-500 to-amber-400 shadow-teal-950/50",
      brandAccent: "text-teal-300",
      activePill:
        "bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold shadow-md shadow-teal-950/45",
      groupIcon: "text-teal-300",
      avatarRing: "from-teal-400/35 to-amber-400/30 border-teal-300/50 text-teal-200",
      dot: "bg-teal-400",
      roleLabel: "text-teal-300/95",
      footerBg: "bg-[#061826]/75",
    },
    student: {
      sidebarBg: "bg-gradient-to-b from-[#13193B] via-[#1B2759] to-[#123354]",
      mobileBarBg: "bg-gradient-to-r from-[#13193B] via-[#1B2759] to-[#123354]",
      topGlow: "bg-indigo-400/22",
      bottomGlow: "bg-pink-400/16",
      brandIcon: "from-indigo-400 via-violet-500 to-cyan-400 shadow-indigo-950/50",
      brandAccent: "text-indigo-300",
      activePill:
        "bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 text-white font-semibold shadow-md shadow-indigo-950/45",
      groupIcon: "text-indigo-300",
      avatarRing: "from-indigo-400/35 to-pink-400/30 border-indigo-300/50 text-indigo-200",
      dot: "bg-sky-400",
      roleLabel: "text-indigo-300/95",
      footerBg: "bg-[#0D1330]/75",
    },
  }[role];

  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () =>
      new Set(
        sections
          .flatMap((s) => s.items)
          .filter((item) => item.children)
          .map((item) => item.label)
      )
  );

  function toggleGroup(label: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  const initials = (user?.name || "ER")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = () => (
    <div
      className={`relative flex flex-col h-full ${roleTheme.sidebarBg} text-slate-200 select-none overflow-hidden`}
    >
      {/* Decorative Ambient Glows */}
      <div
        className={`pointer-events-none absolute -top-20 -right-16 w-48 h-48 rounded-full blur-3xl ${roleTheme.topGlow}`}
      />
      <div
        className={`pointer-events-none absolute bottom-16 -left-16 w-44 h-44 rounded-full blur-3xl ${roleTheme.bottomGlow}`}
      />

      {/* Brand Header */}
      <div className="relative z-10 px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link
          href={`/${role}/dashboard`}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 group"
        >
          <div
            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleTheme.brandIcon} text-white flex items-center justify-center shadow-lg group-hover:scale-105 group-hover:rotate-2 transition-transform duration-200`}
          >
            <Building2 className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="text-[15px] font-extrabold tracking-tight text-white leading-tight">
              ENTERPRISE <span className={roleTheme.brandAccent}>ERP</span>
            </div>
            <div className="text-[10px] font-medium text-slate-300/75 uppercase tracking-wider">
              Manage • Automate • Grow
            </div>
          </div>
        </Link>

        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
        {sections.map((section) => (
          <div key={section.group}>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-300/60">
              {section.group}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                if (item.children) {
                  const isOpen = openGroups.has(item.label);
                  const isGroupActive = item.children.some((c) => pathname.startsWith(c.href));
                  return (
                    <div key={item.label}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(item.label)}
                        className={`group w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer ${
                          isGroupActive
                            ? "bg-white/12 text-white font-semibold"
                            : "text-slate-300 hover:bg-white/8 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
                              isGroupActive ? roleTheme.groupIcon : "text-slate-400"
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <div
                        className={`overflow-hidden transition-all duration-200 ${
                          isOpen ? "max-h-40 opacity-100 mt-1" : "max-h-0 opacity-0"
                        }`}
                      >
                        <div className="ml-4 pl-3 space-y-1 border-l border-white/15">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isActive = pathname.startsWith(child.href);
                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setMobileOpen(false)}
                                className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-200 ${
                                  isActive
                                    ? roleTheme.activePill
                                    : "text-slate-300 hover:bg-white/8 hover:text-white hover:translate-x-0.5"
                                }`}
                              >
                                {ChildIcon && (
                                  <ChildIcon
                                    className={`w-3.5 h-3.5 ${
                                      isActive ? "text-white" : "text-slate-400"
                                    }`}
                                  />
                                )}
                                <span>{child.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                }

                const isActive = pathname.startsWith(item.href!);
                return (
                  <Link
                    key={item.href}
                    href={item.href!}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                      isActive
                        ? roleTheme.activePill
                        : "text-slate-300 hover:bg-white/8 hover:text-white hover:translate-x-0.5"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? "text-white" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card & Sign Out */}
      <div className={`relative z-10 p-3.5 border-t border-white/10 ${roleTheme.footerBg} backdrop-blur-md`}>
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-white/5 border border-white/10">
          <div className="relative flex-shrink-0">
            <div
              className={`w-9 h-9 rounded-full bg-gradient-to-br ${roleTheme.avatarRing} border flex items-center justify-center font-bold text-xs`}
            >
              {initials}
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${roleTheme.dot} ring-2 ring-[#0B1C33]`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {user?.name || "User"}
            </div>
            <div className={`text-[11px] ${roleTheme.roleLabel} capitalize truncate`}>
              {user?.role || role} Account
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const target =
                role === "teacher"
                  ? "/auth/teacher/login"
                  : role === "student"
                  ? "/auth/student/login"
                  : "/auth/admin/login";
              logout();
              router.push(target);
            }}
            title="Logout"
            className="p-2 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer flex-shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div
        className={`lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 ${roleTheme.mobileBarBg} text-white border-b border-white/10 shadow-md`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg bg-gradient-to-br ${roleTheme.brandIcon} text-white flex items-center justify-center`}
          >
            <Building2 className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight">
            ENTERPRISE <span className={roleTheme.brandAccent}>ERP</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs animate-erp-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl animate-erp-slide-left">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 lg:flex-col z-40 shadow-lg">
        {renderSidebarContent()}
      </aside>
    </>
  );
}
