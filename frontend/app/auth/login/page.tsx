"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import RoleLoginPortal from "@/components/RoleLoginPortal";

function LoginContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const portalRole =
    roleParam === "teacher" || roleParam === "student" ? roleParam : "admin";
  return <RoleLoginPortal portalRole={portalRole} />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA]">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
