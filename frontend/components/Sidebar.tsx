"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/lib/auth";

const navMap = {
  admin: [
    { href: "/admin/dashboard", label: "🏠 Dashboard" },
    { href: "/admin/students", label: "👨‍🎓 Students" },
    { href: "/admin/teachers", label: "👩‍🏫 Teachers" },
    { href: "/admin/attendance", label: "📅 Attendance" },
    { href: "/admin/exams", label: "📝 Exams" },
    { href: "/admin/results", label: "📊 Results" },
    {
      label: "💰 Finance",
      children: [
        { href: "/admin/fees", label: "Student Fees" },
        { href: "/admin/salaries", label: "Teacher Salaries" },
      ],
    },
    { href: "/admin/reports", label: "📈 Reports" },
    { href: "/admin/db-viewer", label: "🗄 DB View" },
    { href: "/admin/profile", label: "👤 Profile" },
  ],
  teacher: [
    { href: "/teacher/dashboard", label: "🏠 Dashboard" },
    { href: "/teacher/attendance", label: "📅 Attendance" },
    { href: "/teacher/exams", label: "📝 Exams" },
    { href: "/teacher/results", label: "📊 Results" },
    { href: "/teacher/profile", label: "👤 Profile" },
  ],
  student: [
    { href: "/student/dashboard", label: "🏠 Dashboard" },
    { href: "/student/attendance", label: "📅 Attendance" },
    { href: "/student/results", label: "📊 My Results" },
    { href: "/student/fees", label: "💳 Fees" },
    { href: "/student/profile", label: "👤 Profile" },
  ],
};

type NavItem = { href?: string; label: string; children?: { href: string; label: string }[] };

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const links: NavItem[] = user ? (navMap[user.role] as NavItem[]) : [];

  // Track which dropdowns are open
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () => new Set(links.filter(l => l.children?.some(c => pathname.startsWith(c.href))).map(l => l.label))
  );

  function toggleGroup(label: string) {
    setOpenGroups(prev => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  return (
    <aside className="w-full lg:w-64 bg-slate-950 text-slate-100 border-r border-slate-800 lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex lg:flex-col lg:overflow-y-auto z-40">
      <div className="p-6 border-b border-slate-800 flex-shrink-0">
        <div className="text-lg font-semibold tracking-widest text-emerald-300">ERP CORE</div>
        <div className="mt-3 text-xs uppercase text-slate-400">{user?.role}</div>
        <div className="text-sm mt-1 text-slate-200">{user?.name}</div>
      </div>
      <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
        {links.map((link) => {
          if (link.children) {
            const isOpen = openGroups.has(link.label);
            const isGroupActive = link.children.some(c => pathname.startsWith(c.href));
            return (
              <div key={link.label}>
                <button
                  onClick={() => toggleGroup(link.label)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition ${isGroupActive ? "text-emerald-200 bg-emerald-500/10" : "text-slate-300 hover:bg-slate-900 hover:text-white"}`}
                >
                  <span>{link.label}</span>
                  <span className="text-xs text-slate-500">{isOpen ? "▲" : "▼"}</span>
                </button>
                {isOpen && (
                  <div className="ml-4 mt-1 space-y-1">
                    {link.children.map(c => {
                      const isActive = pathname.startsWith(c.href);
                      return (
                        <Link key={c.href} href={c.href}
                          className={`block px-3 py-1.5 rounded-md text-xs transition ${isActive ? "bg-emerald-500/20 text-emerald-200" : "text-slate-400 hover:bg-slate-900 hover:text-white"}`}>
                          {c.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }
          const isActive = pathname.startsWith(link.href!);
          return (
            <Link key={link.href} href={link.href!}
              className={`block px-3 py-2 rounded-md text-sm transition ${isActive ? "bg-emerald-500/20 text-emerald-200" : "text-slate-300 hover:bg-slate-900 hover:text-white"}`}>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-800 flex-shrink-0">
        <button
          onClick={() => { logout(); router.push("/auth/login"); }}
          className="w-full text-left text-sm px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
