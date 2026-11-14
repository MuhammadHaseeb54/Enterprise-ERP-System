"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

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

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-500/20 text-blue-400",
  completed: "bg-green-500/20 text-green-400",
  cancelled: "bg-red-500/20 text-red-400",
};

export default function TeacherExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get("/exams")
      .then(({ data }) => setExams(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageShell title="Exams" subtitle="View and manage assigned exams.">
        <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Exams" subtitle="View and manage assigned exams.">
      <div className="grid grid-cols-3 gap-4">
        {["scheduled", "completed", "cancelled"].map((s) => (
          <div key={s} className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-white">{exams.filter((e) => e.status === s).length}</div>
            <div className="text-xs text-slate-400 mt-1 capitalize">{s}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400 bg-slate-800/60">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Date</th>
              <th className="p-3">Type</th>
              <th className="p-3">Marks</th>
              <th className="p-3">Batch</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {exams.map((exam) => (
              <tr key={exam.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                <td className="p-3 text-slate-100 font-medium">{exam.title}</td>
                <td className="p-3 text-slate-400">{exam.subject ?? "—"}</td>
                <td className="p-3 text-slate-300">{exam.scheduledDate}</td>
                <td className="p-3 text-slate-400">{exam.type ?? "—"}</td>
                <td className="p-3 text-emerald-400 font-bold">{exam.totalMarks ?? "—"}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs">{exam.assignedBatch ?? "All"}</span></td>
                <td className="p-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold capitalize ${STATUS_COLORS[exam.status]}`}>{exam.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}
