"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  Calendar,
  Wallet,
  Trophy,
  Download,
  GraduationCap,
  Users,
  FileText,
  Award,
} from "lucide-react";

type Summary = {
  students: number;
  teachers: number;
  fees: { total: number; paid: number; pending: number; overdue: number };
  revenue: { collected: number; outstanding: number };
  salaries?: {
    total: number;
    paid: number;
    pending: number;
    paidAmount: number;
    pendingAmount: number;
  };
  attendance: { total: number; present: number; absent: number; leave: number; percentage: number };
  exams: number;
  results: { total: number; pass: number; fail: number };
};
type PerformanceRow = {
  studentId: string;
  studentName: string;
  batch: string;
  rollNumber: string;
  attendancePct: number;
  hasPendingFees: boolean;
  avgScore: number | null;
};
type AttRec = { studentId: string; date: string; status: string };
type FeeRec = { studentId: string; amount: number; dueDate: string; status: string };

function DonutChart({ value, total, color }: { value: number; total: number; color: string }) {
  const pct = total > 0 ? value / total : 0;
  const r = 56;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ;
  return (
    <svg width="136" height="136" viewBox="0 0 136 136" className="mx-auto">
      <circle cx="68" cy="68" r={r} fill="none" stroke="#E2E8F0" strokeWidth="14" />
      <circle
        cx="68"
        cy="68"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 68 68)"
        style={{ transition: "stroke-dasharray 0.6s ease" }}
      />
      <text x="68" y="64" textAnchor="middle" fill="#0F2440" fontSize="18" fontWeight="800">
        {Math.round(pct * 100)}%
      </text>
      <text x="68" y="81" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="600">
        {value}/{total}
      </text>
    </svg>
  );
}

function getPreset(preset: string): { start: string; end: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const start = new Date(now);
  switch (preset) {
    case "today":
      return { start: fmt(now), end: fmt(now) };
    case "week":
      start.setDate(now.getDate() - 7);
      return { start: fmt(start), end: fmt(now) };
    case "month":
      start.setDate(1);
      return { start: fmt(start), end: fmt(now) };
    case "quarter":
      start.setMonth(now.getMonth() - 3, 1);
      return { start: fmt(start), end: fmt(now) };
    case "year":
      start.setMonth(0, 1);
      return { start: fmt(start), end: fmt(now) };
    default:
      return { start: "", end: "" };
  }
}

