"use client";

import DbViewer from "@/components/DbViewer";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function StandaloneDbViewerPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <div className="min-h-screen bg-[#F3F6FA]">
        <DbViewer showAdminLink title="Database Viewer" subtitle="Read-only admin data snapshot." />
      </div>
    </ProtectedRoute>
  );
}
