"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  FileText,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Users,
} from "lucide-react";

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

const STATUS_BADGE: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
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

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function AdminExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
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

  useEffect(() => {
    loadData();
  }, [loadData]);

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
    const assigned = new Set<string>();
    if (exam.assignedStudentIds?.length) exam.assignedStudentIds.forEach((id) => assigned.add(id));
    if (exam.assignedBatch)
      students.filter((s) => s.batch === exam.assignedBatch).forEach((s) => assigned.add(s.id));
    if (exam.assignedClassroom)
      students
        .filter((s) => s.classroom === exam.assignedClassroom)
        .forEach((s) => assigned.add(s.id));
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
      setShowModal(false);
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
    setShowModal(true);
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

  const scheduledCount = exams.filter((e) => getExamStatusLabel(e) === "scheduled").length;
  const completedCount = exams.filter((e) => getExamStatusLabel(e) === "completed").length;
  const cancelledCount = exams.filter((e) => getExamStatusLabel(e) === "cancelled").length;

  if (loading) {
    return (
      <PageShell title="Exams" subtitle="Manage exams, schedules, and assignments.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Exams"
      subtitle="Manage exams, schedules, total marks, and batch/classroom assignments."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Exams" }]}
      actions={
        <Button
          onClick={() => {
            setForm(EMPTY_FORM);
            setEditingId(null);
            setShowModal(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Exam</span>
        </Button>
      }
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0F2440] flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Exams</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{exams.length}</div>
          </div>
        </div>

        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Scheduled</div>
            <div className="text-2xl font-extrabold text-blue-700">{scheduledCount}</div>
          </div>
        </div>

        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Completed</div>
            <div className="text-2xl font-extrabold text-emerald-700">{completedCount}</div>
          </div>
        </div>

        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Cancelled</div>
            <div className="text-2xl font-extrabold text-rose-700">{cancelledCount}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="erp-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-44">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search exams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className={`${inputCls} !w-auto min-w-[140px]`}
        >
          <option value="">All Status</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className={`${inputCls} !w-auto min-w-[150px]`}
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Exams Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">Exam Schedule</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Showing {filtered.length} of {exams.length} exams
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Exam Title</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Subject & Type</th>
                <th className="py-3.5 px-4">Class / Batch</th>
                <th className="py-3.5 px-4">Total Marks</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    No exams found.
                  </td>
                </tr>
              ) : (
                filtered.map((exam) => {
                  const statusLabel = getExamStatusLabel(exam);
                  const assigned = getAssignedCount(exam);
                  return (
                    <tr key={exam.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{exam.title}</div>
                        {assigned > 0 && (
                          <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <Users className="w-3 h-3" />
                            <span>{assigned} assigned</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs font-medium">
                        {exam.scheduledDate}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">{exam.subject || "—"}</div>
                        <div className="text-xs text-slate-400">{exam.type || "—"}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {exam.assignedClassroom ? `Class ${exam.assignedClassroom}` : ""}
                        {exam.assignedBatch
                          ? `${exam.assignedClassroom ? " • " : ""}${exam.assignedBatch}`
                          : ""}
                        {!exam.assignedClassroom && !exam.assignedBatch ? "All" : ""}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {exam.totalMarks ?? "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold border capitalize ${STATUS_BADGE[statusLabel]}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelectedExam(exam)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F2440] hover:bg-slate-100 transition cursor-pointer"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => startEdit(exam)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                            title="Edit exam"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteExam(exam.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete exam"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Exam Modal (All Original Fields Preserved) */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingId(null);
          setForm(EMPTY_FORM);
        }}
        title={editingId ? "Edit Exam" : "New Exam"}
      >
        <form onSubmit={handleSubmit} className="grid gap-3.5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-600 block mb-1">Exam Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Mid-Term Mathematics"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Date *</label>
            <input
              required
              type="date"
              value={form.scheduledDate}
              onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Subject</label>
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Mathematics"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputCls}
            >
              <option value="">Select type</option>
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Total Marks</label>
            <input
              type="number"
              value={form.totalMarks}
              onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
              placeholder="100"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Assign to Batch
            </label>
            <select
              value={form.assignedBatch}
              onChange={(e) => setForm({ ...form, assignedBatch: e.target.value })}
              className={inputCls}
            >
              <option value="">All / None</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Assign to Class
            </label>
            <select
              value={form.assignedClassroom}
              onChange={(e) => setForm({ ...form, assignedClassroom: e.target.value })}
              className={inputCls}
            >
              <option value="">All / None</option>
              {classrooms.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-600 block mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputCls}
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-600 block mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional description or instructions..."
              rows={2}
              className={`${inputCls} resize-none`}
            />
          </div>
          <div className="md:col-span-2 flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowModal(false);
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Exam" : "Create Exam"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Exam Details Modal */}
      <Modal
        isOpen={!!selectedExam}
        onClose={() => setSelectedExam(null)}
        title={selectedExam?.title || "Exam Details"}
      >
        {selectedExam && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["Date", selectedExam.scheduledDate],
                ["Status", getExamStatusLabel(selectedExam)],
                ["Subject", selectedExam.subject || "—"],
                ["Type", selectedExam.type || "—"],
                ["Total Marks", selectedExam.totalMarks?.toString() || "—"],
                ["Assigned Batch", selectedExam.assignedBatch || "All"],
                ["Assigned Class", selectedExam.assignedClassroom || "All"],
              ].map(([label, val]) => (
                <div key={label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase block">
                    {label}
                  </span>
                  <span className="text-slate-800 font-semibold capitalize">{val}</span>
                </div>
              ))}
            </div>
            {selectedExam.description && (
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-sm">
                <span className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">
                  Description
                </span>
                <p className="text-slate-700">{selectedExam.description}</p>
              </div>
            )}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setSelectedExam(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const ex = selectedExam;
                  setSelectedExam(null);
                  startEdit(ex);
                }}
              >
                Edit Exam
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
