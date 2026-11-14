"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/lib/auth";
import {
  Users,
  Search,
  Bell,
  ChevronDown,
  ChevronUp,
  FolderArchive,
  BarChart3,
  UserPlus,
  Sliders,
  Award,
  Calendar,
  Newspaper,
  HelpCircle,
  LogOut,
  GraduationCap,
  LayoutDashboard,
  Wallet,
  Database,
  UserCheck,
  FileText,
  Smile,
  Shield,
  Layers,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [employeesOpen, setEmployeesOpen] = useState(true);
  const [financeOpen, setFinanceOpen] = useState(true);

  const role = user?.role || "admin";

  return (
    <aside className="w-full lg:w-68 bg-[#101115] text-[#E2E4E9] border-r border-white/5 lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex lg:flex-col lg:overflow-y-auto z-40 select-none">
      {/* Top Profile Card */}
      <div className="p-5 border-b border-white/5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#5245CC] to-[#E9FFA6] p-[1.5px] flex-shrink-0">
              <div className="w-full h-full rounded-full bg-[#181920] flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                {user?.name ? (
                  user.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
                ) : (
                  "RV"
                )}
              </div>
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#E9FFA6] ring-2 ring-[#101115]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate tracking-tight">
              {user?.name || "Rinat Vasilevsky"}
            </div>
            <div className="text-xs text-[#9496A1] truncate capitalize">
              {role === "admin" ? "Business Analyst" : role === "teacher" ? "Faculty Teacher" : "Enrolled Student"}
            </div>
          </div>
        </div>

        {/* Profile Switch / Logout Button */}
        <button
          onClick={() => {
            logout();
            router.push("/auth/login");
          }}
          title="Sign out"
          className="p-2 rounded-xl border border-white/10 hover:border-white/20 hover:bg-white/5 text-[#9496A1] hover:text-white transition flex-shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="px-5 pt-4 pb-2">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-white/40 absolute left-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#171820] text-xs text-white placeholder-white/40 rounded-xl pl-9 pr-3 py-2 border border-white/5 focus:outline-none focus:border-[#E9FFA6]/40 transition"
          />
        </div>
      </div>

      {/* Notifications Pill */}
      <div className="px-5 py-2">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#9496A1] hover:text-white hover:bg-white/5 transition cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4" />
            <span>Notifications</span>
          </div>
          <span className="bg-[#E9FFA6] text-[#0D0E12] font-black text-[10px] px-2 py-0.5 rounded-full tracking-wide">
            99+
          </span>
        </div>
      </div>

      <div className="h-px bg-white/5 mx-5 my-2" />

      {/* Main Navigation */}
      <nav className="p-4 space-y-1 flex-1 overflow-y-auto text-sm">
        {/* Admin Navigation */}
        {role === "admin" && (
          <>
            {/* Dashboard */}
            <Link
              href="/admin/dashboard"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname === "/admin/dashboard"
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            {/* Employees Collapsible Group matching screenshot */}
            <div className="pt-1">
              <button
                onClick={() => setEmployeesOpen(!employeesOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-white hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#E9FFA6] text-[#0D0E12] flex items-center justify-center">
                    <Users className="w-3 h-3 stroke-[2.5]" />
                  </div>
                  <span className="font-semibold text-white">Employees</span>
                </div>
                {employeesOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-white/50" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-white/50" />
                )}
              </button>

              {employeesOpen && (
                <div className="ml-4 pl-3 border-l border-white/10 mt-1 space-y-1">
                  {/* Current staff - Active style matches reference */}
                  <Link
                    href="/admin/teachers"
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      pathname.startsWith("/admin/teachers")
                        ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25 font-semibold"
                        : "text-[#9496A1] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Current staff</span>
                  </Link>

                  <Link
                    href="/admin/students"
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      pathname.startsWith("/admin/students")
                        ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25 font-semibold"
                        : "text-[#9496A1] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>Archive / Students</span>
                  </Link>

                  <Link
                    href="/admin/reports"
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      pathname.startsWith("/admin/reports")
                        ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25 font-semibold"
                        : "text-[#9496A1] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Statistics</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Other core menu items matching reference */}
            <Link
              href="/admin/students"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname === "/admin/students" && !pathname.startsWith("/admin/teachers")
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Recruitment</span>
            </Link>

            <Link
              href="/admin/attendance"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/admin/attendance")
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Management activity</span>
            </Link>

            <Link
              href="/admin/exams"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/admin/exams") || pathname.startsWith("/admin/results")
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Advancement & Exams</span>
            </Link>

            {/* Finance Dropdown */}
            <div className="pt-1">
              <button
                onClick={() => setFinanceOpen(!financeOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-[#9496A1] hover:text-white hover:bg-white/5 transition"
              >
                <div className="flex items-center gap-3">
                  <Wallet className="w-4 h-4" />
                  <span>Finance & Salaries</span>
                </div>
                {financeOpen ? (
                  <ChevronUp className="w-3 h-3 text-white/40" />
                ) : (
                  <ChevronDown className="w-3 h-3 text-white/40" />
                )}
              </button>

              {financeOpen && (
                <div className="ml-4 pl-3 border-l border-white/10 mt-1 space-y-1">
                  <Link
                    href="/admin/salaries"
                    className={`block px-3 py-1.5 rounded-lg text-xs transition ${
                      pathname.startsWith("/admin/salaries")
                        ? "bg-[#5245CC] text-white"
                        : "text-[#9496A1] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    Teacher Salaries
                  </Link>
                  <Link
                    href="/admin/fees"
                    className={`block px-3 py-1.5 rounded-lg text-xs transition ${
                      pathname.startsWith("/admin/fees")
                        ? "bg-[#5245CC] text-white"
                        : "text-[#9496A1] hover:text-white hover:bg-white/5"
                    }`}
                  >
                    Student Fees
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/admin/db-viewer"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/admin/db-viewer")
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Database View</span>
            </Link>

            <Link
              href="/admin/profile"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/admin/profile")
                  ? "bg-[#5245CC] text-white shadow-md shadow-[#5245CC]/25"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Support & Profile</span>
            </Link>
          </>
        )}

        {/* Teacher Navigation */}
        {role === "teacher" && (
          <>
            <Link
              href="/teacher/dashboard"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname === "/teacher/dashboard"
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/teacher/attendance"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/teacher/attendance")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Attendance</span>
            </Link>
            <Link
              href="/teacher/exams"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/teacher/exams")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Exams</span>
            </Link>
            <Link
              href="/teacher/results"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/teacher/results")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Results</span>
            </Link>
            <Link
              href="/teacher/profile"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/teacher/profile")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Profile</span>
            </Link>
          </>
        )}

        {/* Student Navigation */}
        {role === "student" && (
          <>
            <Link
              href="/student/dashboard"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname === "/student/dashboard"
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/student/attendance"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/student/attendance")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Attendance</span>
            </Link>
            <Link
              href="/student/results"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/student/results")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>My Results</span>
            </Link>
            <Link
              href="/student/fees"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/student/fees")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Fees</span>
            </Link>
            <Link
              href="/student/profile"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                pathname.startsWith("/student/profile")
                  ? "bg-[#5245CC] text-white shadow-md"
                  : "text-[#9496A1] hover:text-white hover:bg-white/5"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Profile</span>
            </Link>
          </>
        )}
      </nav>

      {/* Streetwear Branding Badge (Matching the 2395 + smiley in bottom left of reference screenshot) */}
      <div className="p-5 border-t border-white/5 flex-shrink-0">
        <div className="relative group p-3.5 rounded-2xl bg-[#16171F] border border-white/5 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#E9FFA6] text-[#0D0E12] flex items-center justify-center font-bold text-xs shadow-sm">
                <Smile className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-xs font-mono font-bold tracking-wider text-white">ERP CORE</span>
            </div>
            <div className="bg-[#E9FFA6] text-[#0D0E12] text-[10px] font-black px-2 py-0.5 rounded-md transform -rotate-3 shadow-xs">
              2395
            </div>
          </div>
          <div className="mt-2 text-[10px] text-[#9496A1] leading-relaxed">
            Enterprise Workspace v2.4 • Connected
          </div>
        </div>
      </div>
    </aside>
  );
}
