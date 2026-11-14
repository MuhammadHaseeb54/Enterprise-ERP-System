"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

type Result = {
  id: string;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  grade: string | null;
  status: "pending" | "published";
  exam?: { title: string; subject: string | null; scheduledDate: string };
  student?: { fullName: string | null; rollNumber: string; user?: { name: string } };
};

function getGradeColor(grade: string | null): string {
  if (!grade) return "text-slate-400";
  if (grade === "A+" || grade === "A") return "text-emerald-400";
  if (grade === "B") return "text-blue-400";
  if (grade === "C") return "text-yellow-400";
  if (grade === "D") return "text-orange-400";
  return "text-red-400";
}

export default function TeacherResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get("/results")
      .then(({ data }) => setResults(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageShell title="Results" subtitle="View student grades and performance.">
        <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Results" subtitle="View student grades and performance.">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{results.length}</div>
          <div className="text-xs text-slate-400 mt-1">Total Results</div>
        </div>
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{results.filter((r) => (r.percentage ?? 0) >= 40).length}</div>
          <div className="text-xs text-green-300 mt-1">Pass</div>
        </div>
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{results.filter((r) => r.percentage != null && (r.percentage ?? 0) < 40).length}</div>
          <div className="text-xs text-red-300 mt-1">Fail</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        {results.length === 0 ? (
          <div className="text-center py-12 text-slate-500">No results yet.</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-400 bg-slate-800/60">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Exam</th>
                <th className="p-3">Subject</th>
                <th className="p-3 text-center">Score</th>
                <th className="p-3 text-center">%</th>
                <th className="p-3 text-center">Grade</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                  <td className="p-3 text-slate-100 font-medium">{r.student?.fullName ?? r.student?.user?.name ?? "—"}</td>
                  <td className="p-3 text-slate-300">{r.exam?.title ?? "—"}</td>
                  <td className="p-3 text-slate-400">{r.exam?.subject ?? "—"}</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">{r.score ?? "—"}/{r.totalMarks ?? "—"}</td>
                  <td className="p-3 text-center text-violet-400 font-bold">{r.percentage != null ? `${r.percentage}%` : "—"}</td>
                  <td className={`p-3 text-center font-bold text-lg ${getGradeColor(r.grade)}`}>{r.grade ?? "—"}</td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${r.status === "published" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-700 text-slate-400"}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </PageShell>
  );
}
