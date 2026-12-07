"use client";

import { Suspense } from "react";
import RoleLoginPortal from "@/components/RoleLoginPortal";

export default function TeacherLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA]">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <RoleLoginPortal portalRole="teacher" />
    </Suspense>
  );
}
