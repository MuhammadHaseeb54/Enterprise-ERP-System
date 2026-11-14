"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

type Summary = {
  students: number; teachers: number;
  fees: { total: number; paid: number; pending: number; overdue: number };
  revenue: { collected: number; outstanding: number };
  salaries?: { total: number; paid: number; pending: number; paidAmount: number; pendingAmount: number };
  attendance: { total: number; present: number; absent: number; leave: number; percentage: number };
  exams: number; results: { total: number; pass: number; fail: number };
};
type PerformanceRow = { studentId: string; studentName: string; batch: string; rollNumber: string; attendancePct: number; hasPendingFees: boolean; avgScore: number | null; };
type AttRec = { studentId: string; date: string; status: string; };
type FeeRec = { studentId: string; amount: number; dueDate: string; status: string; };

function DonutChart({ value, total, color }: { value: number; total: number; color: string }) {
  const pct = total > 0 ? value / total : 0;
  const r = 60, circ = 2 * Math.PI * r, dash = pct * circ;
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#1e293b" strokeWidth="18" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="18"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 70 70)" style={{ transition: "stroke-dasharray 0.6s ease" }} />
      <text x="70" y="65" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">{Math.round(pct * 100)}%</text>
      <text x="70" y="82" textAnchor="middle" fill="#94a3b8" fontSize="10">{value}/{total}</text>
    </svg>
  );
}

