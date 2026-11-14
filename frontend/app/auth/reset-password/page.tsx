"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { resetPassword } from "@/lib/api";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const response = await resetPassword(token, password);
      setMessage(response.message || "Password updated. You can login now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-slate-950/80 border border-emerald-500/30 rounded-2xl shadow-xl p-8 space-y-6">
        <h1 className="text-2xl font-semibold text-white">Create new password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-slate-900/80 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="New password"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update password"}
          </button>
        </form>
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center px-6">
          <div className="w-full max-w-md bg-slate-950/80 border border-emerald-500/30 rounded-2xl shadow-xl p-8 text-center">
            <p className="text-sm text-slate-400">Loading...</p>
          </div>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
