"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth";
import { Smile, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await login(email, password);
    const role = useAuthStore.getState().user?.role;
    if (role === "admin") router.push("/admin/teachers");
    else if (role === "teacher") router.push("/teacher/dashboard");
    else if (role === "student") router.push("/student/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 relative bg-[#0D0E12] overflow-hidden">
      {/* Ambient glowing liquid lights in background */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-rose-600/20 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-teal-500/20 blur-[100px] pointer-events-none" />

      <div className="relative w-full max-w-md bg-[#13141B]/95 border border-white/10 rounded-[32px] shadow-2xl p-8 sm:p-10 space-y-7 z-10 backdrop-blur-xl">
        {/* Top Branding matching bottom-left element of reference */}
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#E9FFA6] text-[#0D0E12] flex items-center justify-center shadow-md">
              <Smile className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-white text-base block leading-none">
                ERP CORE
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">ENTERPRISE SYSTEM</span>
            </div>
          </div>
          <span className="bg-[#E9FFA6] text-[#0D0E12] font-black text-xs px-2.5 py-1 rounded-full shadow-xs">
            2395
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Sign in to Workspace
          </h1>
          <p className="text-xs text-neutral-400">
            Access staff management, student recruitment, and scheduling.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Academy Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ivanov@pmp_tech.ru"
              className="w-full px-4 py-3 rounded-2xl bg-[#1C1E26] border border-white/10 text-white placeholder-neutral-500 text-sm focus:outline-none focus:border-[#E9FFA6] transition"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-2xl bg-[#1C1E26] border border-white/10 text-white placeholder-neutral-500 text-sm focus:outline-none focus:border-[#E9FFA6] transition"
              required
            />
          </div>

          {error ? (
            <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-full bg-[#E9FFA6] text-[#0D0E12] font-black text-sm hover:bg-[#ddf58e] active:scale-[0.99] transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            <span>{isLoading ? "Authenticating..." : "Enter Workspace"}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-neutral-400 pt-2 border-t border-white/5">
          <button
            onClick={() => router.push("/auth/forgot-password")}
            className="hover:text-white transition"
          >
            Forgot password?
          </button>
          <div className="flex items-center gap-1.5 text-neutral-500">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E9FFA6]" />
            <span>Secure 256-bit</span>
          </div>
        </div>
      </div>
    </div>
  );
}
