"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { verifyEmail } from "@/lib/api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    async function run() {
      try {
        const response = await verifyEmail(token);
        setMessage(response.message || "Email verified. Redirecting...");
        setTimeout(() => router.push("/auth/login"), 1500);
      } catch {
        setMessage("Verification failed. Please request a new link.");
      }
    }

    if (token) {
      run();
    }
  }, [token, router]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-slate-950/80 border border-emerald-500/30 rounded-2xl shadow-xl p-8 text-center">
        <p className="text-sm text-emerald-300">{message}</p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center px-6">
          <div className="w-full max-w-md bg-slate-950/80 border border-emerald-500/30 rounded-2xl shadow-xl p-8 text-center">
            <p className="text-sm text-emerald-300">Loading...</p>
          </div>
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
