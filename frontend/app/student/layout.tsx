import ProtectedRoute from "@/components/ProtectedRoute";
import Sidebar from "@/components/Sidebar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole="student">
      <div className="min-h-screen bg-[#0D0E12] text-[#F4F5F8]">
        <Sidebar />
        <main className="lg:pl-68 min-h-screen p-4 sm:p-6 lg:p-8 bg-[#0D0E12]">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
