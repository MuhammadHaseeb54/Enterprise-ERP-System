"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Save, Send, Trash2, Search, RotateCcw, ClipboardList, BarChart3 } from "lucide-react";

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

function computeGrade(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

function getGradeBadge(grade: string | null): string {
  if (!grade) return "bg-slate-100 text-slate-400";
  if (grade === "A+" || grade === "A") return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  if (grade === "B") return "bg-blue-50 text-blue-700 border border-blue-200";
  if (grade === "C") return "bg-amber-50 text-amber-700 border border-amber-200";
  if (grade === "D") return "bg-orange-50 text-orange-700 border border-orange-200";
  return "bg-rose-50 text-rose-700 border border-rose-200";
}

const inputCls =
  "px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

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

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getAssignedStudents(exam: Exam): Student[] {
    const assigned = new Set<string>();
    if (exam.assignedStudentIds?.length) exam.assignedStudentIds.forEach((id) => assigned.add(id));
    if (exam.assignedBatch)
      students.filter((s) => s.batch === exam.assignedBatch).forEach((s) => assigned.add(s.id));
    if (exam.assignedClassroom)
      students
        .filter((s) => s.classroom === exam.assignedClassroom)
        .forEach((s) => assigned.add(s.id));

    if (assigned.size === 0) return students;
    return students.filter((s) => assigned.has(s.id));
  }

  function getStudentGrade(studentId: string): string {
    if (!selectedExam) return "";
    const key = `${selectedExam.id}_${studentId}`;
    if (gradeEdits[key] !== undefined) return gradeEdits[key];
    const r = results.find((r) => r.examId === selectedExam.id && r.studentId === studentId);
    return r?.score?.toString() ?? "";
  }

  function showToast(msg: string) {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText =
      "position:fixed;top:20px;right:20px;z-index:9999;background:#0E9F6E;color:white;padding:12px 20px;border-radius:12px;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(15,36,64,0.18)";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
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

  const subjects = [...new Set(exams.map((e) => e.subject).filter(Boolean))];
  const completedExams = exams.filter((e) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ed = new Date(e.scheduledDate);
    ed.setHours(0, 0, 0, 0);
    return ed <= today && e.status !== "cancelled";
  });

  function getExamGradedCount(exam: Exam): number {
    const assigned = getAssignedStudents(exam);
    return assigned.filter((s) =>
      results.some((r) => r.examId === exam.id && r.studentId === s.id)
    ).length;
  }

  function getExamStatus(exam: Exam) {
    const assigned = getAssignedStudents(exam);
    if (assigned.length === 0) return { label: "No Students", cls: "text-slate-400" };
    const graded = getExamGradedCount(exam);
    if (graded === 0) return { label: "Not Started", cls: "text-rose-600" };
    if (graded < assigned.length)
      return { label: `${graded}/${assigned.length} Graded`, cls: "text-amber-600" };
    const allPublished = results
      .filter((r) => r.examId === exam.id)
      .every((r) => r.status === "published");
    if (allPublished) return { label: "Published", cls: "text-emerald-600" };
    return { label: "Graded", cls: "text-blue-600" };
  }

  const assignedStudents = selectedExam ? getAssignedStudents(selectedExam) : [];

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
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Results"
      subtitle="Enter student scores, publish results, and monitor grade analytics."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Results" }]}
    >
      {/* Exam Selection */}
      <div className="erp-card p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#0F2440] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-emerald-600" />
            <span>Select Exam for Grade Entry</span>
          </h2>
          <span className="text-xs font-semibold text-slate-400">
            {completedExams.length} Available
          </span>
        </div>

        {completedExams.length === 0 ? (
          <div className="text-slate-400 text-sm py-8 text-center">
            No completed exams yet. Schedule and conduct exams first.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            {completedExams.map((exam) => {
              const status = getExamStatus(exam);
              const isSelected = selectedExam?.id === exam.id;
              return (
                <div
                  key={exam.id}
                  onClick={() => {
                    setSelectedExam(exam);
                    setGradeEdits({});
                  }}
                  className={`rounded-xl border-2 p-4 cursor-pointer transition-all ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-50/70 shadow-xs"
                      : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <div className="text-sm font-bold text-[#0F2440] truncate">{exam.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{exam.scheduledDate}</div>
                  {exam.subject && <div className="text-xs text-slate-500">{exam.subject}</div>}
                  <div className={`text-xs font-bold mt-2 ${status.cls}`}>{status.label}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grade Entry Table */}
      {selectedExam && (
        <div className="erp-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#0F2440]">
                Enter Grades: {selectedExam.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Subject: {selectedExam.subject ?? "—"} | Total Marks:{" "}
                {selectedExam.totalMarks ?? "—"} | Students: {assignedStudents.length}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={saveGrades} disabled={saving}>
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving..." : "Save Grades"}</span>
              </Button>
              <Button
                variant="navy"
                onClick={() => publishResults(selectedExam.id)}
                disabled={publishing}
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span>{publishing ? "Publishing..." : "Publish"}</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Roll #</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Score / {selectedExam.totalMarks ?? "—"}</th>
                  <th className="py-3 px-4">%</th>
                  <th className="py-3 px-4">Grade</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignedStudents.map((student) => {
                  const key = `${selectedExam.id}_${student.id}`;
                  const existing = results.find(
                    (r) => r.examId === selectedExam.id && r.studentId === student.id
                  );
                  const currentScore = getStudentGrade(student.id);
                  const scoreNum = currentScore !== "" ? Number(currentScore) : null;
                  const total = selectedExam.totalMarks;
                  const pct =
                    scoreNum !== null && total ? ((scoreNum / total) * 100).toFixed(1) : null;
                  const grade = pct !== null ? computeGrade(parseFloat(pct)) : null;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-[#0F2440] font-mono font-bold text-xs">
                        {student.rollNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-900 font-semibold">
                        {student.fullName ?? student.user?.name ?? "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                          {student.batch}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          value={currentScore}
                          onChange={(e) =>
                            setGradeEdits((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="0"
                          min="0"
                          max={selectedExam.totalMarks ?? undefined}
                          className="w-24 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-50 border border-slate-200 text-[#0F2440] focus:bg-white focus:outline-none focus:border-emerald-500"
                        />
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700">
                        {pct ? `${pct}%` : "—"}
                      </td>
                      <td className="py-3 px-4">
                        {grade ? (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getGradeBadge(
                              grade
                            )}`}
                          >
                            {grade}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {existing ? (
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                              existing.status === "published"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            {existing.status}
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                            Pending
                          </span>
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

      {/* All Results & Analytics */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#0F2440] flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <span>All Results & Grade Analytics</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className={inputCls}
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s!} value={s!}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className={inputCls}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="published">Published</option>
            </select>
            <select
              value={filterPassFail}
              onChange={(e) => setFilterPassFail(e.target.value)}
              className={inputCls}
            >
              <option value="">Pass & Fail</option>
              <option value="pass">Pass only</option>
              <option value="fail">Fail only</option>
            </select>
            <div className="relative flex-1 min-w-44">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search student..."
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                className={`${inputCls} w-full pl-9`}
              />
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setFilterSubject("");
                setFilterStatus("");
                setFilterPassFail("");
                setSearchStudent("");
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredResults.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              {results.length === 0
                ? "No grades entered yet. Select an exam above to start grading."
                : "No results match filters."}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4">Sr</th>
                  <th className="py-3.5 px-4">Exam</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4 text-center">Score</th>
                  <th className="py-3.5 px-4 text-center">%</th>
                  <th className="py-3.5 px-4 text-center">Grade</th>
                  <th className="py-3.5 px-4 text-center">Result</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResults.map((r, idx) => {
                  const pass = (r.percentage ?? 0) >= 40;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-slate-400 text-xs font-semibold">{idx + 1}</td>
                      <td className="py-3 px-4 text-slate-900 font-semibold">
                        {r.exam?.title ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {r.student?.fullName ?? r.student?.user?.name ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {r.exam?.subject ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#0F2440]">
                        {r.score ?? "—"}/{r.totalMarks ?? r.exam?.totalMarks ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">
                        {r.percentage != null ? `${r.percentage}%` : "—"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getGradeBadge(
                            r.grade
                          )}`}
                        >
                          {r.grade ?? "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                            pass
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {r.percentage != null ? (pass ? "✓ Pass" : "✗ Fail") : "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border capitalize ${
                            r.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          onClick={() => deleteResult(r.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete result"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
