"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";
function imgSrc(img?: string | null) { if (!img) return null; return img.startsWith("http") ? img : `${API_BASE}${img}`; }

const REASONS = ["No Reason", "Sick", "Leave", "Emergency", "Other"];

type Student = { id: string; fullName: string | null; rollNumber: string; batch: string; classroom: string | null; image?: string | null; user?: { name: string; email: string }; };
type Teacher = { id: string; user?: { name: string; email: string }; subjects?: string | null; };
type AttRec = { id?: string; studentId?: string; teacherId?: string; date: string; status: "present" | "absent"; reason?: string | null; };
type AttMap = Record<string, { status: "present" | "absent"; reason: string; customReason: string }>;

function todayStr() { return new Date().toISOString().slice(0, 10); }

function MonthCalendar({ year, month, byDate, onDateClick, currentDate }: { year: number; month: number; byDate: Record<string, { present: number; absent: number }>; onDateClick: (d: string) => void; currentDate: string; }) {
  const first = new Date(year, month - 1, 1).getDay();
  const dim = new Date(year, month, 0).getDate();
  const days: (number | null)[] = [];
  for (let i = 0; i < first; i++) days.push(null);
  for (let i = 1; i <= dim; i++) days.push(i);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const today = todayStr();
  return (
    <div className="rounded-xl border border-slate-700 overflow-hidden">
      <div className="bg-slate-800 px-4 py-3 text-center font-semibold text-slate-100">{new Date(year, month - 1).toLocaleString("en-US", { month: "long", year: "numeric" })}</div>
      <table className="w-full text-xs"><thead><tr className="bg-slate-900">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => <th key={d} className="py-2 text-center text-slate-400">{d}</th>)}</tr></thead>
        <tbody>{weeks.map((week, wi) => (
          <tr key={wi}>{week.map((day, di) => {
            const ds = day ? `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}` : "";
            const stats = ds ? byDate[ds] : null;
            const isSel = ds === currentDate, isToday = ds === today;
            let bg = "bg-slate-950";
            if (!day) bg = "bg-slate-900/30";
            else if (isSel) bg = "bg-emerald-500/20";
            else if (isToday) bg = "bg-blue-500/20";
            else if (stats) bg = stats.present > 0 ? "bg-green-900/30" : "bg-red-900/30";
            return (
              <td key={di} className={`${bg} border border-slate-800/50 p-1 text-center cursor-pointer hover:bg-slate-700/50 min-h-[48px]`} onClick={() => day && onDateClick(ds)}>
                {day && <div><div className={`font-bold ${isToday ? "text-blue-400" : isSel ? "text-emerald-400" : "text-slate-200"}`}>{day}</div>
                  {stats && <div className="mt-0.5">{stats.present > 0 && <div className="text-green-400">✓{stats.present}</div>}{stats.absent > 0 && <div className="text-red-400">✗{stats.absent}</div>}</div>}
                </div>}
              </td>
            );
          })}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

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

  const loadStudents = useCallback(async () => { const { data } = await apiClient.get("/students"); setStudents(data); }, []);
  const loadTeachers = useCallback(async () => { const { data } = await apiClient.get("/teachers"); setTeachers(data); }, []);

  const loadAttForDate = useCallback(async (d: string) => {
    try {
      const { data } = await apiClient.get(`/attendance?date=${d}`);
      const map: AttMap = {};
      (data as AttRec[]).forEach(r => {
        const key = r.studentId || r.teacherId || "";
        if (!key) return;
        const st = (r.status === "present" || r.status === "absent") ? r.status : "present";
        const savedReason = r.reason ?? "";
        // If saved reason is in known list → use it directly; otherwise it's a custom text
        const isKnown = !savedReason || REASONS.includes(savedReason);
        const reason = isKnown ? savedReason : "Other";
        const customReason = isKnown ? "" : savedReason;
        map[key] = { status: st, reason, customReason };
      });
      setAttMap(map);
    } catch { setAttMap({}); }
  }, []);

  const loadCalStats = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/attendance");
      const bd: Record<string, { present: number; absent: number }> = {};
      (data as AttRec[]).forEach(r => {
        if (!bd[r.date]) bd[r.date] = { present: 0, absent: 0 };
        if (r.status === "present") bd[r.date].present++;
        else bd[r.date].absent++;
      });
      setByDate(bd);
    } catch {}
  }, []);

  useEffect(() => {
    (async () => { setLoading(true); await Promise.all([loadStudents(), loadTeachers(), loadCalStats()]); setLoading(false); })();
  }, []);

  useEffect(() => { loadAttForDate(date); }, [date]);

  function toggle(id: string) {
    setAttMap(prev => {
      const cur = prev[id] || { status: "present", reason: "", customReason: "" };
      const next: "present" | "absent" = cur.status === "present" ? "absent" : "present";
      return { ...prev, [id]: { ...cur, status: next, reason: next === "present" ? "" : cur.reason, customReason: next === "present" ? "" : cur.customReason } };
    });
  }

  async function save() {
    setSaving(true);
    try {
      const list = tab === "students" ? students : teachers;
      const entries = list.map(item => {
        const rec = attMap[item.id] || { status: "present", reason: "", customReason: "" };
        const reason = rec.reason === "Other" ? (rec.customReason || null) : (rec.reason === "No Reason" ? null : rec.reason || null);
        return tab === "students" ? { studentId: item.id, status: rec.status, reason } : { teacherId: item.id, status: rec.status, reason };
      });
      await apiClient.post("/attendance/bulk", { date, entries });
      await loadCalStats();
      showToast("Attendance saved for " + date);
    } catch (e) { console.error(e); }
    setSaving(false);
  }

  async function loadSummary(id: string, type: "student" | "teacher") {
    try {
      let data: any, recs: any;
      if (type === "student") {
        [data, recs] = await Promise.all([apiClient.get(`/attendance/student/${id}/percentage`), apiClient.get(`/attendance/student/${id}`)]);
        setSummaryData({ ...data.data, records: recs.data });
      } else {
        recs = await apiClient.get(`/attendance/teacher/${id}`);
        const r = recs.data as AttRec[];
        const total = r.length, present = r.filter(x => x.status === "present").length;
        setSummaryData({ total, present, percentage: total > 0 ? Math.round((present/total)*100) : 0, records: r });
      }
      setSummaryId(id);
    } catch {}
  }

  function showToast(msg: string) {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;top:20px;right:20px;z-index:9999;background:#10b981;color:white;padding:12px 20px;border-radius:8px;font-weight:600;box-shadow:0 4px 20px rgba(0,0,0,0.3)";
    document.body.appendChild(el); setTimeout(() => el.remove(), 3000);
  }

  const batches = [...new Set(students.map(s => s.batch).filter(Boolean))].sort();
  const classrooms = [...new Set(students.map(s => s.classroom).filter(Boolean))] as string[];

  const filteredStudents = students
    .filter(s => !filterBatch || s.batch === filterBatch)
    .filter(s => !filterClass || s.classroom === filterClass)
    .filter(s => !search || (s.fullName?.toLowerCase().includes(search.toLowerCase()) ?? false) || s.rollNumber.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? ""));

  const filteredTeachers = teachers
    .filter(t => !search || (t.user?.name?.toLowerCase().includes(search.toLowerCase()) ?? false))
    .sort((a, b) => (a.user?.name ?? "").localeCompare(b.user?.name ?? ""));

  const list = tab === "students" ? filteredStudents : filteredTeachers;
  const presentCount = list.filter(x => (attMap[x.id]?.status ?? "present") === "present").length;
  const absentCount = list.filter(x => attMap[x.id]?.status === "absent").length;

  if (loading) return <PageShell title="Attendance" subtitle="Mark daily attendance."><div className="flex items-center justify-center h-64 text-slate-400">Loading...</div></PageShell>;

  return (
    <PageShell title="Attendance" subtitle="Mark daily attendance for students and teachers.">
      {/* Tabs */}
      <div className="flex gap-4 border-b border-slate-800 pb-2">
        {(["students","teachers"] as const).map(t => (
          <button key={t} className={`px-4 py-2 font-medium text-sm transition-colors ${tab === t ? "text-emerald-400 border-b-2 border-emerald-400" : "text-slate-400 hover:text-slate-200"}`}
            onClick={() => { setTab(t); setAttMap({}); loadAttForDate(date); }}>
            {t === "students" ? "Student Attendance" : "Teacher Attendance"}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <div><label className="text-xs text-slate-400 block mb-1">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm" />
        </div>
        <div className="flex-1" />
        <button onClick={save} disabled={saving} className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-50">
          {saving ? "Saving..." : "💾 Save Attendance"}
        </button>
      </div>

      {/* Stats — only Present / Absent */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center"><div className="text-3xl font-bold text-green-400">{presentCount}</div><div className="text-sm text-green-300 mt-1">Present</div></div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center"><div className="text-3xl font-bold text-red-400">{absentCount}</div><div className="text-sm text-red-300 mt-1">Absent</div></div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <input type="text" placeholder={`Search ${tab === "students" ? "name or roll" : "teacher name"}...`} value={search} onChange={e => setSearch(e.target.value)} className="flex-1 min-w-48 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500" />
        {tab === "students" && (<>
          <select value={filterBatch} onChange={e => setFilterBatch(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
            <option value="">All Batches</option>{batches.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={filterClass} onChange={e => setFilterClass(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
            <option value="">All Classes</option>{classrooms.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </>)}
        <span className="self-center text-slate-400 text-sm">{list.length} {tab}</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        {list.length === 0 ? <div className="text-center py-12 text-slate-500">No records found</div> : (
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-400 border-b border-slate-800"><tr>
              <th className="p-3">#</th>
              <th className="p-3">{tab === "students" ? "Student" : "Teacher"}</th>
              {tab === "students" && <><th className="p-3">Roll</th><th className="p-3">Batch</th></>}
              <th className="p-3">Status</th>
              <th className="p-3">Reason</th>
              <th className="p-3">Summary</th>
            </tr></thead>
            <tbody>
              {list.map((item, idx) => {
                const s = item as Student, t = item as Teacher;
                const rec = attMap[item.id] || { status: "present", reason: "", customReason: "" };
                const needsReason = rec.status === "absent";
                return (
                  <tr key={item.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                    <td className="p-3 text-slate-400">{idx + 1}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        {tab === "students" && (() => {
                          const src = imgSrc(s.image);
                          const initials = (s.fullName || s.user?.name || "?").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                          return src
                            ? <img src={src} alt="" className="w-7 h-7 rounded-full object-cover border border-slate-700" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                            : <div className="w-7 h-7 rounded-full bg-emerald-700/40 border border-emerald-600/30 flex items-center justify-center text-emerald-300 font-bold text-xs">{initials}</div>;
                        })()}
                        <span className="text-slate-100 font-medium">{tab === "students" ? (s.fullName ?? s.user?.name ?? "—") : (t.user?.name ?? "—")}</span>
                      </div>
                    </td>
                    {tab === "students" && <>
                      <td className="p-3 text-slate-300">{s.rollNumber}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs">{s.batch}</span></td>
                    </>}
                    <td className="p-3">
                      {/* Simple toggle: Present / Absent only */}
                      <button onClick={() => toggle(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${rec.status === "present" ? "bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30" : "bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30"}`}>
                        {rec.status === "present" ? "✓ Present" : "✗ Absent"}
                      </button>
                    </td>
                    <td className="p-3 min-w-[180px]">
                      {needsReason ? (
                        <div className="space-y-1">
                          <select value={rec.reason || ""} onChange={e => setAttMap(prev => ({ ...prev, [item.id]: { ...rec, reason: e.target.value, customReason: e.target.value !== "Other" ? "" : rec.customReason } }))}
                            className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-300">
                            <option value="">-- Reason --</option>
                            {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                          {rec.reason === "Other" && (
                            <input type="text" placeholder="Custom reason..." value={rec.customReason || ""} onChange={e => setAttMap(prev => ({ ...prev, [item.id]: { ...rec, customReason: e.target.value } }))}
                              className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-300" />
                          )}
                        </div>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="p-3">
                      <button onClick={() => loadSummary(item.id, tab === "students" ? "student" : "teacher")} className="text-xs text-emerald-400 hover:text-emerald-300 underline">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Calendar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">📅 Attendance Calendar</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => { if (calMonth===1){setCalMonth(12);setCalYear(y=>y-1);}else setCalMonth(m=>m-1); }} className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm">←</button>
            <span className="text-slate-300 text-sm min-w-[120px] text-center">{new Date(calYear, calMonth-1).toLocaleString("en-US",{month:"long",year:"numeric"})}</span>
            <button onClick={() => { if (calMonth===12){setCalMonth(1);setCalYear(y=>y+1);}else setCalMonth(m=>m+1); }} className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm">→</button>
          </div>
        </div>
        <MonthCalendar year={calYear} month={calMonth} byDate={byDate} onDateClick={d => setDate(d)} currentDate={date} />
      </div>

      {/* Summary Modal */}
      {summaryId && summaryData && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setSummaryId(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {(() => {
              const entity = tab === "students" ? students.find(s => s.id === summaryId) : teachers.find(t => t.id === summaryId);
              const name = tab === "students" ? (entity as Student)?.fullName ?? entity?.user?.name : entity?.user?.name;
              return (
                <>
                  <h3 className="text-lg font-bold text-white mb-4">{name ?? "—"} — Summary</h3>
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-center"><div className="text-2xl font-bold text-green-400">{summaryData.present}</div><div className="text-xs text-green-300">Present</div></div>
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-center"><div className="text-2xl font-bold text-red-400">{summaryData.total - summaryData.present}</div><div className="text-xs text-red-300">Absent</div></div>
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center"><div className="text-2xl font-bold text-emerald-400">{summaryData.percentage}%</div><div className="text-xs text-emerald-300">Rate</div></div>
                  </div>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {(summaryData.records ?? []).slice(0,30).map((r: AttRec, i: number) => (
                      <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-slate-800/60">
                        <span className="text-slate-300 text-sm">{r.date}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.status==="present"?"bg-green-500/20 text-green-400":"bg-red-500/20 text-red-400"}`}>{r.status}</span>
                        {r.reason && <span className="text-xs text-slate-500">{r.reason}</span>}
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setSummaryId(null)} className="mt-4 w-full py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 font-medium">Close</button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </PageShell>
  );
}
