import ProtectedRoute from "@/components/ProtectedRoute";
import Sidebar from "@/components/Sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="admin">
      <div className="min-h-screen erp-canvas-admin text-slate-900">
        <Sidebar />
        <main className="lg:pl-64 min-h-screen">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
