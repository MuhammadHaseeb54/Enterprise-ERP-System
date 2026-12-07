"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth";

type ProtectedRouteProps = {
  children: React.ReactNode;
  requiredRole?: "admin" | "teacher" | "student";
};

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, token, isAuthChecking, loadUser } = useAuthStore();
  const loaded = useRef(false);

  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true;
      loadUser();
    }
  }, [loadUser]);

  useEffect(() => {
    if (isAuthChecking) return;

    if (!token) {
      if (requiredRole === "teacher") router.replace("/auth/teacher/login");
      else if (requiredRole === "student") router.replace("/auth/student/login");
      else if (requiredRole === "admin") router.replace("/auth/admin/login");
      else router.replace("/auth/login");
      return;
    }

    if (requiredRole && user && user.role !== requiredRole) {
      router.replace("/unauthorized");
    }
  }, [isAuthChecking, token, user, requiredRole, router]);

  if (isAuthChecking || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] text-slate-700">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
          <span className="text-xs font-semibold tracking-wide text-slate-500">
            Loading workspace...
          </span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