// Date range presets
function getPreset(preset: string): { start: string; end: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const start = new Date(now);
  switch (preset) {
    case "today": return { start: fmt(now), end: fmt(now) };
    case "week": start.setDate(now.getDate() - 7); return { start: fmt(start), end: fmt(now) };
    case "month": start.setDate(1); return { start: fmt(start), end: fmt(now) };
    case "quarter": start.setMonth(now.getMonth() - 3, 1); return { start: fmt(start), end: fmt(now) };
    case "year": start.setMonth(0, 1); return { start: fmt(start), end: fmt(now) };
    default: return { start: "", end: "" };
  }
}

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
  const [activeTab, setActiveTab] = useState<"overview" | "attendance" | "fees" | "performance">("overview");

  // Date range filter for overview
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
        paid: allSalaries.filter(x => x.status === "paid").length,
        pending: allSalaries.filter(x => x.status !== "paid").length,
        paidAmount: allSalaries.filter(x => x.status === "paid").reduce((a, x) => a + Number(x.amount), 0),
        pendingAmount: allSalaries.filter(x => x.status !== "paid").reduce((a, x) => a + Number(x.amount), 0),
      };
      setSummary(s);
      setPerformance(perfRes.data.data ?? []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadSummary(); }, []);

  function applyPreset(preset: string) {
    setOverviewPreset(preset);
    if (preset === "all") { setOverviewStart(""); setOverviewEnd(""); return; }
    const { start, end } = getPreset(preset);
    setOverviewStart(start); setOverviewEnd(end);
  }

  async function loadAttendanceReport() {
    if (!startDate || !endDate) return;
    setAttLoading(true);
    try {
      const { data } = await apiClient.get(`/reports/attendance?startDate=${startDate}&endDate=${endDate}`);
      setAttendanceData(data.data ?? []);
    } catch (e) { console.error(e); }
    setAttLoading(false);
  }

  async function loadFeeReport() {
    setFeeLoading(true);
    try {
      const { data } = await apiClient.get(`/reports/fees?month=${feeMonth}&year=${feeYear}`);
      setFeeData(data.data ?? []);
    } catch (e) { console.error(e); }
    setFeeLoading(false);
  }

  function downloadCSV(csv: string, filename: string) {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadReport(type: string) {
    try {
      const params = type === "attendance" && startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : "";
      const { data } = await apiClient.get(`/reports/download/${type}${params}`);
      if (data.csv) downloadCSV(data.csv, `${type}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) { console.error(e); }
  }

  // Filter overview stats by date range if set
  const filteredAtt = overviewStart && overviewEnd && summary
    ? { ...summary.attendance }
    : summary?.attendance;

  const tabs = [
    { key: "overview", label: "📊 Overview" },
    { key: "attendance", label: "📅 Attendance" },
    { key: "fees", label: "💰 Fees" },
    { key: "performance", label: "🏆 Performance" },
  ] as const;

  if (loading) return <PageShell title="Reports" subtitle="Analytics and insights."><div className="flex items-center justify-center h-64 text-slate-400">Loading...</div></PageShell>;

  return (
    <PageShell title="Reports" subtitle="Analytics and insights across all modules.">
      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.key ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && summary && (
        <>
          {/* Dynamic date range filter */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">📅 Filter by Date Range</h3>
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex gap-1">
                {[
                  { key: "all", label: "All Time" },
                  { key: "today", label: "Today" },
                  { key: "week", label: "Last 7d" },
                  { key: "month", label: "This Month" },
                  { key: "quarter", label: "Quarter" },
                  { key: "year", label: "This Year" },
                  { key: "custom", label: "Custom" },
                ].map(p => (
                  <button key={p.key} onClick={() => applyPreset(p.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${overviewPreset === p.key ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
                    {p.label}
                  </button>
                ))}
              </div>
              {overviewPreset === "custom" && (
                <div className="flex gap-2 items-center">
                  <input type="date" value={overviewStart} onChange={e => setOverviewStart(e.target.value)} className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
                  <span className="text-slate-500">to</span>
                  <input type="date" value={overviewEnd} onChange={e => setOverviewEnd(e.target.value)} className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
                </div>
              )}
              {(overviewStart || overviewEnd) && (
                <span className="text-xs text-slate-400 self-center">{overviewStart} → {overviewEnd}</span>
              )}
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Students", value: summary.students, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
              { label: "Total Teachers", value: summary.teachers, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
              { label: "Total Exams", value: summary.exams, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
              { label: "Total Results", value: summary.results.total, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
            ].map(m => (
              <div key={m.label} className={`${m.bg} border rounded-xl p-5 text-center`}>
                <div className={`text-4xl font-bold ${m.color}`}>{m.value}</div>
                <div className="text-xs text-slate-400 mt-2">{m.label}</div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-center">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">💰 Fee Collection</h3>
              <div className="flex justify-center"><DonutChart value={summary.fees.paid} total={summary.fees.total} color="#10b981" /></div>
              <div className="mt-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-slate-400">Collected:</span><span className="text-green-400 font-bold">Rs. {Number(summary.revenue.collected).toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Outstanding:</span><span className="text-red-400 font-bold">Rs. {Number(summary.revenue.outstanding).toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Overdue:</span><span className="text-orange-400 font-bold">{summary.fees.overdue}</span></div>
              </div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-center">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">📅 Attendance Rate</h3>
              <div className="flex justify-center"><DonutChart value={filteredAtt?.present ?? 0} total={filteredAtt?.total ?? 0} color="#3b82f6" /></div>
              <div className="mt-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-slate-400">Present:</span><span className="text-green-400 font-bold">{filteredAtt?.present}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Absent:</span><span className="text-red-400 font-bold">{filteredAtt?.absent}</span></div>
              </div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-center">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">📊 Exam Results</h3>
              <div className="flex justify-center"><DonutChart value={summary.results.pass} total={summary.results.total} color="#8b5cf6" /></div>
              <div className="mt-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-slate-400">Pass:</span><span className="text-emerald-400 font-bold">{summary.results.pass}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Fail:</span><span className="text-red-400 font-bold">{summary.results.fail}</span></div>
              </div>
            </div>
          </div>

          {/* Summary Table — now includes Teacher Salaries */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              {[
                { label: "Paid Fees", value: `${summary.fees.paid}/${summary.fees.total}`, color: "text-green-400" },
                { label: "Pending Fees", value: summary.fees.pending, color: "text-yellow-400" },
                { label: "Fee Revenue", value: `Rs. ${Number(summary.revenue.collected).toLocaleString()}`, color: "text-emerald-400" },
                { label: "Overdue Fees", value: summary.fees.overdue, color: "text-red-400" },
                { label: "Pass Rate", value: summary.results.total > 0 ? `${Math.round((summary.results.pass / summary.results.total) * 100)}%` : "—", color: "text-emerald-400" },
                { label: "Attendance Rate", value: `${summary.attendance.percentage}%`, color: "text-blue-400" },
                // Teacher salary rows
                { label: "Salaries Paid", value: `${summary.salaries?.paid ?? 0}/${summary.salaries?.total ?? 0}`, color: "text-emerald-400" },
                { label: "Salary Paid Amount", value: `Rs. ${(summary.salaries?.paidAmount ?? 0).toLocaleString()}`, color: "text-emerald-400" },
                { label: "Salary Pending", value: `Rs. ${(summary.salaries?.pendingAmount ?? 0).toLocaleString()}`, color: "text-red-400" },
              ].map(r => (
                <div key={r.label} className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">{r.label}</span>
                  <span className={`font-bold ${r.color}`}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Attendance Tab */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-base font-semibold text-white mb-4">Attendance Report</h2>
            <div className="flex flex-wrap gap-3 items-end">
              <div><label className="text-xs text-slate-400 block mb-1">Start Date</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100" />
              </div>
              <div><label className="text-xs text-slate-400 block mb-1">End Date</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100" />
              </div>
              <button onClick={loadAttendanceReport} disabled={attLoading || !startDate || !endDate}
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50">
                {attLoading ? "Loading..." : "Generate"}
              </button>
              {attendanceData.length > 0 && (
                <button onClick={() => downloadReport("attendance")} className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200 text-sm hover:bg-slate-600">⬇ CSV</button>
              )}
            </div>
          </div>
          {attendanceData.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
              <div className="text-xs text-slate-400 mb-3">{attendanceData.length} records</div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="min-w-full text-sm">
                  <thead className="text-left text-slate-400 bg-slate-800/60"><tr>
                    <th className="p-3">Student ID</th><th className="p-3">Date</th><th className="p-3">Status</th>
                  </tr></thead>
                  <tbody>
                    {attendanceData.slice(0, 100).map((r, i) => (
                      <tr key={i} className="border-t border-slate-800">
                        <td className="p-3 text-slate-300 text-xs">{r.studentId}</td>
                        <td className="p-3 text-slate-300">{r.date}</td>
                        <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full font-bold ${r.status === "present" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{r.status}</span></td>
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
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-base font-semibold text-white mb-4">Fee Report</h2>
            <div className="flex flex-wrap gap-3 items-end">
              <div><label className="text-xs text-slate-400 block mb-1">Month</label>
                <select value={feeMonth} onChange={e => setFeeMonth(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
                  {["01","02","03","04","05","06","07","08","09","10","11","12"].map(m => (
                    <option key={m} value={String(parseInt(m))}>{new Date(2024, parseInt(m)-1).toLocaleString("en",{month:"long"})}</option>
                  ))}
                </select>
              </div>
              <div><label className="text-xs text-slate-400 block mb-1">Year</label>
                <select value={feeYear} onChange={e => setFeeYear(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
                  {[2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <button onClick={loadFeeReport} disabled={feeLoading} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50">
                {feeLoading ? "Loading..." : "Generate"}
              </button>
              {feeData.length > 0 && <button onClick={() => downloadReport("fees")} className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200 text-sm hover:bg-slate-600">⬇ CSV</button>}
            </div>
          </div>
          {feeData.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
              <div className="flex gap-4 mb-4 text-sm">
                <span>Total: <strong className="text-white">{feeData.length}</strong></span>
                <span>Paid: <strong className="text-green-400">{feeData.filter(f=>f.status==="paid").length}</strong></span>
                <span>Pending: <strong className="text-yellow-400">{feeData.filter(f=>f.status!=="paid").length}</strong></span>
                <span>Revenue: <strong className="text-emerald-400">Rs. {feeData.filter(f=>f.status==="paid").reduce((s,f)=>s+Number(f.amount),0).toLocaleString()}</strong></span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="min-w-full text-sm">
                  <thead className="text-left text-slate-400 bg-slate-800/60"><tr>
                    <th className="p-3">Student ID</th><th className="p-3">Amount</th><th className="p-3">Due Date</th><th className="p-3">Status</th>
                  </tr></thead>
                  <tbody>
                    {feeData.slice(0, 100).map((f, i) => (
                      <tr key={i} className="border-t border-slate-800">
                        <td className="p-3 text-slate-300 text-xs">{f.studentId}</td>
                        <td className="p-3 font-bold text-slate-200">Rs. {Number(f.amount).toLocaleString()}</td>
                        <td className="p-3 text-slate-400">{f.dueDate}</td>
                        <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full font-bold ${f.status==="paid"?"bg-green-500/20 text-green-400":f.status==="overdue"?"bg-orange-500/20 text-orange-400":"bg-yellow-500/20 text-yellow-400"}`}>{f.status}</span></td>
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
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-white mb-4">🏆 Student Performance Summary</h2>
          {performance.length === 0 ? <div className="text-center py-10 text-slate-500">No performance data yet.</div> : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-400 bg-slate-800/60"><tr>
                  <th className="p-3">Student</th><th className="p-3">Batch</th>
                  <th className="p-3 text-center">Attendance</th><th className="p-3 text-center">Avg Score</th><th className="p-3 text-center">Fee Status</th>
                </tr></thead>
                <tbody>
                  {performance.map(row => (
                    <tr key={row.studentId} className="border-t border-slate-800 hover:bg-slate-800/30">
                      <td className="p-3"><div className="text-slate-100 font-medium">{row.studentName}</div><div className="text-xs text-slate-500">{row.rollNumber}</div></td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs">{row.batch}</span></td>
                      <td className="p-3 text-center"><span className={`font-bold ${row.attendancePct>=75?"text-green-400":row.attendancePct>=50?"text-yellow-400":"text-red-400"}`}>{row.attendancePct}%</span></td>
                      <td className="p-3 text-center">{row.avgScore !== null ? <span className={`font-bold ${row.avgScore>=60?"text-emerald-400":row.avgScore>=40?"text-yellow-400":"text-red-400"}`}>{row.avgScore}%</span> : <span className="text-slate-500">—</span>}</td>
                      <td className="p-3 text-center"><span className={`text-xs px-2 py-0.5 rounded-full font-bold ${row.hasPendingFees?"bg-red-500/20 text-red-400":"bg-green-500/20 text-green-400"}`}>{row.hasPendingFees?"Pending":"Cleared"}</span></td>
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
