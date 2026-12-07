"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Award, CheckCircle2, TrendingUp } from "lucide-react";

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

function getGradeBadge(grade: string | null): string {
  if (!grade) return "bg-slate-100 text-slate-400";
  if (grade === "A+" || grade === "A") return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  if (grade === "B") return "bg-blue-50 text-blue-700 border border-blue-200";
  if (grade === "C") return "bg-amber-50 text-amber-700 border border-amber-200";
  if (grade === "D") return "bg-orange-50 text-orange-700 border border-orange-200";
  return "bg-rose-50 text-rose-700 border border-rose-200";
}

export default function StudentResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/results")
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
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="My Results"
      subtitle="View your published grades, percentages, and exam performance."
      breadcrumbs={[{ label: "Student", href: "/student/dashboard" }, { label: "My Results" }]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Exams</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{results.length}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Passed</div>
            <div className="text-2xl font-extrabold text-emerald-700">{passCount}</div>
          </div>
        </div>
        <div className="erp-navy-card rounded-2xl p-5 flex items-center gap-4 shadow-md">
          <div className="w-11 h-11 rounded-xl bg-white/15 text-emerald-300 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-300">Average Score</div>
            <div className="text-2xl font-extrabold text-white">
              {avgScore !== null ? `${avgScore}%` : "—"}
            </div>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">Published Exam Results</h3>
        </div>
        {results.length === 0 ? (
          <div className="text-center py-14 text-slate-400 text-sm">
            No results published yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">Exam</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-center">Score</th>
                  <th className="py-3.5 px-4 text-center">%</th>
                  <th className="py-3.5 px-4 text-center">Grade</th>
                  <th className="py-3.5 px-5 text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => {
                  const pass = (r.percentage ?? 0) >= 40;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        {r.exam?.title ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{r.exam?.subject ?? "—"}</td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {r.exam?.scheduledDate ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-[#0F2440]">
                        {r.score ?? "—"}/{r.totalMarks ?? r.exam?.totalMarks ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                        {r.percentage != null ? `${r.percentage}%` : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getGradeBadge(
                            r.grade
                          )}`}
                        >
                          {r.grade ?? "—"}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                            pass
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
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
      </div>
    </PageShell>
  );
}
