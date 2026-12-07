"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Award, CheckCircle2, AlertCircle, Search } from "lucide-react";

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

function getGradeBadge(grade: string | null): string {
  if (!grade) return "bg-slate-100 text-slate-400";
  if (grade === "A+" || grade === "A") return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  if (grade === "B") return "bg-blue-50 text-blue-700 border border-blue-200";
  if (grade === "C") return "bg-amber-50 text-amber-700 border border-amber-200";
  if (grade === "D") return "bg-orange-50 text-orange-700 border border-orange-200";
  return "bg-rose-50 text-rose-700 border border-rose-200";
}

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function TeacherResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    apiClient
      .get("/results")
      .then(({ data }) => setResults(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const passCount = results.filter((r) => (r.percentage ?? 0) >= 40).length;
  const failCount = results.filter((r) => r.percentage != null && (r.percentage ?? 0) < 40).length;

  const filtered = results.filter((r) => {
    const sName = (r.student?.fullName ?? r.student?.user?.name ?? "").toLowerCase();
    const eName = (r.exam?.title ?? "").toLowerCase();
    const q = search.toLowerCase();
    return !q || sName.includes(q) || eName.includes(q);
  });

  if (loading) {
    return (
      <PageShell title="Results" subtitle="View student grades and performance.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Results"
      subtitle="View student grades, percentages, and exam performance."
      breadcrumbs={[{ label: "Teacher", href: "/teacher/dashboard" }, { label: "Results" }]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Results</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{results.length}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Pass</div>
            <div className="text-2xl font-extrabold text-emerald-700">{passCount}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Fail</div>
            <div className="text-2xl font-extrabold text-rose-700">{failCount}</div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="erp-card p-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by student or exam..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>
        <span className="text-xs font-semibold text-slate-500 px-2">
          {filtered.length} results
        </span>
      </div>

      {/* Table */}
      <div className="erp-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">No results yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Exam</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4 text-center">Score</th>
                  <th className="py-3.5 px-4 text-center">%</th>
                  <th className="py-3.5 px-4 text-center">Grade</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {r.student?.fullName ?? r.student?.user?.name ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{r.exam?.title ?? "—"}</td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs">
                      {r.exam?.subject ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#0F2440]">
                      {r.score ?? "—"}/{r.totalMarks ?? "—"}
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
                    <td className="py-3.5 px-5 text-right">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${
                          r.status === "published"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageShell>
  );
}
