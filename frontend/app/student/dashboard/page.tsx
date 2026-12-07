"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import {
  CalendarCheck2,
  CreditCard,
  BookOpen,
  TrendingUp,
  ArrowUpRight,
  UserCircle,
  AlertTriangle,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function SemiGauge({ percent, label }: { percent: number; label: string }) {
  const [animatedPct, setAnimatedPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(Math.max(0, Math.min(100, percent))), 120);
    return () => clearTimeout(t);
  }, [percent]);

  const r = 52;
  const circ = Math.PI * r;
  const dash = (animatedPct / 100) * circ;

  return (
    <div className="flex flex-col items-center justify-center">
      <svg width="138" height="82" viewBox="0 0 138 82" className="overflow-visible">
        <defs>
          <linearGradient id="studentGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        <path
          d="M 17 70 A 52 52 0 0 1 121 70"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M 17 70 A 52 52 0 0 1 121 70"
          fill="none"
          stroke="url(#studentGaugeGrad)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{
            transition: "stroke-dasharray 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
            filter: "drop-shadow(0 3px 6px rgba(99, 102, 241, 0.28))",
          }}
        />
        <text x="69" y="60" textAnchor="middle" fill="#0F2440" fontSize="22" fontWeight="800">
          {animatedPct}%
        </text>
        <text x="69" y="77" textAnchor="middle" fill="#64748B" fontSize="10.5" fontWeight="600">
          {label}
        </text>
      </svg>
    </div>
  );
}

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
          apiClient
            .get(`/attendance/student/${s.id}/percentage`)
            .catch(() => ({ data: { percentage: 0 } })),
          apiClient.get(`/attendance/student/${s.id}`).catch(() => ({ data: [] })),
          apiClient.get("/fees").catch(() => ({ data: [] })),
          apiClient.get("/exams").catch(() => ({ data: [] })),
          apiClient.get("/results").catch(() => ({ data: [] })),
        ]);
        setAttPct(attPctRes.data.percentage || 0);
        setAttRecords((attRes.data as any[]).slice(0, 7).reverse());
        setFees(feesRes.data);
        setExams(
          (examsRes.data as any[])
            .filter((e: any) => new Date(e.scheduledDate || e.date) >= new Date())
            .slice(0, 4)
        );
        setResults((resultsRes.data as any[]).slice(0, 5));
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }
    load();
  }, []);

  const pendingFees = fees.filter((f) => f.status !== "paid");
  const pendingAmt = pendingFees.reduce((s: number, f: any) => s + Number(f.amount), 0);
  const paidAmt = fees
    .filter((f) => f.status === "paid")
    .reduce((s: number, f: any) => s + Number(f.amount), 0);
  const avgScore =
    results.length > 0
      ? Math.round(
          results.reduce(
            (s: number, r: any) => s + Number(r.percentage ?? r.obtainedMarks ?? r.score ?? 0),
            0
          ) / results.length
        )
      : null;

  const imgSrc = student?.image
    ? student.image.startsWith("http")
      ? student.image
      : `${API_BASE}${student.image}`
    : null;

  const studentName = student?.fullName || student?.user?.name || "Student";

  if (loading) {
    return (
      <PageShell title="Dashboard" subtitle="Your academic overview and quick stats.">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 erp-skeleton" />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 erp-skeleton" />
          ))}
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={`Welcome, ${studentName}`}
      subtitle="Your academic overview, attendance, fee balance, and recent scores."
      breadcrumbs={[{ label: "Student" }, { label: "Dashboard" }]}
      actions={
        <Link
          href="/student/results"
          className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 hover:brightness-110 text-white text-xs font-semibold shadow-sm shadow-indigo-600/25 transition"
        >
          <span>My Results</span>
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      }
    >
      {/* Top KPI Row + Animated Attendance Semi-Gauge */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/student/fees"
            className="erp-navy-card rounded-2xl p-5 flex flex-col justify-between shadow-md hover:-translate-y-0.5 transition animate-erp-fade-up erp-delay-1 group"
          >
            <div className="flex items-center justify-between relative z-10">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400/35 to-pink-400/30 border border-white/15 text-indigo-200 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/12 text-indigo-100 border border-white/15">
                {pendingFees.length} due
              </span>
            </div>
            <div className="mt-4 relative z-10">
              <p className="text-xs font-medium text-slate-300">Pending Fees</p>
              <p className="text-2xl font-extrabold text-white mt-1">
                Rs. {pendingAmt.toLocaleString()}
              </p>
            </div>
          </Link>

          <div className="erp-card erp-card-interactive erp-tint-amber p-5 flex flex-col justify-between animate-erp-fade-up erp-delay-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Upcoming Exams</p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">{exams.length}</p>
            </div>
          </div>

          <Link
            href="/student/results"
            className="erp-card erp-card-interactive erp-tint-emerald p-5 flex flex-col justify-between animate-erp-fade-up erp-delay-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Average Score</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {avgScore !== null ? `${avgScore}%` : "—"}
              </p>
            </div>
          </Link>
        </div>

        <Link
          href="/student/attendance"
          className="lg:col-span-3 erp-card erp-card-interactive erp-tint-violet p-5 flex flex-col items-center justify-between animate-erp-fade-up erp-delay-4"
        >
          <div className="w-full flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-[#0F2440] uppercase tracking-wider">
              Attendance
            </span>
            <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
          </div>
          <SemiGauge percent={attPct} label="Overall Rate" />
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-1">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Student Profile</h3>
            <Link
              href="/student/profile"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View Profile →
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
              {imgSrc ? (
                <img src={imgSrc} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="font-bold text-base text-[#0F2440]">
                  {studentName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[#0F2440] font-bold truncate">{studentName}</p>
              <p className="text-xs text-slate-500 truncate">{student?.user?.email}</p>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Roll: {student?.rollNumber} • {student?.batch}
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <span className="text-slate-400 block">Class</span>
              <span className="text-slate-800 font-semibold">{student?.classroom || "—"}</span>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <span className="text-slate-400 block">Status</span>
              <span className="text-emerald-700 font-bold">
                {student?.enrollmentStatus || "Active"}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Attendance */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-2">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Recent Attendance</h3>
            <Link
              href="/student/attendance"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              History →
            </Link>
          </div>
          {attRecords.length === 0 ? (
            <p className="text-slate-400 text-xs py-6 text-center">No records yet.</p>
          ) : (
            <div className="space-y-2">
              {attRecords.map((r: any, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 hover:border-slate-200 transition"
                >
                  <span className="text-slate-600 text-xs font-medium">{r.date}</span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${
                      r.status === "present"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-xs text-slate-500">
            <span>Attendance Rate</span>
            <strong className="text-[#0F2440]">{attPct}%</strong>
          </div>
        </div>

        {/* Fee Status */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Fee Status</h3>
            <Link
              href="/student/fees"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Invoices →
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Monthly Fee:</span>
              <span className="text-slate-800 font-bold">
                Rs. {Number(student?.monthlyFee || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Paid:</span>
              <span className="text-emerald-700 font-bold">Rs. {paidAmt.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Pending:</span>
              <span className="text-rose-600 font-bold">Rs. {pendingAmt.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Unpaid Months:</span>
              <span className="text-amber-600 font-bold">{pendingFees.length}</span>
            </div>
          </div>
          {pendingFees.length > 0 && (
            <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{pendingFees.length} payment(s) pending</span>
            </div>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-4">
          <h3 className="text-sm font-bold text-[#0F2440] pb-3 border-b border-slate-100 mb-4">
            Upcoming Exams
          </h3>
          {exams.length === 0 ? (
            <p className="text-slate-400 text-xs py-6 text-center">No upcoming exams.</p>
          ) : (
            <div className="space-y-2">
              {exams.map((e: any) => (
                <div
                  key={e.id}
                  className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-xl p-3 hover:border-amber-200 transition"
                >
                  <div>
                    <p className="text-slate-900 text-xs font-bold">{e.subject || e.title}</p>
                    <p className="text-slate-400 text-[11px]">
                      {e.assignedClassroom || e.classroom || "—"}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    {e.scheduledDate || e.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Results */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Latest Results</h3>
            <Link
              href="/student/results"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View all →
            </Link>
          </div>
          {results.length === 0 ? (
            <p className="text-slate-400 text-xs py-6 text-center">No results yet.</p>
          ) : (
            <div className="space-y-2">
              {results.map((r: any) => {
                const score = r.score ?? r.obtainedMarks ?? 0;
                const total = r.totalMarks ?? r.exam?.totalMarks ?? 100;
                const pass = Number(score) >= total * 0.4;
                return (
                  <div
                    key={r.id}
                    className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 hover:border-slate-200 transition"
                  >
                    <span className="text-slate-700 text-xs font-semibold truncate mr-2">
                      {r.exam?.title || r.subject || r.examTitle || "Exam"}
                    </span>
                    <span
                      className={`text-xs font-extrabold whitespace-nowrap ${
                        pass ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {score}/{total}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-6">
          <h3 className="text-sm font-bold text-[#0F2440] pb-3 border-b border-slate-100 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                href: "/student/attendance",
                label: "Attendance",
                icon: CalendarCheck2,
                cls: "bg-indigo-50/75 hover:bg-indigo-100/80 border-indigo-200/70 text-indigo-800",
                iconCls: "text-indigo-600",
              },
              {
                href: "/student/fees",
                label: "Fee History",
                icon: CreditCard,
                cls: "bg-rose-50/75 hover:bg-rose-100/80 border-rose-200/70 text-rose-800",
                iconCls: "text-rose-600",
              },
              {
                href: "/student/results",
                label: "My Results",
                icon: TrendingUp,
                cls: "bg-emerald-50/75 hover:bg-emerald-100/80 border-emerald-200/70 text-emerald-800",
                iconCls: "text-emerald-600",
              },
              {
                href: "/student/profile",
                label: "My Profile",
                icon: UserCircle,
                cls: "bg-violet-50/75 hover:bg-violet-100/80 border-violet-200/70 text-violet-800",
                iconCls: "text-violet-600",
              },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.href}
                  href={a.href}
                  className={`group flex items-center gap-2 border rounded-xl px-3 py-3 text-xs font-semibold transition-all hover:-translate-y-0.5 ${a.cls}`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 group-hover:scale-110 transition-transform ${a.iconCls}`}
                  />
                  <span className="truncate">{a.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
