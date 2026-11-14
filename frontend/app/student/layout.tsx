import ProtectedRoute from "@/components/ProtectedRoute";
import Sidebar from "@/components/Sidebar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="student">
      <div className="min-h-screen">
        <Sidebar />
        <main className="lg:pl-64 min-h-screen p-6 lg:p-10 bg-slate-950/80">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
