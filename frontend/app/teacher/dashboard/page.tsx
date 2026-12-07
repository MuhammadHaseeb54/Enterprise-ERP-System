"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import {
  BookOpen,
  CalendarCheck2,
  FileText,
  Wallet,
  ArrowUpRight,
  UserCircle,
  TrendingUp,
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
          <linearGradient id="teacherGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#F59E0B" />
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
          stroke="url(#teacherGaugeGrad)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{
            transition: "stroke-dasharray 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
            filter: "drop-shadow(0 3px 6px rgba(20, 184, 166, 0.25))",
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

export default function TeacherDashboardPage() {
  const [teacher, setTeacher] = useState<any>(null);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [todayAtt, setTodayAtt] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data: t } = await apiClient.get("/teachers/me");
        setTeacher(t);
        const today = new Date().toISOString().slice(0, 10);
        const [salRes, examsRes, attRes, studRes] = await Promise.all([
          apiClient.get(`/salaries/teacher/${t.id}`).catch(() => ({ data: [] })),
          apiClient.get("/exams").catch(() => ({ data: [] })),
          apiClient.get(`/attendance?date=${today}`).catch(() => ({ data: [] })),
          apiClient.get("/students").catch(() => ({ data: [] })),
        ]);
        setSalaries(salRes.data);
        setExams(
          (examsRes.data as any[])
            .filter((e: any) => new Date(e.scheduledDate || e.date) >= new Date())
            .slice(0, 4)
        );
        setTodayAtt(attRes.data);
        setStudents((studRes.data as any[]).filter((s: any) => s.enrollmentStatus === "Active"));
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }
    load();
  }, []);

  const paidSal = salaries
    .filter((s) => s.status === "paid")
    .reduce((acc: number, s: any) => acc + Number(s.amount), 0);
  const pendingSal = salaries.filter((s) => s.status !== "paid");
  const lastSalStatus = salaries[0]?.status ?? "—";

  const presentToday = todayAtt.filter((a: any) => a.status === "present").length;
  const todayPct = todayAtt.length > 0 ? Math.round((presentToday / todayAtt.length) * 100) : 0;

  const classrooms = teacher?.assignedClassrooms || [];
  const batches = teacher?.assignedBatches || [];

  const imgSrc = teacher?.image
    ? teacher.image.startsWith("http")
      ? teacher.image
      : `${API_BASE}${teacher.image}`
    : null;

  const teacherName = teacher?.user?.name || "Teacher";

  if (loading) {
    return (
      <PageShell title="Dashboard" subtitle="Your teaching overview and today's summary.">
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
      title={`Welcome, ${teacherName}`}
      subtitle="Your teaching overview, assigned classes, and today's summary."
      breadcrumbs={[{ label: "Teacher" }, { label: "Dashboard" }]}
      actions={
        <Link
          href="/teacher/attendance"
          className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white text-xs font-semibold shadow-sm shadow-teal-600/20 transition"
        >
          <span>View Attendance</span>
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      }
    >
      {/* Top KPI Row + Attendance Gauge */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-9 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="erp-card erp-card-interactive erp-tint-sky p-5 flex flex-col justify-between animate-erp-fade-up erp-delay-1 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-sky-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">My Classes</p>
              <p className="text-2xl font-extrabold text-[#0F2440] mt-1">
                {classrooms.length || batches.length || "—"}
              </p>
            </div>
          </div>

          <div className="erp-card erp-card-interactive erp-tint-emerald p-5 flex flex-col justify-between animate-erp-fade-up erp-delay-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-sm shadow-teal-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Today&apos;s Attendance</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{todayAtt.length}</p>
            </div>
          </div>

          <div className="erp-card erp-card-interactive erp-tint-amber p-5 flex flex-col justify-between animate-erp-fade-up erp-delay-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <FileText className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Upcoming Exams</p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">{exams.length}</p>
            </div>
          </div>

          <div className="erp-navy-card rounded-2xl p-5 flex flex-col justify-between shadow-md animate-erp-fade-up erp-delay-4 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/30 to-amber-300/25 border border-white/15 text-teal-200 flex items-center justify-center group-hover:scale-110 transition-transform duration-200 relative z-10">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="mt-4 relative z-10">
              <p className="text-xs font-medium text-slate-300">Salary Status</p>
              <p className="text-xl font-extrabold text-white capitalize mt-1">{lastSalStatus}</p>
            </div>
          </div>
        </div>

        <Link
          href="/teacher/attendance"
          className="lg:col-span-3 erp-card erp-card-interactive erp-tint-emerald p-5 flex flex-col items-center justify-between animate-erp-fade-up erp-delay-5"
        >
          <div className="w-full flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-[#0F2440] uppercase tracking-wider">
              Presence Today
            </span>
            <CalendarCheck2 className="w-4 h-4 text-teal-600" />
          </div>
          <SemiGauge percent={todayPct} label="Marked Present" />
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-1">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Faculty Profile</h3>
            <Link
              href="/teacher/profile"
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
                  {teacherName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[#0F2440] font-bold truncate">{teacherName}</p>
              <p className="text-xs text-slate-500 truncate">{teacher?.user?.email}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                {teacher?.status || "Joined"}
              </span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <span className="text-slate-400 block">Subjects</span>
              <span className="text-slate-800 font-semibold">{teacher?.subjects || "—"}</span>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <span className="text-slate-400 block">Salary/mo</span>
              <span className="text-slate-800 font-bold">
                Rs. {Number(teacher?.monthlySalary || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Assigned Classes */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-2">
          <h3 className="text-sm font-bold text-[#0F2440] pb-3 border-b border-slate-100 mb-4">
            Assigned Classes
          </h3>
          {classrooms.length === 0 && batches.length === 0 ? (
            <p className="text-slate-400 text-xs py-6 text-center">No assigned classes yet.</p>
          ) : (
            <div className="space-y-2">
              {classrooms.map((c: string) => (
                <div
                  key={c}
                  className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-xl p-3 hover:border-emerald-200 transition"
                >
                  <span className="text-[#0F2440] text-xs font-bold">Class {c}</span>
                  <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                    {students.filter((s) => s.classroom === c).length} students
                  </span>
                </div>
              ))}
              {batches.map((b: string) => (
                <div
                  key={b}
                  className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-xl p-3 hover:border-emerald-200 transition"
                >
                  <span className="text-[#0F2440] text-xs font-bold">{b}</span>
                  <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                    {students.filter((s) => s.batch === b).length} students
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Salary Information */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-3">
          <h3 className="text-sm font-bold text-[#0F2440] pb-3 border-b border-slate-100 mb-4">
            Salary Information
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Monthly:</span>
              <span className="text-slate-800 font-bold">
                Rs. {Number(teacher?.monthlySalary || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Total Paid:</span>
              <span className="text-emerald-700 font-bold">Rs. {paidSal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Pending:</span>
              <span className="text-rose-600 font-bold">{pendingSal.length} month(s)</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Joining Date:</span>
              <span className="text-slate-800 font-semibold">{teacher?.joiningDate || "—"}</span>
            </div>
          </div>
          {pendingSal.length > 0 && (
            <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800 font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{pendingSal.length} salary entry pending</span>
            </div>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-[#0F2440]">Upcoming Exams</h3>
            <Link
              href="/teacher/exams"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View all →
            </Link>
          </div>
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

        {/* Today's Attendance Summary */}
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-5">
          <h3 className="text-sm font-bold text-[#0F2440] pb-3 border-b border-slate-100 mb-4">
            Today&apos;s Attendance
          </h3>
          {todayAtt.length === 0 ? (
            <p className="text-slate-400 text-xs py-6 text-center">
              No attendance marked today.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                  <div className="text-xl font-extrabold text-emerald-700">{presentToday}</div>
                  <div className="text-emerald-600 font-semibold mt-0.5">Present</div>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                  <div className="text-xl font-extrabold text-rose-700">
                    {todayAtt.filter((a: any) => a.status === "absent").length}
                  </div>
                  <div className="text-rose-600 font-semibold mt-0.5">Absent</div>
                </div>
              </div>
              <p className="text-xs text-slate-500 text-center">
                Total marked: <strong>{todayAtt.length}</strong>
              </p>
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
                href: "/teacher/attendance",
                label: "Attendance",
                icon: CalendarCheck2,
                cls: "bg-teal-50/75 hover:bg-teal-100/80 border-teal-200/70 text-teal-800",
                iconCls: "text-teal-600",
              },
              {
                href: "/teacher/exams",
                label: "View Exams",
                icon: FileText,
                cls: "bg-amber-50/75 hover:bg-amber-100/80 border-amber-200/70 text-amber-800",
                iconCls: "text-amber-600",
              },
              {
                href: "/teacher/results",
                label: "Results",
                icon: TrendingUp,
                cls: "bg-sky-50/75 hover:bg-sky-100/80 border-sky-200/70 text-sky-800",
                iconCls: "text-sky-600",
              },
              {
                href: "/teacher/profile",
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
