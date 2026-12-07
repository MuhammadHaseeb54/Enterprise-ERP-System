"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Search,
  Save,
  CheckCircle2,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";
function imgSrc(img?: string | null) {
  if (!img) return null;
  return img.startsWith("http") ? img : `${API_BASE}${img}`;
}

const REASONS = ["No Reason", "Sick", "Leave", "Emergency", "Other"];

type Student = {
  id: string;
  fullName: string | null;
  rollNumber: string;
  batch: string;
  classroom: string | null;
  image?: string | null;
  user?: { name: string; email: string };
};
type Teacher = { id: string; user?: { name: string; email: string }; subjects?: string | null };
type AttRec = {
  id?: string;
  studentId?: string;
  teacherId?: string;
  date: string;
  status: "present" | "absent";
  reason?: string | null;
};
type AttMap = Record<string, { status: "present" | "absent"; reason: string; customReason: string }>;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function MonthCalendar({
  year,
  month,
  byDate,
  onDateClick,
  currentDate,
}: {
  year: number;
  month: number;
  byDate: Record<string, { present: number; absent: number }>;
  onDateClick: (d: string) => void;
  currentDate: string;
}) {
  const first = new Date(year, month - 1, 1).getDay();
  const dim = new Date(year, month, 0).getDate();
  const days: (number | null)[] = [];
  for (let i = 0; i < first; i++) days.push(null);
  for (let i = 1; i <= dim; i++) days.push(i);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const today = todayStr();

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <th key={d} className="py-2.5 text-center">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((day, di) => {
                const ds = day
                  ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                  : "";
                const stats = ds ? byDate[ds] : null;
                const isSel = ds === currentDate;
                const isToday = ds === today;
                let bg = "bg-white";
                if (!day) bg = "bg-slate-50/60";
                else if (isSel) bg = "bg-emerald-50 ring-2 ring-inset ring-emerald-500";
                else if (isToday) bg = "bg-blue-50/70";
                else if (stats) bg = stats.present > 0 ? "bg-emerald-50/30" : "bg-rose-50/40";
                return (
                  <td
                    key={di}
                    className={`${bg} border border-slate-100 p-1.5 text-center cursor-pointer hover:bg-slate-50 h-14 align-top transition`}
                    onClick={() => day && onDateClick(ds)}
                  >
                    {day && (
                      <div>
                        <div
                          className={`font-bold ${
                            isSel
                              ? "text-emerald-700"
                              : isToday
                              ? "text-blue-600"
                              : "text-slate-700"
                          }`}
                        >
                          {day}
                        </div>
                        {stats && (
                          <div className="mt-0.5 text-[10px] font-semibold">
                            {stats.present > 0 && (
                              <div className="text-emerald-600">✓{stats.present}</div>
                            )}
                            {stats.absent > 0 && (
                              <div className="text-rose-600">✗{stats.absent}</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const inputCls =
  "px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function AdminAttendancePage() {
  const [tab, setTab] = useState<"students" | "teachers">("students");
  const [date, setDate] = useState(todayStr);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [attMap, setAttMap] = useState<AttMap>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterBatch, setFilterBatch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth() + 1);
  const [byDate, setByDate] = useState<Record<string, { present: number; absent: number }>>({});
  const [summaryId, setSummaryId] = useState<string | null>(null);
  const [summaryData, setSummaryData] = useState<any>(null);

  const loadStudents = useCallback(async () => {
    const { data } = await apiClient.get("/students");
    setStudents(data);
  }, []);
  const loadTeachers = useCallback(async () => {
    const { data } = await apiClient.get("/teachers");
    setTeachers(data);
  }, []);

  const loadAttForDate = useCallback(async (d: string) => {
    try {
      const { data } = await apiClient.get(`/attendance?date=${d}`);
      const map: AttMap = {};
      (data as AttRec[]).forEach((r) => {
        const key = r.studentId || r.teacherId || "";
        if (!key) return;
        const st = r.status === "present" || r.status === "absent" ? r.status : "present";
        const savedReason = r.reason ?? "";
        const isKnown = !savedReason || REASONS.includes(savedReason);
        const reason = isKnown ? savedReason : "Other";
        const customReason = isKnown ? "" : savedReason;
        map[key] = { status: st, reason, customReason };
      });
      setAttMap(map);
    } catch {
      setAttMap({});
    }
  }, []);

  const loadCalStats = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/attendance");
      const bd: Record<string, { present: number; absent: number }> = {};
      (data as AttRec[]).forEach((r) => {
        if (!bd[r.date]) bd[r.date] = { present: 0, absent: 0 };
        if (r.status === "present") bd[r.date].present++;
        else bd[r.date].absent++;
      });
      setByDate(bd);
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadStudents(), loadTeachers(), loadCalStats()]);
      setLoading(false);
    })();
  }, [loadStudents, loadTeachers, loadCalStats]);

  useEffect(() => {
    loadAttForDate(date);
  }, [date, loadAttForDate]);

  function toggle(id: string) {
    setAttMap((prev) => {
      const cur = prev[id] || { status: "present", reason: "", customReason: "" };
      const next: "present" | "absent" = cur.status === "present" ? "absent" : "present";
      return {
        ...prev,
        [id]: {
          ...cur,
          status: next,
          reason: next === "present" ? "" : cur.reason,
          customReason: next === "present" ? "" : cur.customReason,
        },
      };
    });
  }

  function showToast(msg: string) {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText =
      "position:fixed;top:20px;right:20px;z-index:9999;background:#0E9F6E;color:white;padding:12px 20px;border-radius:12px;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(15,36,64,0.18)";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  async function save() {
    setSaving(true);
    try {
      const list = tab === "students" ? students : teachers;
      const entries = list.map((item) => {
        const rec = attMap[item.id] || { status: "present", reason: "", customReason: "" };
        const reason =
          rec.reason === "Other"
            ? rec.customReason || null
            : rec.reason === "No Reason"
            ? null
            : rec.reason || null;
        return tab === "students"
          ? { studentId: item.id, status: rec.status, reason }
          : { teacherId: item.id, status: rec.status, reason };
      });
      await apiClient.post("/attendance/bulk", { date, entries });
      await loadCalStats();
      showToast("Attendance saved for " + date);
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  async function loadSummary(id: string, type: "student" | "teacher") {
    try {
      let data: any, recs: any;
      if (type === "student") {
        [data, recs] = await Promise.all([
          apiClient.get(`/attendance/student/${id}/percentage`),
          apiClient.get(`/attendance/student/${id}`),
        ]);
        setSummaryData({ ...data.data, records: recs.data });
      } else {
        recs = await apiClient.get(`/attendance/teacher/${id}`);
        const r = recs.data as AttRec[];
        const total = r.length,
          present = r.filter((x) => x.status === "present").length;
        setSummaryData({
          total,
          present,
          percentage: total > 0 ? Math.round((present / total) * 100) : 0,
          records: r,
        });
      }
      setSummaryId(id);
    } catch {}
  }

  const batches = [...new Set(students.map((s) => s.batch).filter(Boolean))].sort();
  const classrooms = [...new Set(students.map((s) => s.classroom).filter(Boolean))] as string[];

  const filteredStudents = students
    .filter((s) => !filterBatch || s.batch === filterBatch)
    .filter((s) => !filterClass || s.classroom === filterClass)
    .filter(
      (s) =>
        !search ||
        (s.fullName?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
        s.rollNumber.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? ""));

  const filteredTeachers = teachers
    .filter(
      (t) => !search || (t.user?.name?.toLowerCase().includes(search.toLowerCase()) ?? false)
    )
    .sort((a, b) => (a.user?.name ?? "").localeCompare(b.user?.name ?? ""));

  const list = tab === "students" ? filteredStudents : filteredTeachers;
  const presentCount = list.filter((x) => (attMap[x.id]?.status ?? "present") === "present").length;
  const absentCount = list.filter((x) => attMap[x.id]?.status === "absent").length;

  if (loading) {
    return (
      <PageShell title="Attendance" subtitle="Mark daily attendance for students and teachers.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Attendance"
      subtitle="Mark daily attendance for students and teachers, review monthly trends."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Attendance" }]}
      actions={
        <Button onClick={save} disabled={saving}>
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Attendance"}</span>
        </Button>
      }
    >
      {/* Tabs */}
      <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs w-fit">
        {(["students", "teachers"] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition cursor-pointer ${
              tab === t
                ? "bg-[#0F2440] text-white shadow-xs"
                : "text-slate-600 hover:text-[#0F2440]"
            }`}
            onClick={() => {
              setTab(t);
              setAttMap({});
              loadAttForDate(date);
            }}
          >
            {t === "students" ? "Student Attendance" : "Teacher Attendance"}
          </button>
        ))}
      </div>

      {/* Date & Present/Absent KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="erp-card p-5 flex items-center justify-between gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1.5">
              Attendance Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Present</div>
            <div className="text-2xl font-extrabold text-emerald-700">{presentCount}</div>
          </div>
        </div>

        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Absent</div>
            <div className="text-2xl font-extrabold text-rose-700">{absentCount}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="erp-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={`Search ${tab === "students" ? "name or roll" : "teacher name"}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} w-full pl-9`}
          />
        </div>
        {tab === "students" && (
          <>
            <select
              value={filterBatch}
              onChange={(e) => setFilterBatch(e.target.value)}
              className={inputCls}
            >
              <option value="">All Batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className={inputCls}
            >
              <option value="">All Classes</option>
              {classrooms.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
          </>
        )}
        <span className="text-xs font-semibold text-slate-500 px-2">
          {list.length} {tab}
        </span>
      </div>

      {/* Attendance Table */}
      <div className="erp-card overflow-hidden">
        {list.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">No records found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4">#</th>
                  <th className="py-3.5 px-4">{tab === "students" ? "Student" : "Teacher"}</th>
                  {tab === "students" && (
                    <>
                      <th className="py-3.5 px-4">Roll</th>
                      <th className="py-3.5 px-4">Batch</th>
                    </>
                  )}
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Reason</th>
                  <th className="py-3.5 px-5 text-right">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((item, idx) => {
                  const s = item as Student;
                  const t = item as Teacher;
                  const rec = attMap[item.id] || {
                    status: "present",
                    reason: "",
                    customReason: "",
                  };
                  const needsReason = rec.status === "absent";
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-slate-400 text-xs font-semibold">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {tab === "students" &&
                            (() => {
                              const src = imgSrc(s.image);
                              const initials = (s.fullName || s.user?.name || "?")
                                .split(" ")
                                .map((w: string) => w[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase();
                              return src ? (
                                <img
                                  src={src}
                                  alt=""
                                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = "none";
                                  }}
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-xs">
                                  {initials}
                                </div>
                              );
                            })()}
                          <span className="text-slate-900 font-semibold">
                            {tab === "students"
                              ? s.fullName ?? s.user?.name ?? "—"
                              : t.user?.name ?? "—"}
                          </span>
                        </div>
                      </td>
                      {tab === "students" && (
                        <>
                          <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                            {s.rollNumber}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                              {s.batch}
                            </span>
                          </td>
                        </>
                      )}
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggle(item.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            rec.status === "present"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                          }`}
                        >
                          {rec.status === "present" ? "✓ Present" : "✗ Absent"}
                        </button>
                      </td>
                      <td className="py-3 px-4 min-w-[190px]">
                        {needsReason ? (
                          <div className="space-y-1.5">
                            <select
                              value={rec.reason || ""}
                              onChange={(e) =>
                                setAttMap((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...rec,
                                    reason: e.target.value,
                                    customReason:
                                      e.target.value !== "Other" ? "" : rec.customReason,
                                  },
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                            >
                              <option value="">-- Reason --</option>
                              {REASONS.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            {rec.reason === "Other" && (
                              <input
                                type="text"
                                placeholder="Custom reason..."
                                value={rec.customReason || ""}
                                onChange={(e) =>
                                  setAttMap((prev) => ({
                                    ...prev,
                                    [item.id]: { ...rec, customReason: e.target.value },
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                              />
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            loadSummary(item.id, tab === "students" ? "student" : "teacher")
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Calendar Card */}
      <div className="erp-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2440]">Attendance Calendar</h2>
            <p className="text-xs text-slate-500">Click any date to load or edit attendance</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (calMonth === 1) {
                  setCalMonth(12);
                  setCalYear((y) => y - 1);
                } else setCalMonth((m) => m - 1);
              }}
              className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-[#0F2440] min-w-[130px] text-center">
              {new Date(calYear, calMonth - 1).toLocaleString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <button
              type="button"
              onClick={() => {
                if (calMonth === 12) {
                  setCalMonth(1);
                  setCalYear((y) => y + 1);
                } else setCalMonth((m) => m + 1);
              }}
              className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <MonthCalendar
          year={calYear}
          month={calMonth}
          byDate={byDate}
          onDateClick={(d) => setDate(d)}
          currentDate={date}
        />
      </div>

      {/* Summary Modal */}
      {summaryId && summaryData && (
        <div
          className="fixed inset-0 bg-[#0F2440]/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setSummaryId(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const entity =
                tab === "students"
                  ? students.find((s) => s.id === summaryId)
                  : teachers.find((t) => t.id === summaryId);
              const name =
                tab === "students"
                  ? (entity as Student)?.fullName ?? entity?.user?.name
                  : entity?.user?.name;
              return (
                <>
                  <h3 className="text-lg font-bold text-[#0F2440] mb-4">
                    {name ?? "—"} — Attendance Summary
                  </h3>
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                      <div className="text-2xl font-extrabold text-emerald-700">
                        {summaryData.present}
                      </div>
                      <div className="text-xs text-emerald-600 font-semibold">Present</div>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                      <div className="text-2xl font-extrabold text-rose-700">
                        {summaryData.total - summaryData.present}
                      </div>
                      <div className="text-xs text-rose-600 font-semibold">Absent</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                      <div className="text-2xl font-extrabold text-blue-700">
                        {summaryData.percentage}%
                      </div>
                      <div className="text-xs text-blue-600 font-semibold">Rate</div>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {(summaryData.records ?? []).slice(0, 30).map((r: AttRec, i: number) => (
                      <div
                        key={i}
                        className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                      >
                        <span className="text-slate-700 text-xs font-semibold">{r.date}</span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            r.status === "present"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {r.status}
                        </span>
                        {r.reason && <span className="text-xs text-slate-400">{r.reason}</span>}
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    className="mt-4 w-full"
                    onClick={() => setSummaryId(null)}
                  >
                    Close
                  </Button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </PageShell>
  );
}