const inputCls =
  "px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function AdminReportsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [performance, setPerformance] = useState<PerformanceRow[]>([]);
  const [attendanceData, setAttendanceData] = useState<AttRec[]>([]);
  const [feeData, setFeeData] = useState<FeeRec[]>([]);
  const [loading, setLoading] = useState(true);
  const [attLoading, setAttLoading] = useState(false);
  const [feeLoading, setFeeLoading] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [feeMonth, setFeeMonth] = useState(String(new Date().getMonth() + 1));
  const [feeYear, setFeeYear] = useState(String(new Date().getFullYear()));
  const [activeTab, setActiveTab] = useState<"overview" | "attendance" | "fees" | "performance">(
    "overview"
  );

  const [overviewStart, setOverviewStart] = useState("");
  const [overviewEnd, setOverviewEnd] = useState("");
  const [overviewPreset, setOverviewPreset] = useState("all");

  const loadSummary = useCallback(async () => {
    try {
      const [summaryRes, perfRes, salariesRes] = await Promise.all([
        apiClient.get("/reports/summary"),
        apiClient.get("/reports/performance"),
        apiClient.get("/salaries").catch(() => ({ data: [] })),
      ]);
      const s: Summary = summaryRes.data;
      const allSalaries = salariesRes.data as Array<{ status: string; amount: number }>;
      s.salaries = {
        total: allSalaries.length,
        paid: allSalaries.filter((x) => x.status === "paid").length,
        pending: allSalaries.filter((x) => x.status !== "paid").length,
        paidAmount: allSalaries
          .filter((x) => x.status === "paid")
          .reduce((a, x) => a + Number(x.amount), 0),
        pendingAmount: allSalaries
          .filter((x) => x.status !== "paid")
          .reduce((a, x) => a + Number(x.amount), 0),
      };
      setSummary(s);
      setPerformance(perfRes.data.data ?? []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  function applyPreset(preset: string) {
    setOverviewPreset(preset);
    if (preset === "all") {
      setOverviewStart("");
      setOverviewEnd("");
      return;
    }
    const { start, end } = getPreset(preset);
    setOverviewStart(start);
    setOverviewEnd(end);
  }

  async function loadAttendanceReport() {
    if (!startDate || !endDate) return;
    setAttLoading(true);
    try {
      const { data } = await apiClient.get(
        `/reports/attendance?startDate=${startDate}&endDate=${endDate}`
      );
      setAttendanceData(data.data ?? []);
    } catch (e) {
      console.error(e);
    }
    setAttLoading(false);
  }

  async function loadFeeReport() {
    setFeeLoading(true);
    try {
      const { data } = await apiClient.get(`/reports/fees?month=${feeMonth}&year=${feeYear}`);
      setFeeData(data.data ?? []);
    } catch (e) {
      console.error(e);
    }
    setFeeLoading(false);
  }

  function downloadCSV(csv: string, filename: string) {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadReport(type: string) {
    try {
      const params =
        type === "attendance" && startDate && endDate
          ? `?startDate=${startDate}&endDate=${endDate}`
          : "";
      const { data } = await apiClient.get(`/reports/download/${type}${params}`);
      if (data.csv)
        downloadCSV(data.csv, `${type}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      console.error(e);
    }
  }

  const filteredAtt =
    overviewStart && overviewEnd && summary ? { ...summary.attendance } : summary?.attendance;

  const tabs = [
    { key: "overview", label: "Overview", icon: BarChart3 },
    { key: "attendance", label: "Attendance", icon: Calendar },
    { key: "fees", label: "Fees", icon: Wallet },
    { key: "performance", label: "Performance", icon: Trophy },
  ] as const;

  if (loading) {
    return (
      <PageShell title="Reports" subtitle="Analytics and insights across all modules.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Reports"
      subtitle="Analytics, financial summaries, attendance logs, and CSV exports."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Reports" }]}
    >
      {/* Tabs */}
      <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs flex-wrap gap-1 w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === tab.key
                  ? "bg-[#0F2440] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2440]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && summary && (
        <div className="space-y-6">
          {/* Date Range Filter */}
          <div className="erp-card p-4">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
                Date Range:
              </span>
              {[
                { key: "all", label: "All Time" },
                { key: "today", label: "Today" },
                { key: "week", label: "Last 7d" },
                { key: "month", label: "This Month" },
                { key: "quarter", label: "Quarter" },
                { key: "year", label: "This Year" },
                { key: "custom", label: "Custom" },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    overviewPreset === p.key
                      ? "bg-[#0E9F6E] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
              {overviewPreset === "custom" && (
                <div className="flex gap-2 items-center">
                  <input
                    type="date"
                    value={overviewStart}
                    onChange={(e) => setOverviewStart(e.target.value)}
                    className={`${inputCls} !py-1.5 text-xs`}
                  />
                  <span className="text-slate-400 text-xs">to</span>
                  <input
                    type="date"
                    value={overviewEnd}
                    onChange={(e) => setOverviewEnd(e.target.value)}
                    className={`${inputCls} !py-1.5 text-xs`}
                  />
                </div>
              )}
              {(overviewStart || overviewEnd) && (
                <span className="text-xs font-mono text-slate-500 ml-auto">
                  {overviewStart} → {overviewEnd}
                </span>
              )}
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Students",
                value: summary.students,
                icon: GraduationCap,
                tint: "bg-blue-50 text-blue-600",
              },
              {
                label: "Total Teachers",
                value: summary.teachers,
                icon: Users,
                tint: "bg-indigo-50 text-indigo-600",
              },
              {
                label: "Total Exams",
                value: summary.exams,
                icon: FileText,
                tint: "bg-amber-50 text-amber-600",
              },
              {
                label: "Total Results",
                value: summary.results.total,
                icon: Award,
                tint: "bg-emerald-50 text-emerald-600",
              },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="erp-card p-5 flex items-center gap-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${m.tint}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">{m.label}</div>
                    <div className="text-2xl font-extrabold text-[#0F2440]">{m.value}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="erp-card p-6 text-center">
              <h3 className="text-sm font-bold text-[#0F2440] mb-4">Fee Collection</h3>
              <DonutChart value={summary.fees.paid} total={summary.fees.total} color="#0E9F6E" />
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Collected:</span>
                  <span className="text-emerald-700 font-bold">
                    Rs. {Number(summary.revenue.collected).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outstanding:</span>
                  <span className="text-rose-600 font-bold">
                    Rs. {Number(summary.revenue.outstanding).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Overdue:</span>
                  <span className="text-amber-600 font-bold">{summary.fees.overdue}</span>
                </div>
              </div>
            </div>

            <div className="erp-card p-6 text-center">
              <h3 className="text-sm font-bold text-[#0F2440] mb-4">Attendance Rate</h3>
              <DonutChart
                value={filteredAtt?.present ?? 0}
                total={filteredAtt?.total ?? 0}
                color="#2563EB"
              />
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Present:</span>
                  <span className="text-emerald-700 font-bold">{filteredAtt?.present}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Absent:</span>
                  <span className="text-rose-600 font-bold">{filteredAtt?.absent}</span>
                </div>
              </div>
            </div>

            <div className="erp-card p-6 text-center">
              <h3 className="text-sm font-bold text-[#0F2440] mb-4">Exam Results</h3>
              <DonutChart
                value={summary.results.pass}
                total={summary.results.total}
                color="#0F2440"
              />
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Pass:</span>
                  <span className="text-emerald-700 font-bold">{summary.results.pass}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fail:</span>
                  <span className="text-rose-600 font-bold">{summary.results.fail}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Table (Includes Teacher Salaries) */}
          <div className="erp-card p-6">
            <h3 className="text-base font-bold text-[#0F2440] mb-4">Summary</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              {[
                {
                  label: "Paid Fees",
                  value: `${summary.fees.paid}/${summary.fees.total}`,
                  color: "text-emerald-700",
                },
                { label: "Pending Fees", value: summary.fees.pending, color: "text-amber-600" },
                {
                  label: "Fee Revenue",
                  value: `Rs. ${Number(summary.revenue.collected).toLocaleString()}`,
                  color: "text-emerald-700",
                },
                { label: "Overdue Fees", value: summary.fees.overdue, color: "text-rose-600" },
                {
                  label: "Pass Rate",
                  value:
                    summary.results.total > 0
                      ? `${Math.round((summary.results.pass / summary.results.total) * 100)}%`
                      : "—",
                  color: "text-emerald-700",
                },
                {
                  label: "Attendance Rate",
                  value: `${summary.attendance.percentage}%`,
                  color: "text-blue-600",
                },
                {
                  label: "Salaries Paid",
                  value: `${summary.salaries?.paid ?? 0}/${summary.salaries?.total ?? 0}`,
                  color: "text-emerald-700",
                },
                {
                  label: "Salary Paid Amount",
                  value: `Rs. ${(summary.salaries?.paidAmount ?? 0).toLocaleString()}`,
                  color: "text-emerald-700",
                },
                {
                  label: "Salary Pending",
                  value: `Rs. ${(summary.salaries?.pendingAmount ?? 0).toLocaleString()}`,
                  color: "text-rose-600",
                },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex justify-between items-center p-3.5 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <span className="text-slate-500 font-medium">{r.label}</span>
                  <span className={`font-extrabold ${r.color}`}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Attendance Tab */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="erp-card p-6">
            <h2 className="text-base font-bold text-[#0F2440] mb-4">Attendance Report</h2>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <Button
                onClick={loadAttendanceReport}
                disabled={attLoading || !startDate || !endDate}
              >
                {attLoading ? "Loading..." : "Generate"}
              </Button>
              {attendanceData.length > 0 && (
                <Button variant="outline" onClick={() => downloadReport("attendance")}>
                  <Download className="w-4 h-4" />
                  <span>CSV</span>
                </Button>
              )}
            </div>
          </div>

          {attendanceData.length > 0 && (
            <div className="erp-card overflow-hidden">
              <div className="px-6 py-3.5 border-b border-slate-100 text-xs font-semibold text-slate-500">
                {attendanceData.length} records
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-5">Student ID</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceData.slice(0, 100).map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="py-3 px-5 text-slate-600 font-mono text-xs">
                          {r.studentId}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{r.date}</td>
                        <td className="py-3 px-5">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                              r.status === "present"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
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
            </div>
          )}
        </div>
      )}

      {/* Fees Tab */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          <div className="erp-card p-6">
            <h2 className="text-base font-bold text-[#0F2440] mb-4">Fee Report</h2>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Month</label>
                <select
                  value={feeMonth}
                  onChange={(e) => setFeeMonth(e.target.value)}
                  className={inputCls}
                >
                  {["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"].map(
                    (m) => (
                      <option key={m} value={String(parseInt(m))}>
                        {new Date(2024, parseInt(m) - 1).toLocaleString("en", { month: "long" })}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Year</label>
                <select
                  value={feeYear}
                  onChange={(e) => setFeeYear(e.target.value)}
                  className={inputCls}
                >
                  {[2023, 2024, 2025, 2026].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <Button onClick={loadFeeReport} disabled={feeLoading}>
                {feeLoading ? "Loading..." : "Generate"}
              </Button>
              {feeData.length > 0 && (
                <Button variant="outline" onClick={() => downloadReport("fees")}>
                  <Download className="w-4 h-4" />
                  <span>CSV</span>
                </Button>
              )}
            </div>
          </div>

          {feeData.length > 0 && (
            <div className="erp-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap gap-5 text-sm">
                <span className="text-slate-500">
                  Total: <strong className="text-[#0F2440]">{feeData.length}</strong>
                </span>
                <span className="text-slate-500">
                  Paid:{" "}
                  <strong className="text-emerald-700">
                    {feeData.filter((f) => f.status === "paid").length}
                  </strong>
                </span>
                <span className="text-slate-500">
                  Pending:{" "}
                  <strong className="text-amber-600">
                    {feeData.filter((f) => f.status !== "paid").length}
                  </strong>
                </span>
                <span className="text-slate-500">
                  Revenue:{" "}
                  <strong className="text-emerald-700">
                    Rs.{" "}
                    {feeData
                      .filter((f) => f.status === "paid")
                      .reduce((s, f) => s + Number(f.amount), 0)
                      .toLocaleString()}
                  </strong>
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-5">Student ID</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {feeData.slice(0, 100).map((f, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="py-3 px-5 text-slate-600 font-mono text-xs">
                          {f.studentId}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          Rs. {Number(f.amount).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{f.dueDate}</td>
                        <td className="py-3 px-5">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${
                              f.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : f.status === "overdue"
                                ? "bg-orange-50 text-orange-700 border-orange-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {f.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Performance Tab */}
      {activeTab === "performance" && (
        <div className="erp-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#0F2440]">Student Performance Summary</h2>
          </div>
          {performance.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              No performance data yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3.5 px-5">Student</th>
                    <th className="py-3.5 px-4">Batch</th>
                    <th className="py-3.5 px-4 text-center">Attendance</th>
                    <th className="py-3.5 px-4 text-center">Avg Score</th>
                    <th className="py-3.5 px-5 text-center">Fee Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performance.map((row) => (
                    <tr key={row.studentId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{row.studentName}</div>
                        <div className="text-xs text-slate-400 font-mono">{row.rollNumber}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                          {row.batch}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`font-extrabold ${
                            row.attendancePct >= 75
                              ? "text-emerald-700"
                              : row.attendancePct >= 50
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        >
                          {row.attendancePct}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {row.avgScore !== null ? (
                          <span
                            className={`font-extrabold ${
                              row.avgScore >= 60
                                ? "text-emerald-700"
                                : row.avgScore >= 40
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            {row.avgScore}%
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                            row.hasPendingFees
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {row.hasPendingFees ? "Pending" : "Cleared"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
