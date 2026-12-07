"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Calendar, ShieldCheck } from "lucide-react";
import { useAuthStore } from "@/lib/auth";

type PageShellProps = {
  title: string;
  subtitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
  children: ReactNode;
};

export default function PageShell({
  title,
  subtitle,
  breadcrumbs,
  actions,
  children,
}: PageShellProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const role = user?.role || "admin";
  const crumbs = breadcrumbs || [
    { label: role.charAt(0).toUpperCase() + role.slice(1), href: `/${role}/dashboard` },
    { label: title },
  ];

  const accent = {
    admin: {
      hairline: "from-emerald-400/60 via-sky-400/50 to-indigo-400/50",
      titleBar: "from-emerald-500 via-teal-500 to-sky-500",
      avatar: "from-[#0F2440] to-emerald-600",
      pillBg: "bg-emerald-50/80 border-emerald-200/70 text-emerald-800",
      icon: "text-emerald-600",
      ping: "bg-emerald-400",
      dot: "bg-emerald-500",
    },
    teacher: {
      hairline: "from-teal-400/60 via-emerald-400/50 to-amber-400/50",
      titleBar: "from-teal-500 via-emerald-500 to-amber-400",
      avatar: "from-teal-600 to-emerald-500",
      pillBg: "bg-teal-50/80 border-teal-200/70 text-teal-800",
      icon: "text-teal-600",
      ping: "bg-teal-400",
      dot: "bg-teal-500",
    },
    student: {
      hairline: "from-indigo-400/60 via-violet-400/50 to-pink-400/50",
      titleBar: "from-indigo-500 via-violet-500 to-pink-400",
      avatar: "from-indigo-600 to-violet-500",
      pillBg: "bg-indigo-50/80 border-indigo-200/70 text-indigo-800",
      icon: "text-indigo-600",
      ping: "bg-indigo-400",
      dot: "bg-indigo-500",
    },
  }[role];

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Frosted Aesthetic Top Header Bar */}
      <header className="sticky top-0 z-20 bg-white/75 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 relative">
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r ${accent.hairline}`}
        />
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 min-w-0">
            {crumbs.map((crumb, idx) => (
              <div key={idx} className="flex items-center gap-1.5 min-w-0">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-[#0F2440] transition truncate">
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={`truncate ${
                      idx === crumbs.length - 1 ? "text-[#0F2440] font-semibold" : ""
                    }`}
                  >
                    {crumb.label}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
            <div
              className={`hidden sm:flex items-center gap-2 text-xs font-medium border px-3 py-1.5 rounded-xl shadow-2xs ${accent.pillBg}`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${accent.ping}`}
                />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${accent.dot}`} />
              </span>
              <Calendar className={`w-3.5 h-3.5 ${accent.icon}`} />
              <span>{todayLabel}</span>
            </div>
            <Link
              href={`/${role}/profile`}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/90 hover:bg-white border border-slate-200/80 hover:border-slate-300 transition shadow-2xs hover:shadow-xs"
            >
              <div
                className={`w-6 h-6 rounded-full bg-gradient-to-br ${accent.avatar} text-white text-[10px] font-bold flex items-center justify-center shadow-xs`}
              >
                {(user?.name || "U").slice(0, 2).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-slate-700 hidden sm:inline">
                {user?.name || "Account"}
              </span>
              <ShieldCheck className={`w-3.5 h-3.5 ${accent.icon}`} />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Container with Smooth Route Entrance Animation */}
      <div
        key={pathname}
        className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 animate-erp-fade-up"
      >
        {/* Page Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`mt-1 w-1.5 h-7 rounded-full bg-gradient-to-b ${accent.titleBar} flex-shrink-0 shadow-xs`}
            />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0F2440]">{title}</h1>
              {subtitle ? <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p> : null}
            </div>
          </div>
          {actions ? <div className="flex items-center gap-2.5 flex-wrap">{actions}</div> : null}
        </div>

        {children}
      </div>
    </div>
  );
}
