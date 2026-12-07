"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { verifyEmail } from "@/lib/api";
import { MailCheck } from "lucide-react";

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
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 bg-[#F3F6FA]">
      <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl shadow-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <MailCheck className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#0F2440]">Email Verification</h1>
        <p className="text-sm text-emerald-700 font-medium">{message}</p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center px-6 bg-[#F3F6FA]">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center">
            <p className="text-sm text-slate-500">Loading...</p>
          </div>
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
