"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Clock, CheckCircle2, XCircle } from "lucide-react";

type Exam = {
  id: string;
  title: string;
  scheduledDate: string;
  status: "scheduled" | "completed" | "cancelled";
  subject: string | null;
  type: string | null;
  totalMarks: number | null;
  assignedBatch: string | null;
};

const STATUS_BADGE: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function TeacherExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/exams")
      .then(({ data }) => setExams(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const scheduledCount = exams.filter((e) => e.status === "scheduled").length;
  const completedCount = exams.filter((e) => e.status === "completed").length;
  const cancelledCount = exams.filter((e) => e.status === "cancelled").length;

  if (loading) {
    return (
      <PageShell title="Exams" subtitle="View and manage assigned exams.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Exams"
      subtitle="View assigned exams, dates, marks, and batch allocations."
      breadcrumbs={[{ label: "Teacher", href: "/teacher/dashboard" }, { label: "Exams" }]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Scheduled</div>
            <div className="text-2xl font-extrabold text-blue-700">{scheduledCount}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Completed</div>
            <div className="text-2xl font-extrabold text-emerald-700">{completedCount}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Cancelled</div>
            <div className="text-2xl font-extrabold text-rose-700">{cancelledCount}</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">Assigned Exams ({exams.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Title</th>
                <th className="py-3.5 px-4">Subject</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Marks</th>
                <th className="py-3.5 px-4">Batch</th>
                <th className="py-3.5 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exams.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No exams assigned yet.
                  </td>
                </tr>
              ) : (
                exams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{exam.title}</td>
                    <td className="py-3.5 px-4 text-slate-600">{exam.subject ?? "—"}</td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs font-medium">
                      {exam.scheduledDate}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs">{exam.type ?? "—"}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">
                      {exam.totalMarks ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        {exam.assignedBatch ?? "All"}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${STATUS_BADGE[exam.status]}`}
                      >
                        {exam.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageShell>
  );
}
