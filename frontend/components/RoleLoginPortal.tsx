"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/lib/auth";
import {
  ShieldCheck,
  Users,
  GraduationCap,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  UserPlus,
  CheckCircle2,
  Building2,
} from "lucide-react";

type PortalRole = "admin" | "teacher" | "student";

const PORTAL_META: Record<
  PortalRole,
  {
    title: string;
    badge: string;
    subtitle: string;
    placeholderEmail: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentIcon: string;
    buttonCls: string;
    ribbonCls: string;
    tabActiveCls: string;
    badgeCls: string;
    canRegister: boolean;
  }
> = {
  admin: {
    title: "Admin Portal Sign In",
    badge: "Administrator",
    subtitle: "Manage students, faculty, attendance, exams, fees, and reports",
    placeholderEmail: "admin@gmail.com",
    icon: Building2,
    accentBg: "bg-gradient-to-br from-[#0F2440] via-[#1B3A6B] to-emerald-600",
    accentIcon: "text-emerald-200",
    buttonCls: "bg-gradient-to-r from-[#0F2440] via-[#17355E] to-emerald-600 hover:brightness-110 shadow-indigo-950/25",
    ribbonCls: "from-[#0F2440] via-sky-500 to-emerald-400",
    tabActiveCls: "bg-gradient-to-r from-[#0F2440] to-[#1D4ED8] text-white shadow-sm shadow-indigo-950/20",
    badgeCls: "text-emerald-600",
    canRegister: false,
  },
  teacher: {
    title: "Teacher Portal Sign In",
    badge: "Faculty Portal",
    subtitle: "Sign in with your registered teacher email and password",
    placeholderEmail: "teacher@gmail.com",
    icon: Users,
    accentBg: "bg-gradient-to-br from-teal-500 via-emerald-500 to-amber-400",
    accentIcon: "text-white",
    buttonCls: "bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 shadow-teal-600/25",
    ribbonCls: "from-teal-400 via-emerald-500 to-amber-400",
    tabActiveCls: "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-sm shadow-teal-600/20",
    badgeCls: "text-teal-600",
    canRegister: true,
  },
  student: {
    title: "Student Portal Sign In",
    badge: "Student Portal",
    subtitle: "Sign in with your registered student email and password",
    placeholderEmail: "student@gmail.com",
    icon: GraduationCap,
    accentBg: "bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500",
    accentIcon: "text-white",
    buttonCls: "bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 hover:brightness-110 shadow-indigo-600/25",
    ribbonCls: "from-indigo-500 via-violet-500 to-pink-400",
    tabActiveCls: "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/20",
    badgeCls: "text-indigo-600",
    canRegister: true,
  },
};

const PORTAL_LINKS: { role: PortalRole; label: string; href: string }[] = [
  { role: "admin", label: "Admin", href: "/auth/admin/login" },
  { role: "teacher", label: "Teacher", href: "/auth/teacher/login" },
  { role: "student", label: "Student", href: "/auth/student/login" },
];

export default function RoleLoginPortal({ portalRole }: { portalRole: PortalRole }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, error, clearError } = useAuthStore();

  const registeredFlag = searchParams.get("registered") === "1";
  const prefillEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const meta = PORTAL_META[portalRole];
  const PortalIcon = meta.icon;

  useEffect(() => {
    clearError();
  }, [portalRole, clearError]);

  useEffect(() => {
    if (prefillEmail) setEmail(prefillEmail);
  }, [prefillEmail]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const ok = await login(email.trim(), password, portalRole);
    if (!ok) return;
    const role = useAuthStore.getState().user?.role;
    if (role === "admin") router.push("/admin/dashboard");
    else if (role === "teacher") router.push("/teacher/dashboard");
    else if (role === "student") router.push("/student/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-10 erp-canvas-auth relative overflow-hidden">
      {/* Floating aesthetic pastel aurora orbs */}
      <div className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none animate-erp-float" />
      <div
        className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none animate-erp-float"
        style={{ animationDelay: "2.2s" }}
      />
      <div
        className="absolute top-1/3 -left-20 w-72 h-72 rounded-full bg-pink-300/20 blur-3xl pointer-events-none animate-erp-float"
        style={{ animationDelay: "4s" }}
      />

      <div className="relative w-full max-w-md space-y-4 z-10 animate-erp-scale-in">
        {/* Separate Portal Switcher Tabs */}
        <div className="bg-white/80 backdrop-blur-xl border border-white/90 rounded-2xl p-1.5 shadow-lg shadow-indigo-950/5 grid grid-cols-3 gap-1">
          {PORTAL_LINKS.map((item) => {
            const active = item.role === portalRole;
            return (
              <Link
                key={item.role}
                href={item.href}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold text-center transition-all ${
                  active
                    ? PORTAL_META[item.role].tabActiveCls
                    : "text-slate-600 hover:bg-white/90 hover:text-[#0F2440]"
                }`}
              >
                {item.label} Login
              </Link>
            );
          })}
        </div>

        {/* Main Login Card */}
        <div className="relative overflow-hidden bg-white/88 backdrop-blur-xl border border-white/90 rounded-2xl shadow-2xl shadow-indigo-950/10 p-8 space-y-6">
          <div className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${meta.ribbonCls}`} />
          {/* Header Badge */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div
              className={`w-14 h-14 rounded-2xl ${meta.accentBg} flex items-center justify-center shadow-lg relative transition-transform duration-300 hover:scale-105`}
            >
              <PortalIcon className={`w-7 h-7 ${meta.accentIcon}`} />
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white" />
              </span>
            </div>
            <div>
              <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${meta.badgeCls}`}>
                Enterprise ERP • {meta.badge}
              </p>
              <h1 className="text-2xl font-extrabold text-[#0F2440] tracking-tight mt-0.5">
                {meta.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">{meta.subtitle}</p>
            </div>
          </div>

          {registeredFlag && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-erp-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Registration complete! Enter your password below to sign in.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={meta.placeholderEmail}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your registered password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 animate-erp-fade-in">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className={`group w-full py-3 rounded-xl ${meta.buttonCls} text-white font-semibold text-sm transition-all shadow-sm hover:shadow-md active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer`}
            >
              <span>
                {isLoading
                  ? "Signing in..."
                  : `Sign In to ${
                      portalRole === "admin"
                        ? "Admin"
                        : portalRole === "teacher"
                        ? "Teacher"
                        : "Student"
                    } Dashboard`}
              </span>
              <ArrowRight className="w-4 h-4 text-emerald-300 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </form>

          {/* Footer: Registration link for Teacher & Student, security badge */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {meta.canRegister && (
              <Link
                href={`/auth/register?role=${portalRole}`}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-bold text-[#0F2440] hover:text-emerald-800 flex items-center justify-center gap-2 transition"
              >
                <UserPlus className="w-4 h-4 text-emerald-600" />
                <span>
                  Not registered yet? Register as{" "}
                  {portalRole === "teacher" ? "Teacher" : "Student"}
                </span>
              </Link>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Role-Verified Access • Credentials Locked After Registration</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
