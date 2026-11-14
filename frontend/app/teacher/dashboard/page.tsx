"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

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
        setExams((examsRes.data as any[]).filter((e: any) => new Date(e.date) >= new Date()).slice(0, 4));
        setTodayAtt(attRes.data);
        setStudents((studRes.data as any[]).filter((s: any) => s.enrollmentStatus === "Active"));
      } catch (e) { console.error(e); }
      setLoading(false);
    }
    load();
  }, []);

  const paidSal = salaries.filter(s => s.status === "paid").reduce((acc: number, s: any) => acc + Number(s.amount), 0);
  const pendingSal = salaries.filter(s => s.status !== "paid");
  const lastSalStatus = salaries[0]?.status ?? "—";

  const classrooms = teacher?.assignedClassrooms || [];
  const batches = teacher?.assignedBatches || [];

  const imgSrc = teacher?.image
    ? teacher.image.startsWith("http") ? teacher.image : `${API_BASE}${teacher.image}`
    : null;

  if (loading) return (
    <PageShell title="Dashboard" subtitle="">
      <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
    </PageShell>
  );

  return (
    <PageShell title={`Welcome, ${teacher?.user?.name || "Teacher"}`} subtitle="Your teaching overview and today's summary.">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-5 text-center">
          <p className="text-xs uppercase text-blue-300 mb-1">My Classes</p>
          <p className="text-3xl font-bold text-blue-400">{classrooms.length || batches.length || "—"}</p>
        </div>
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-5 text-center">
          <p className="text-xs uppercase text-green-300 mb-1">Today's Attendance</p>
          <p className="text-3xl font-bold text-green-400">{todayAtt.length}</p>
        </div>
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-5 text-center">
          <p className="text-xs uppercase text-yellow-300 mb-1">Upcoming Exams</p>
          <p className="text-3xl font-bold text-yellow-400">{exams.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
          <p className="text-xs uppercase text-emerald-300 mb-1">Salary Status</p>
          <p className={`text-lg font-bold capitalize ${lastSalStatus === "paid" ? "text-emerald-400" : lastSalStatus === "pending" ? "text-yellow-400" : "text-slate-400"}`}>{lastSalStatus}</p>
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
              <p className="text-white font-semibold">{teacher?.user?.name}</p>
              <p className="text-xs text-slate-400">{teacher?.user?.email}</p>
              <p className="text-xs text-slate-500 mt-0.5">Status: <span className="text-emerald-400">{teacher?.status}</span></p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-800/60 rounded-lg p-2"><span className="text-slate-400">Subjects:</span> <span className="text-slate-200">{teacher?.subjects || "—"}</span></div>
            <div className="bg-slate-800/60 rounded-lg p-2"><span className="text-slate-400">Salary/mo:</span> <span className="text-slate-200">Rs.{Number(teacher?.monthlySalary||0).toLocaleString()}</span></div>
          </div>
        </div>

        {/* Assigned Classes */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">🏫 Assigned Classes</h3>
          {classrooms.length === 0 && batches.length === 0 ? (
            <p className="text-slate-500 text-xs">No assigned classes yet.</p>
          ) : (
            <div className="space-y-2">
              {classrooms.map((c: string) => (
                <div key={c} className="flex justify-between items-center bg-slate-800/60 rounded-lg p-2">
                  <span className="text-slate-200 text-xs font-medium">Class {c}</span>
                  <span className="text-xs text-slate-400">{students.filter(s => s.classroom === c).length} students</span>
                </div>
              ))}
              {batches.map((b: string) => (
                <div key={b} className="flex justify-between items-center bg-slate-800/60 rounded-lg p-2">
                  <span className="text-slate-200 text-xs font-medium">{b}</span>
                  <span className="text-xs text-slate-400">{students.filter(s => s.batch === b).length} students</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Salary Info */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">💵 Salary Information</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-slate-400">Monthly:</span><span className="text-slate-200">Rs.{Number(teacher?.monthlySalary||0).toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Total Paid:</span><span className="text-emerald-400 font-bold">Rs.{paidSal.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Pending:</span><span className="text-red-400 font-bold">{pendingSal.length} month(s)</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Joining Date:</span><span className="text-slate-200">{teacher?.joiningDate || "—"}</span></div>
          </div>
          {pendingSal.length > 0 && (
            <div className="mt-3 rounded-lg bg-yellow-900/20 border border-yellow-800/30 p-2 text-xs text-yellow-300">⚠ {pendingSal.length} salary pending</div>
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
                  <span className="text-yellow-400 text-xs">{e.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Attendance Summary */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">📅 Today's Attendance</h3>
          {todayAtt.length === 0 ? (
            <p className="text-slate-500 text-xs">No attendance marked today.</p>
          ) : (
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-green-500/10 rounded-lg p-2 text-center"><div className="font-bold text-green-400">{todayAtt.filter((a:any)=>a.status==="present").length}</div><div className="text-green-300">Present</div></div>
                <div className="bg-red-500/10 rounded-lg p-2 text-center"><div className="font-bold text-red-400">{todayAtt.filter((a:any)=>a.status==="absent").length}</div><div className="text-red-300">Absent</div></div>
              </div>
              <p className="text-xs text-slate-500 mt-2">Total marked: {todayAtt.length}</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">⚡ Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/teacher/attendance", label: "Mark Attendance", icon: "📅" },
              { href: "/teacher/exams", label: "View Exams", icon: "📝" },
              { href: "/teacher/results", label: "Results", icon: "📊" },
              { href: "/teacher/profile", label: "My Profile", icon: "👤" },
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
