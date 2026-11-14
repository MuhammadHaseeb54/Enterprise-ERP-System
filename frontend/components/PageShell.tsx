"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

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
  breadcrumbs = [{ label: "Workspace" }, { label: title }],
  actions,
  children,
}: PageShellProps) {
  return (
    <div className="flex flex-col gap-6 w-full max-w-[1600px] mx-auto pb-12">
      {/* Top Breadcrumb Bar */}
      <div className="flex items-center gap-1.5 text-xs text-neutral-400 font-medium">
        {breadcrumbs.map((crumb, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-neutral-600" />}
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-white transition">
                {crumb.label}
              </Link>
            ) : (
              <span className={idx === breadcrumbs.length - 1 ? "text-neutral-200" : ""}>
                {crumb.label}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Header Container with Ambient Glow Background */}
      <div className="relative rounded-[28px] bg-[#121318] border border-white/5 p-6 lg:p-8 overflow-hidden ambient-glow-header">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">{title}</h1>
            {subtitle ? <p className="text-sm text-neutral-400 mt-1 max-w-2xl">{subtitle}</p> : null}
          </div>
          {actions && <div className="flex items-center gap-3 relative z-10">{actions}</div>}
        </div>
      </div>

      {children}
    </div>
  );
}
