import { ReactNode } from "react";

type PageShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export default function PageShell({ title, subtitle, children }: PageShellProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-slate-900 to-slate-950 p-6 border border-emerald-500/20">
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        {subtitle ? <p className="text-sm text-slate-300 mt-2">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  );
}
