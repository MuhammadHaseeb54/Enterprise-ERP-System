import ProtectedRoute from "@/components/ProtectedRoute";
import Sidebar from "@/components/Sidebar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="student">
      <div className="min-h-screen erp-canvas-student text-slate-900">
        <Sidebar />
        <main className="lg:pl-64 min-h-screen">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
