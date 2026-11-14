"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

type Exam = {
  id: string;
  title: string;
  scheduledDate: string;
  status: "scheduled" | "completed" | "cancelled";
  subject: string | null;
  type: string | null;
  totalMarks: number | null;
  assignedBatch: string | null;
  assignedClassroom: string | null;
  assignedStudentIds: string[] | null;
  teacherId: string | null;
  description: string | null;
  teacher?: { fullName: string | null; user?: { name: string } } | null;
  createdAt: string;
};

type Student = {
  id: string;
  fullName: string | null;
  rollNumber: string;
  batch: string;
  classroom: string | null;
  user?: { name: string };
};

const EXAM_TYPES = ["Quiz", "Mid-term", "Final", "Assignment", "Practical", "Other"];
const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  completed: "bg-green-500/20 text-green-400 border-green-500/30",
  cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
};

const EMPTY_FORM = {
  title: "",
  scheduledDate: "",
  status: "scheduled",
  subject: "",
  type: "",
  totalMarks: "",
  assignedBatch: "",
  assignedClassroom: "",
  description: "",
};

export default function AdminExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [examsRes, studentsRes] = await Promise.all([
        apiClient.get("/exams"),
        apiClient.get("/students"),
      ]);
      setExams(examsRes.data);
      setStudents(studentsRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, []);

  function getExamStatusLabel(exam: Exam) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const examDate = new Date(exam.scheduledDate);
    examDate.setHours(0, 0, 0, 0);
    if (exam.status === "cancelled") return "cancelled";
    if (examDate > today) return "scheduled";
    if (exam.status === "completed") return "completed";
    return "scheduled";
  }

  function getAssignedCount(exam: Exam): number {
    let count = 0;
    const assigned = new Set<string>();
    if (exam.assignedStudentIds?.length) exam.assignedStudentIds.forEach((id) => assigned.add(id));
    if (exam.assignedBatch) students.filter((s) => s.batch === exam.assignedBatch).forEach((s) => assigned.add(s.id));
    if (exam.assignedClassroom) students.filter((s) => s.classroom === exam.assignedClassroom).forEach((s) => assigned.add(s.id));
    return assigned.size;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        totalMarks: form.totalMarks ? Number(form.totalMarks) : undefined,
        assignedBatch: form.assignedBatch || undefined,
        assignedClassroom: form.assignedClassroom || undefined,
        subject: form.subject || undefined,
        type: form.type || undefined,
        description: form.description || undefined,
      };
      if (editingId) {
        await apiClient.put(`/exams/${editingId}`, payload);
      } else {
        await apiClient.post("/exams", payload);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      await loadData();
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  function startEdit(exam: Exam) {
    setForm({
      title: exam.title,
      scheduledDate: exam.scheduledDate,
      status: exam.status,
      subject: exam.subject ?? "",
      type: exam.type ?? "",
      totalMarks: exam.totalMarks?.toString() ?? "",
      assignedBatch: exam.assignedBatch ?? "",
      assignedClassroom: exam.assignedClassroom ?? "",
      description: exam.description ?? "",
    });
    setEditingId(exam.id);
    setShowForm(true);
  }

  async function deleteExam(id: string) {
    if (!confirm("Delete this exam?")) return;
    try {
      await apiClient.delete(`/exams/${id}`);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  }

  const batches = [...new Set(students.map((s) => s.batch).filter(Boolean))].sort();
  const classrooms = [...new Set(students.map((s) => s.classroom).filter(Boolean))] as string[];
  const subjects = [...new Set(exams.map((e) => e.subject).filter(Boolean))] as string[];

  const filtered = exams.filter((e) => {
    if (filterStatus && getExamStatusLabel(e) !== filterStatus) return false;
    if (filterSubject && e.subject !== filterSubject) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return e.title.toLowerCase().includes(q) || (e.subject?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });

  if (loading) {
    return (
      <PageShell title="Exams" subtitle="Manage exams, schedules, and assignments.">
        <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Exams" subtitle="Manage exams, schedules, and assignments.">
      {/* Action bar */}
      <div className="flex flex-wrap gap-3 items-center">
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(EMPTY_FORM); }}
          className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition-colors text-sm"
        >
          {showForm ? "✕ Cancel" : "+ Add Exam"}
        </button>
        <input
          type="text"
          placeholder="Search exams..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 flex-1 min-w-40"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-slate-100"
        >
          <option value="">All Status</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-slate-100"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => <option key={s!} value={s!}>{s}</option>)}
        </select>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">{editingId ? "Edit Exam" : "New Exam"}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="text-xs text-slate-400 block mb-1">Exam Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Mid-Term Mathematics"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Date *</label>
              <input
                required
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Subject</label>
              <input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Mathematics"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="">Select type</option>
                {EXAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Total Marks</label>
              <input
                type="number"
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                placeholder="100"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Assign to Batch</label>
              <select
                value={form.assignedBatch}
                onChange={(e) => setForm({ ...form, assignedBatch: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="">All / None</option>
                {batches.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Assign to Class</label>
              <select
                value={form.assignedClassroom}
                onChange={(e) => setForm({ ...form, assignedClassroom: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="">All / None</option>
                {classrooms.map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <label className="text-xs text-slate-400 block mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description or instructions..."
                rows={2}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm resize-none"
              />
            </div>
            <div className="lg:col-span-3 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Update Exam" : "Create Exam"}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditingId(null); setForm(EMPTY_FORM); }}
                className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {["All", "scheduled", "completed", "cancelled"].map((s) => {
          const count = s === "All" ? exams.length : exams.filter((e) => getExamStatusLabel(e) === s).length;
          return (
            <div key={s} className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-white">{count}</div>
              <div className="text-xs text-slate-400 mt-1 capitalize">{s === "All" ? "Total Exams" : s}</div>
            </div>
          );
        })}
      </div>

      {/* Exam Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-500 border border-slate-800 rounded-xl">
          No exams found. {exams.length === 0 ? "Create your first exam." : "Try adjusting filters."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((exam) => {
            const statusLabel = getExamStatusLabel(exam);
            const assignedCount = getAssignedCount(exam);
            return (
              <div
                key={exam.id}
                className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all cursor-pointer"
                onClick={() => setSelectedExam(exam)}
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-slate-100 font-semibold text-sm leading-tight flex-1 mr-2">{exam.title}</h3>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full border text-xs font-bold capitalize ${STATUS_COLORS[statusLabel]}`}>
                    {statusLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <div><span className="text-slate-500">Date:</span> <span className="text-slate-300">{exam.scheduledDate}</span></div>
                  {exam.subject && <div><span className="text-slate-500">Subject:</span> <span className="text-slate-300">{exam.subject}</span></div>}
                  {exam.type && <div><span className="text-slate-500">Type:</span> <span className="text-slate-300">{exam.type}</span></div>}
                  {exam.totalMarks && <div><span className="text-slate-500">Marks:</span> <span className="text-emerald-400 font-bold">{exam.totalMarks}</span></div>}
                  {assignedCount > 0 && <div className="col-span-2"><span className="text-slate-500">Students:</span> <span className="text-blue-400">{assignedCount} assigned</span></div>}
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={(e) => { e.stopPropagation(); startEdit(exam); setShowForm(true); }}
                    className="flex-1 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 text-xs font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteExam(exam.id); }}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Exam Detail Modal */}
      {selectedExam && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setSelectedExam(null)}>
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-white">{selectedExam.title}</h2>
              <span className={`px-2 py-0.5 rounded-full border text-xs font-bold capitalize ${STATUS_COLORS[getExamStatusLabel(selectedExam)]}`}>
                {getExamStatusLabel(selectedExam)}
              </span>
            </div>
            <div className="space-y-3 text-sm">
              <Row label="Date" value={selectedExam.scheduledDate} />
              <Row label="Subject" value={selectedExam.subject} />
              <Row label="Type" value={selectedExam.type} />
              <Row label="Total Marks" value={selectedExam.totalMarks?.toString()} />
              <Row label="Assigned Batch" value={selectedExam.assignedBatch} />
              <Row label="Assigned Class" value={selectedExam.assignedClassroom} />
              {selectedExam.description && <Row label="Description" value={selectedExam.description} />}
            </div>
            <button
              onClick={() => setSelectedExam(null)}
              className="mt-5 w-full py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </PageShell>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between">
      <span className="text-slate-400">{label}</span>
      <span className="text-slate-100 font-medium">{value}</span>
    </div>
  );
}
