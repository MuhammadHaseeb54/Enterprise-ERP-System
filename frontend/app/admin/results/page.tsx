"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

type Exam = {
  id: string;
  title: string;
  scheduledDate: string;
  subject: string | null;
  type: string | null;
  totalMarks: number | null;
  assignedBatch: string | null;
  assignedClassroom: string | null;
  assignedStudentIds: string[] | null;
  status: string;
};

type Student = {
  id: string;
  fullName: string | null;
  rollNumber: string;
  batch: string;
  classroom: string | null;
  user?: { name: string };
};

type Result = {
  id: string;
  examId: string;
  studentId: string;
  score: number | null;
  totalMarks: number | null;
  percentage: number | null;
  grade: string | null;
  status: "pending" | "published";
  publishedAt: string | null;
  exam?: Exam;
  student?: Student & { user?: { name: string } };
};

function getGradeColor(grade: string | null): string {
  if (!grade) return "text-slate-400";
  if (grade === "A+" || grade === "A") return "text-emerald-400";
  if (grade === "B") return "text-blue-400";
  if (grade === "C") return "text-yellow-400";
  if (grade === "D") return "text-orange-400";
  return "text-red-400";
}

export default function AdminResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [gradeEdits, setGradeEdits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [filterSubject, setFilterSubject] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPassFail, setFilterPassFail] = useState("");
  const [searchStudent, setSearchStudent] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [resultsRes, examsRes, studentsRes] = await Promise.all([
        apiClient.get("/results"),
        apiClient.get("/exams"),
        apiClient.get("/students"),
      ]);
      setResults(resultsRes.data);
      setExams(examsRes.data);
      setStudents(studentsRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, []);

  function getAssignedStudents(exam: Exam): Student[] {
    const assigned = new Set<string>();
    if (exam.assignedStudentIds?.length) exam.assignedStudentIds.forEach((id) => assigned.add(id));
    if (exam.assignedBatch) students.filter((s) => s.batch === exam.assignedBatch).forEach((s) => assigned.add(s.id));
    if (exam.assignedClassroom) students.filter((s) => s.classroom === exam.assignedClassroom).forEach((s) => assigned.add(s.id));

    if (assigned.size === 0) return students; // If no assignment, show all
    return students.filter((s) => assigned.has(s.id));
  }

  function getStudentGrade(studentId: string): string {
    if (!selectedExam) return "";
    const key = `${selectedExam.id}_${studentId}`;
    if (gradeEdits[key] !== undefined) return gradeEdits[key];
    const r = results.find((r) => r.examId === selectedExam.id && r.studentId === studentId);
    return r?.score?.toString() ?? "";
  }

  async function saveGrades() {
    if (!selectedExam) return;
    setSaving(true);
    try {
      const assignedStudents = getAssignedStudents(selectedExam);
      const entries = assignedStudents
        .map((s) => {
          const key = `${selectedExam.id}_${s.id}`;
          const scoreStr = gradeEdits[key];
          if (scoreStr === undefined || scoreStr === "") return null;
          return { studentId: s.id, score: Number(scoreStr) };
        })
        .filter(Boolean) as Array<{ studentId: string; score: number }>;

      if (entries.length > 0) {
        await apiClient.post("/results/bulk", { examId: selectedExam.id, entries });
        setGradeEdits({});
        await loadData();
        showToast(`✓ Grades saved for ${selectedExam.title}`);
      }
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  async function publishResults(examId: string) {
    setPublishing(true);
    try {
      await apiClient.post(`/results/publish/${examId}`);
      await loadData();
      showToast("Results published!");
    } catch (e) {
      console.error(e);
    }
    setPublishing(false);
  }

  async function deleteResult(id: string) {
    if (!confirm("Delete this result?")) return;
    try {
      await apiClient.delete(`/results/${id}`);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  }

  function showToast(msg: string) {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;top:20px;right:20px;z-index:9999;background:#10b981;color:white;padding:12px 20px;border-radius:8px;font-weight:600;box-shadow:0 4px 20px rgba(0,0,0,0.3)";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  const subjects = [...new Set(exams.map((e) => e.subject).filter(Boolean))];
  const completedExams = exams.filter((e) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const ed = new Date(e.scheduledDate); ed.setHours(0, 0, 0, 0);
    return ed <= today && e.status !== "cancelled";
  });

  function getExamGradedCount(exam: Exam): number {
    const assigned = getAssignedStudents(exam);
    return assigned.filter((s) => results.some((r) => r.examId === exam.id && r.studentId === s.id)).length;
  }

  function getExamStatus(exam: Exam) {
    const assigned = getAssignedStudents(exam);
    if (assigned.length === 0) return { label: "No Students", color: "text-slate-400" };
    const graded = getExamGradedCount(exam);
    if (graded === 0) return { label: "Not Started", color: "text-red-400" };
    if (graded < assigned.length) return { label: `${graded}/${assigned.length} Graded`, color: "text-yellow-400" };
    const allPublished = results.filter((r) => r.examId === exam.id).every((r) => r.status === "published");
    if (allPublished) return { label: "Published", color: "text-emerald-400" };
    return { label: "Graded", color: "text-blue-400" };
  }

  const assignedStudents = selectedExam ? getAssignedStudents(selectedExam) : [];

  // All results table filter
  const filteredResults = results.filter((r) => {
    if (filterSubject && r.exam?.subject !== filterSubject) return false;
    if (filterStatus && r.status !== filterStatus) return false;
    if (filterPassFail) {
      const pass = (r.percentage ?? 0) >= 40;
      if (filterPassFail === "pass" && !pass) return false;
      if (filterPassFail === "fail" && pass) return false;
    }
    if (searchStudent) {
      const q = searchStudent.toLowerCase();
      const name = r.student?.fullName ?? r.student?.user?.name ?? "";
      if (!name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (loading) {
    return (
      <PageShell title="Results" subtitle="Enter and manage student grades and results.">
        <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Results" subtitle="Enter and manage student grades and results.">
      {/* Exam Selection */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">📝 Select Exam for Grade Entry</h2>
        {completedExams.length === 0 ? (
          <div className="text-slate-500 text-sm py-4 text-center">No completed exams yet. Schedule and conduct exams first.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {completedExams.map((exam) => {
              const status = getExamStatus(exam);
              const isSelected = selectedExam?.id === exam.id;
              return (
                <div
                  key={exam.id}
                  onClick={() => { setSelectedExam(exam); setGradeEdits({}); }}
                  className={`rounded-xl border-2 p-3 cursor-pointer transition-all ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-500/10"
                      : "border-slate-700 bg-slate-800/50 hover:border-slate-600"
                  }`}
                >
                  <div className="text-sm font-bold text-slate-100 truncate">{exam.title}</div>
                  <div className="text-xs text-slate-400 mt-1">{exam.scheduledDate}</div>
                  {exam.subject && <div className="text-xs text-slate-400">{exam.subject}</div>}
                  <div className={`text-xs font-semibold mt-1.5 ${status.color}`}>{status.label}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grade Entry Table */}
      {selectedExam && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">✏️ Enter Grades: {selectedExam.title}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Subject: {selectedExam.subject ?? "—"} | Total Marks: {selectedExam.totalMarks ?? "—"} | Students: {assignedStudents.length}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={saveGrades}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving ? "Saving..." : "💾 Save Grades"}
              </button>
              <button
                onClick={() => publishResults(selectedExam.id)}
                disabled={publishing}
                className="px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold text-sm hover:bg-blue-400 disabled:opacity-50"
              >
                {publishing ? "Publishing..." : "📢 Publish"}
              </button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-400 bg-slate-800/60">
                <tr>
                  <th className="p-3">Roll #</th>
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Batch</th>
                  <th className="p-3">Score / {selectedExam.totalMarks ?? "—"}</th>
                  <th className="p-3">%</th>
                  <th className="p-3">Grade</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {assignedStudents.map((student) => {
                  const key = `${selectedExam.id}_${student.id}`;
                  const existing = results.find((r) => r.examId === selectedExam.id && r.studentId === student.id);
                  const currentScore = getStudentGrade(student.id);
                  const scoreNum = currentScore !== "" ? Number(currentScore) : null;
                  const total = selectedExam.totalMarks;
                  const pct = scoreNum !== null && total ? ((scoreNum / total) * 100).toFixed(1) : null;
                  const grade = pct !== null ? computeGrade(parseFloat(pct)) : null;
                  return (
                    <tr key={student.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                      <td className="p-3 text-blue-400 font-bold">{student.rollNumber}</td>
                      <td className="p-3 text-slate-100 font-medium">{student.fullName ?? student.user?.name ?? "—"}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs">{student.batch}</span>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          value={currentScore}
                          onChange={(e) => setGradeEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                          placeholder="0"
                          min="0"
                          max={selectedExam.totalMarks ?? undefined}
                          className={`w-20 px-2 py-1.5 rounded-lg text-sm font-bold bg-slate-950 border ${
                            currentScore ? "border-emerald-500/50 text-emerald-400" : "border-slate-700 text-slate-400"
                          }`}
                        />
                      </td>
                      <td className={`p-3 font-bold ${pct ? "text-violet-400" : "text-slate-600"}`}>
                        {pct ? `${pct}%` : "—"}
                      </td>
                      <td className={`p-3 font-bold text-lg ${getGradeColor(grade)}`}>
                        {grade ?? "—"}
                      </td>
                      <td className="p-3">
                        {existing ? (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                            existing.status === "published"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-blue-500/20 text-blue-400"
                          }`}>
                            {existing.status}
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-400">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All Results */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">📊 All Results & Grade Analytics</h2>
        <div className="flex flex-wrap gap-3 mb-4">
          <select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
            <option value="">All Subjects</option>
            {subjects.map((s) => <option key={s!} value={s!}>{s}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="published">Published</option>
          </select>
          <select value={filterPassFail} onChange={(e) => setFilterPassFail(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100">
            <option value="">Pass & Fail</option>
            <option value="pass">Pass only</option>
            <option value="fail">Fail only</option>
          </select>
          <input
            type="text"
            placeholder="Search student..."
            value={searchStudent}
            onChange={(e) => setSearchStudent(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 flex-1 min-w-40"
          />
          <button onClick={() => { setFilterSubject(""); setFilterStatus(""); setFilterPassFail(""); setSearchStudent(""); }} className="px-3 py-2 rounded-lg bg-slate-700 text-slate-300 text-sm hover:bg-slate-600">
            Reset
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          {filteredResults.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              {results.length === 0 ? "No grades entered yet. Select an exam above to start grading." : "No results match filters."}
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-400 bg-slate-800/60">
                <tr>
                  <th className="p-3">Sr</th>
                  <th className="p-3">Exam</th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3 text-center">Score</th>
                  <th className="p-3 text-center">%</th>
                  <th className="p-3 text-center">Grade</th>
                  <th className="p-3 text-center">Result</th>
                  <th className="p-3">Status</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r, idx) => {
                  const pass = (r.percentage ?? 0) >= 40;
                  return (
                    <tr key={r.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                      <td className="p-3 text-slate-500">{idx + 1}</td>
                      <td className="p-3 text-slate-200 font-medium">{r.exam?.title ?? "—"}</td>
                      <td className="p-3 text-slate-200">{r.student?.fullName ?? r.student?.user?.name ?? "—"}</td>
                      <td className="p-3 text-slate-400">{r.exam?.subject ?? "—"}</td>
                      <td className="p-3 text-center text-emerald-400 font-bold">{r.score ?? "—"}/{r.totalMarks ?? r.exam?.totalMarks ?? "—"}</td>
                      <td className="p-3 text-center text-violet-400 font-bold">{r.percentage != null ? `${r.percentage}%` : "—"}</td>
                      <td className={`p-3 text-center font-bold text-lg ${getGradeColor(r.grade)}`}>{r.grade ?? "—"}</td>
                      <td className="p-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${pass ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                          {r.percentage != null ? (pass ? "✓ Pass" : "✗ Fail") : "—"}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${r.status === "published" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-700 text-slate-400"}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <button onClick={() => deleteResult(r.id)} className="text-xs text-red-400 hover:text-red-300">Del</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageShell>
  );
}

function computeGrade(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}
