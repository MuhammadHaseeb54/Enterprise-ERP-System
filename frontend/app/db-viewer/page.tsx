"use client";

import DbViewer from "@/components/DbViewer";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function StandaloneDbViewerPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <div className="min-h-screen bg-slate-950/80 p-6 lg:p-10">
        <DbViewer showAdminLink title="Database Viewer" subtitle="Read-only admin data snapshot." />
      </div>
    </ProtectedRoute>
  );
}
