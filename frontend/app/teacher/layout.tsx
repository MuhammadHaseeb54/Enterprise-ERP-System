import ProtectedRoute from "@/components/ProtectedRoute";
import Sidebar from "@/components/Sidebar";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="teacher">
      <div className="min-h-screen erp-canvas-teacher text-slate-900">
        <Sidebar />
        <main className="lg:pl-64 min-h-screen">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
