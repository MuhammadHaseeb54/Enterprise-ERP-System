"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

export default function StudentDashboardPage() {
  const [student, setStudent] = useState<any>(null);
  const [attPct, setAttPct] = useState<number>(0);
  const [attRecords, setAttRecords] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data: s } = await apiClient.get("/students/me");
        setStudent(s);
        const [attPctRes, attRes, feesRes, examsRes, resultsRes] = await Promise.all([
          apiClient.get(`/attendance/student/${s.id}/percentage`).catch(() => ({ data: { percentage: 0 } })),
          apiClient.get(`/attendance/student/${s.id}`).catch(() => ({ data: [] })),
          apiClient.get("/fees").catch(() => ({ data: [] })),
          apiClient.get("/exams").catch(() => ({ data: [] })),
          apiClient.get("/results").catch(() => ({ data: [] })),
        ]);
        setAttPct(attPctRes.data.percentage || 0);
        setAttRecords((attRes.data as any[]).slice(0, 7).reverse());
        setFees(feesRes.data);
        setExams((examsRes.data as any[]).filter((e: any) => new Date(e.date) >= new Date()).slice(0, 4));
        setResults((resultsRes.data as any[]).slice(0, 5));
      } catch (e) { console.error(e); }
      setLoading(false);
    }
    load();
  }, []);

  const pendingFees = fees.filter(f => f.status !== "paid");
  const pendingAmt = pendingFees.reduce((s: number, f: any) => s + Number(f.amount), 0);
  const paidAmt = fees.filter(f => f.status === "paid").reduce((s: number, f: any) => s + Number(f.amount), 0);
  const avgScore = results.length > 0
    ? Math.round(results.reduce((s: number, r: any) => s + Number(r.obtainedMarks || 0), 0) / results.length)
    : null;

  const imgSrc = student?.image
    ? student.image.startsWith("http") ? student.image : `${API_BASE}${student.image}`
    : null;

  if (loading) return (
    <PageShell title="Dashboard" subtitle="">
      <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
    </PageShell>
  );

  return (
    <PageShell title={`Welcome, ${student?.fullName || student?.user?.name || "Student"}`} subtitle="Your academic overview and quick stats.">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-5 text-center">
          <p className="text-xs uppercase text-blue-300 mb-1">Attendance</p>
          <p className={`text-3xl font-bold ${attPct >= 75 ? "text-green-400" : attPct >= 50 ? "text-yellow-400" : "text-red-400"}`}>{attPct}%</p>
        </div>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-center">
          <p className="text-xs uppercase text-red-300 mb-1">Pending Fees</p>
          <p className="text-3xl font-bold text-red-400">Rs.{pendingAmt.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-5 text-center">
          <p className="text-xs uppercase text-yellow-300 mb-1">Upcoming Exams</p>
          <p className="text-3xl font-bold text-yellow-400">{exams.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
          <p className="text-xs uppercase text-emerald-300 mb-1">Avg Score</p>
          <p className="text-3xl font-bold text-emerald-400">{avgScore !== null ? `${avgScore}%` : "—"}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full border-2 border-slate-700 bg-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
              {imgSrc ? <img src={imgSrc} alt="" className="w-full h-full object-cover" /> : <span className="text-2xl">👤</span>}
            </div>
            <div>
              <p className="text-white font-semibold">{student?.fullName || student?.user?.name}</p>
              <p className="text-xs text-slate-400">{student?.user?.email}</p>
              <p className="text-xs text-slate-500 mt-0.5">Roll: {student?.rollNumber} • {student?.batch}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-800/60 rounded-lg p-2"><span className="text-slate-400">Class:</span> <span className="text-slate-200">{student?.classroom || "—"}</span></div>
            <div className="bg-slate-800/60 rounded-lg p-2"><span className="text-slate-400">Status:</span> <span className="text-emerald-400">{student?.enrollmentStatus}</span></div>
          </div>
        </div>

        {/* Recent Attendance */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">📅 Recent Attendance</h3>
          {attRecords.length === 0 ? <p className="text-slate-500 text-xs">No records yet.</p> : (
            <div className="space-y-1.5">
              {attRecords.map((r: any, i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="text-slate-400 text-xs">{r.date}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${r.status === "present" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{r.status}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 flex justify-between text-xs text-slate-500 border-t border-slate-800 pt-2">
            <span>Attendance Rate: <strong className="text-slate-300">{attPct}%</strong></span>
          </div>
        </div>

        {/* Fee Status */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">💰 Fee Status</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-xs"><span className="text-slate-400">Monthly Fee:</span><span className="text-slate-200">Rs.{Number(student?.monthlyFee||0).toLocaleString()}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">Paid:</span><span className="text-emerald-400 font-bold">Rs.{paidAmt.toLocaleString()}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">Pending:</span><span className="text-red-400 font-bold">Rs.{pendingAmt.toLocaleString()}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">Unpaid Months:</span><span className="text-orange-400 font-bold">{pendingFees.length}</span></div>
          </div>
          {pendingFees.length > 0 && (
            <div className="mt-3 rounded-lg bg-red-900/20 border border-red-800/30 p-2 text-xs text-red-300">⚠ {pendingFees.length} payment(s) pending</div>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">📝 Upcoming Exams</h3>
          {exams.length === 0 ? <p className="text-slate-500 text-xs">No upcoming exams.</p> : (
            <div className="space-y-2">
              {exams.map((e: any) => (
                <div key={e.id} className="flex justify-between items-center bg-slate-800/60 rounded-lg p-2">
                  <div><p className="text-slate-200 text-xs font-medium">{e.subject || e.title}</p><p className="text-slate-500 text-xs">{e.classroom || "—"}</p></div>
                  <span className="text-yellow-400 text-xs font-medium">{e.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Results */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">📊 Latest Results</h3>
          {results.length === 0 ? <p className="text-slate-500 text-xs">No results yet.</p> : (
            <div className="space-y-2">
              {results.map((r: any) => (
                <div key={r.id} className="flex justify-between items-center">
                  <span className="text-slate-300 text-xs">{r.subject || r.examTitle || "Exam"}</span>
                  <span className={`text-xs font-bold ${Number(r.obtainedMarks) >= (r.totalMarks || 100) * 0.5 ? "text-emerald-400" : "text-red-400"}`}>
                    {r.obtainedMarks}/{r.totalMarks || 100}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">⚡ Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/student/attendance", label: "View Attendance", icon: "📅" },
              { href: "/student/fees", label: "Fee History", icon: "💳" },
              { href: "/student/results", label: "My Results", icon: "📊" },
              { href: "/student/profile", label: "Update Profile", icon: "👤" },
            ].map(a => (
              <Link key={a.href} href={a.href} className="flex items-center gap-2 bg-slate-800/60 hover:bg-slate-700/60 rounded-lg px-3 py-2 text-xs text-slate-200 transition-colors">
                <span>{a.icon}</span>{a.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
