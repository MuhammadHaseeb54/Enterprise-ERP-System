import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-[#F3F6FA]">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">Access Denied</p>
        <h1 className="text-2xl font-extrabold text-[#0F2440]">
          You do not have permission to view this page.
        </h1>
        <p className="text-sm text-slate-500">
          If you believe this is a mistake, contact your administrator or return to your login page.
        </p>
        <div className="pt-2">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2440] text-white text-sm font-semibold hover:bg-[#19355C] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
