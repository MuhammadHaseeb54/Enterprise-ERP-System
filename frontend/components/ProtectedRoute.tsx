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
    // Only act after the initial auth check is done
    if (isAuthChecking) return;

    if (!token) {
      router.replace("/auth/login");
      return;
    }

    if (requiredRole && user && user.role !== requiredRole) {
      router.replace("/unauthorized");
    }
  }, [isAuthChecking, token, user, requiredRole, router]);

  // Show spinner while checking auth
  if (isAuthChecking || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="animate-pulse text-sm tracking-wide">Loading...</div>
      </div>
    );
  }

  return <>{children}</>;
}
