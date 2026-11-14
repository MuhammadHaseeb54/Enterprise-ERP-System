"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

type Result = {
  id: string;
  examId: string;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  grade: string | null;
  status: "pending" | "published";
  publishedAt: string | null;
  exam?: {
    title: string;
    scheduledDate: string;
    subject: string | null;
    type: string | null;
    totalMarks: number | null;
  };
};

function getGradeColor(grade: string | null): string {
  if (!grade) return "text-slate-400";
  if (grade === "A+" || grade === "A") return "text-emerald-400";
  if (grade === "B") return "text-blue-400";
  if (grade === "C") return "text-yellow-400";
  if (grade === "D") return "text-orange-400";
  return "text-red-400";
}

export default function StudentResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get("/results")
      .then(({ data }) => setResults(data.filter((r: Result) => r.status === "published")))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const avgScore = results.length
    ? Math.round(results.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / results.length)
    : null;
  const passCount = results.filter((r) => (r.percentage ?? 0) >= 40).length;

  if (loading) {
    return (
      <PageShell title="My Results" subtitle="View your grades and exam performance.">
        <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell title="My Results" subtitle="View your grades and exam performance.">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{results.length}</div>
          <div className="text-xs text-slate-400 mt-1">Total Exams</div>
        </div>
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{passCount}</div>
          <div className="text-xs text-green-300 mt-1">Passed</div>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-emerald-400">{avgScore !== null ? `${avgScore}%` : "—"}</div>
          <div className="text-xs text-emerald-300 mt-1">Average Score</div>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="text-center py-16 text-slate-500 border border-slate-800 rounded-xl">
          No results published yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-400 bg-slate-800/60">
              <tr>
                <th className="p-3">Exam</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-center">Score</th>
                <th className="p-3 text-center">%</th>
                <th className="p-3 text-center">Grade</th>
                <th className="p-3 text-center">Result</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const pass = (r.percentage ?? 0) >= 40;
                return (
                  <tr key={r.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                    <td className="p-3 text-slate-100 font-medium">{r.exam?.title ?? "—"}</td>
                    <td className="p-3 text-slate-400">{r.exam?.subject ?? "—"}</td>
                    <td className="p-3 text-slate-400">{r.exam?.scheduledDate ?? "—"}</td>
                    <td className="p-3 text-center text-emerald-400 font-bold">{r.score ?? "—"}/{r.totalMarks ?? r.exam?.totalMarks ?? "—"}</td>
                    <td className="p-3 text-center text-violet-400 font-bold">{r.percentage != null ? `${r.percentage}%` : "—"}</td>
                    <td className={`p-3 text-center font-bold text-lg ${getGradeColor(r.grade)}`}>{r.grade ?? "—"}</td>
                    <td className="p-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${pass ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                        {r.percentage != null ? (pass ? "✓ Pass" : "✗ Fail") : "—"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
