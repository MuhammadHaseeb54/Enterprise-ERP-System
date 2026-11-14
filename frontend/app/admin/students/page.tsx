"use client";

import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";
import {
  Search,
  Plus,
  Eye,
  Edit3,
  Trash2,
  GraduationCap,
  Sparkles,
  Phone,
  Mail,
  UserCheck,
  Calendar,
  Wallet,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = 10 }: { image?: string | null; name: string; size?: number }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="w-10 h-10 rounded-full object-cover ring-2 ring-white/10 flex-shrink-0"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }
  return (
    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#5245CC] to-[#818cf8] text-white flex items-center justify-center flex-shrink-0 font-bold text-xs ring-2 ring-white/10 shadow-sm">
      {initials || "ST"}
    </div>
  );
}

type StudentRecord = {
  id: string;
  fullName: string;
  rollNumber: string;
  batch: string;
  classroom: string | null;
  enrollmentStatus: "Active" | "Dropped" | "Graduated";
  admissionDate: string | null;
  enrollmentDate: string | null;
  droppedDate: string | null;
  graduationDate: string | null;
  dateOfBirth: string | null;
  personalEmail: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  gender: string | null;
  nationalId: string | null;
  scholarship: string | null;
  siblings: string[] | null;
  image: string | null;
  monthlyFee: number;
  user?: { name: string; email: string };
};

type FeeRecord = {
  id: string;
  studentId: string;
  amount: number;
  dueDate: string;
  paidDate: string | null;
  status: "pending" | "paid" | "overdue";
};

type SiblingOption = { id: string; fullName: string; rollNumber: string };

const cls =
  "px-3.5 py-2.5 rounded-xl bg-[#1C1E26] border border-white/10 text-white placeholder-neutral-500 text-sm w-full focus:outline-none focus:border-[#E9FFA6]";

const INIT = {
  fullName: "",
  academyEmail: "",
  personalEmail: "",
  rollNumber: "",
  batch: "",
  classroom: "",
  admissionDate: "",
  enrollmentDate: "",
  enrollmentStatus: "Active",
  dateOfBirth: "",
  gender: "",
  nationalId: "",
  phone: "",
  guardianName: "",
  guardianPhone: "",
  address: "",
  scholarship: "",
  siblings: [] as string[],
  image: "",
  monthlyFee: "" as string | number,
  droppedDate: "",
  graduationDate: "",
};

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [form, setForm] = useState({ ...INIT });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailsView, setDetailsView] = useState<StudentRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [filter, setFilter] = useState({
    batch: "",
    classroom: "",
    status: "all",
    sort: "newest",
    search: "",
  });

  const [sibSearch, setSibSearch] = useState("");
  const [sibResults, setSibResults] = useState<SiblingOption[]>([]);
  const [sibLoading, setSibLoading] = useState(false);

  const loadData = async () => {
    const [sRes, fRes] = await Promise.all([apiClient.get("/students"), apiClient.get("/fees")]);
    setStudents(sRes.data);
    setFees(fRes.data);
  };
  useEffect(() => {
    loadData();
  }, []);

  const searchSiblings = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setSibResults([]);
        return;
      }
      setSibLoading(true);
      try {
        const { data } = await apiClient.get(
          `/students/search?query=${encodeURIComponent(q)}&limit=10`
        );
        const items: SiblingOption[] = (data.items ?? data)
          .filter((s: any) => s.id !== editingId)
          .map((s: any) => ({
            id: s.id,
            fullName: s.fullName ?? s.user?.name ?? "",
            rollNumber: s.rollNumber,
          }));
        setSibResults(items);
      } catch {
        setSibResults([]);
      }
      setSibLoading(false);
    },
    [editingId]
  );

  const batches = useMemo(
    () => Array.from(new Set(students.map((s) => s.batch).filter(Boolean))),
    [students]
  );
  const classrooms = useMemo(
    () => Array.from(new Set(students.map((s) => s.classroom).filter(Boolean))) as string[],
    [students]
  );

  const filteredList = useMemo(() => {
    let list = [...students];
    if (filter.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.user?.email.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q)
      );
    }
    if (filter.batch) list = list.filter((s) => s.batch === filter.batch);
    if (filter.classroom) list = list.filter((s) => s.classroom === filter.classroom);
    if (filter.status !== "all") {
      list = list.filter((s) => s.enrollmentStatus.toLowerCase() === filter.status);
    }
    if (filter.sort === "newest") {
      list.sort((a, b) => (b.admissionDate || "").localeCompare(a.admissionDate || ""));
    } else if (filter.sort === "oldest") {
      list.sort((a, b) => (a.admissionDate || "").localeCompare(b.admissionDate || ""));
    } else if (filter.sort === "alpha") {
      list.sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
    return list;
  }, [students, filter]);

  const pendingFees = (studentId: string) =>
    fees.filter((f) => f.studentId === studentId && f.status !== "paid");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      monthlyFee: form.monthlyFee === "" ? 0 : Number(form.monthlyFee),
      dateOfBirth: form.dateOfBirth || null,
      admissionDate: form.admissionDate || null,
      enrollmentDate: form.enrollmentDate || null,
      droppedDate: form.droppedDate || null,
      graduationDate: form.graduationDate || null,
    };
    try {
      if (editingId) {
        await apiClient.put(`/students/${editingId}`, payload);
      } else {
        await apiClient.post("/students", payload);
      }
      setFormOpen(false);
      setEditingId(null);
      setForm({ ...INIT });
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save student");
    }
  };

  const handleEdit = (s: StudentRecord) => {
    setDetailsView(null);
    setEditingId(s.id);
    setForm({
      fullName: s.fullName,
      academyEmail: s.user?.email || "",
      personalEmail: s.personalEmail || "",
      rollNumber: s.rollNumber,
      batch: s.batch,
      classroom: s.classroom || "",
      admissionDate: s.admissionDate || "",
      enrollmentDate: s.enrollmentDate || "",
      enrollmentStatus: s.enrollmentStatus,
      dateOfBirth: s.dateOfBirth || "",
      gender: s.gender || "",
      nationalId: s.nationalId || "",
      phone: s.phone || "",
      guardianName: s.guardianName || "",
      guardianPhone: s.guardianPhone || "",
      address: s.address || "",
      scholarship: s.scholarship || "",
      siblings: s.siblings || [],
      image: s.image || "",
      monthlyFee: s.monthlyFee,
      droppedDate: s.droppedDate || "",
      graduationDate: s.graduationDate || "",
    });
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await apiClient.delete(`/students/${id}`);
    setDeleteConfirm(null);
    await loadData();
  };

  const toggleSibling = (id: string) => {
    setForm((prev) => ({
      ...prev,
      siblings: prev.siblings.includes(id)
        ? prev.siblings.filter((x) => x !== id)
        : [...prev.siblings, id],
    }));
  };

  return (
    <PageShell
      title="Students & Recruitment Archive"
      subtitle="Complete student registry, enrollment status, and billing tracking."
      breadcrumbs={[{ label: "Employees" }, { label: "Recruitment" }, { label: "Student Roster" }]}
      actions={
        <button
          onClick={() => {
            setForm({ ...INIT });
            setEditingId(null);
            setFormOpen(true);
          }}
          className="bg-[#E9FFA6] hover:bg-[#ddf58e] text-[#0D0E12] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm active:scale-95 transition"
        >
          <span>Add Student</span>
          <Plus className="w-4 h-4 stroke-[3]" />
        </button>
      }
    >
      {/* Search & Filter Bar */}
      <div className="rounded-[28px] border border-white/5 bg-[#15161C] p-5 shadow-xl">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className={`${cls} pl-9`}
              placeholder="Search name, email, roll..."
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            />
          </div>

          <select
            className={cls}
            value={filter.batch}
            onChange={(e) => setFilter({ ...filter, batch: e.target.value })}
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                Batch {b}
              </option>
            ))}
          </select>

          <select
            className={cls}
            value={filter.classroom}
            onChange={(e) => setFilter({ ...filter, classroom: e.target.value })}
          >
            <option value="">All Classrooms</option>
            {classrooms.map((r) => (
              <option key={r} value={r}>
                Class {r}
              </option>
            ))}
          </select>

          <select
            className={cls}
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="dropped">Dropped</option>
            <option value="graduated">Graduated</option>
          </select>

          <select
            className={cls}
            value={filter.sort}
            onChange={(e) => setFilter({ ...filter, sort: e.target.value })}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="alpha">Sort: A-Z</option>
          </select>
        </div>
      </div>

      {/* Pure White Card: Student Roster Table (Matching reference aesthetic) */}
      <div className="rounded-[32px] bg-white text-neutral-900 p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-5 border-b border-neutral-100">
          <div>
            <h3 className="text-xl font-bold tracking-tight text-neutral-900">Enrolled Students</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Showing {filteredList.length} of {students.length} total students
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-neutral-400 text-xs font-semibold border-b border-neutral-100">
                <th className="py-3.5 font-normal">Student</th>
                <th className="py-3.5 font-normal">Academy Email</th>
                <th className="py-3.5 font-normal">Batch / Class</th>
                <th className="py-3.5 font-normal">Status</th>
                <th className="py-3.5 font-normal">Monthly Fee</th>
                <th className="py-3.5 font-normal">Pending</th>
                <th className="py-3.5 font-normal text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredList.map((s) => {
                const pend = pendingFees(s.id).length;
                return (
                  <tr key={s.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <Avatar image={s.image} name={s.fullName || "?"} size={10} />
                        <div>
                          <div className="font-semibold text-neutral-900">{s.fullName}</div>
                          <div className="text-xs text-neutral-500 font-mono">
                            Roll: {s.rollNumber}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-neutral-600 text-xs font-medium">{s.user?.email}</td>
                    <td className="py-4 text-neutral-800 font-medium">
                      {s.batch} {s.classroom ? `• Class ${s.classroom}` : ""}
                    </td>
                    <td className="py-4">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          s.enrollmentStatus === "Active"
                            ? "bg-emerald-100 text-emerald-800"
                            : s.enrollmentStatus === "Dropped"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {s.enrollmentStatus}
                      </span>
                    </td>
                    <td className="py-4 font-bold text-neutral-900">
                      {Number(s.monthlyFee || 0).toLocaleString()} ₽
                    </td>
                    <td className="py-4">
                      {pend > 0 ? (
                        <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                          {pend} dues
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-bold text-xs">✓ Cleared</span>
                      )}
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setDetailsView(s)}
                          title="View details"
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-black hover:bg-neutral-100 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(s)}
                          title="Edit student"
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(s.id)}
                          title="Delete student"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
        }}
        title={editingId ? "Edit Student Details" : "Register New Student"}
      >
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2 text-sm">
          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Full Name *</label>
            <input
              className={cls}
              placeholder="Full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Academy Email *</label>
            <input
              className={cls}
              placeholder="student@school.edu"
              value={form.academyEmail}
              onChange={(e) => setForm({ ...form, academyEmail: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Roll Number *</label>
            <input
              className={cls}
              placeholder="e.g. ROLL-2024-001"
              value={form.rollNumber}
              onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Batch *</label>
            <input
              className={cls}
              placeholder="e.g. 2024-A"
              value={form.batch}
              onChange={(e) => setForm({ ...form, batch: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Classroom</label>
            <input
              className={cls}
              placeholder="e.g. Room 101"
              value={form.classroom}
              onChange={(e) => setForm({ ...form, classroom: e.target.value })}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Monthly Tuition (₽)</label>
            <input
              className={cls}
              type="number"
              min="0"
              placeholder="5000"
              value={form.monthlyFee}
              onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Enrollment Status</label>
            <select
              className={cls}
              value={form.enrollmentStatus}
              onChange={(e) => setForm({ ...form, enrollmentStatus: e.target.value as any })}
            >
              <option value="Active">Active</option>
              <option value="Dropped">Dropped</option>
              <option value="Graduated">Graduated</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1">Phone Number</label>
            <input
              className={cls}
              placeholder="+7 ..."
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="md:col-span-2">
            <ImageUpload value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          </div>

          <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="lime">
              {editingId ? "Update Student" : "Save Student"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={!!detailsView}
        onClose={() => setDetailsView(null)}
        title={detailsView?.fullName || "Student Details"}
      >
        {detailsView && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b border-white/10">
              <Avatar image={detailsView.image} name={detailsView.fullName} size={14} />
              <div>
                <h4 className="text-xl font-bold text-white">{detailsView.fullName}</h4>
                <p className="text-xs text-neutral-400">{detailsView.user?.email}</p>
                <div className="mt-2 inline-flex items-center gap-2">
                  <span className="text-xs bg-[#E9FFA6] text-[#0D0E12] font-bold px-2.5 py-0.5 rounded-full">
                    {detailsView.enrollmentStatus}
                  </span>
                  <span className="text-xs text-neutral-400">Roll: {detailsView.rollNumber}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm text-neutral-300">
              <div>
                <span className="text-neutral-500 block text-xs">Batch & Class</span>
                <span className="font-semibold text-white">
                  {detailsView.batch} {detailsView.classroom ? `(Room ${detailsView.classroom})` : ""}
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-xs">Monthly Tuition</span>
                <span className="font-semibold text-white">
                  {Number(detailsView.monthlyFee || 0).toLocaleString()} ₽
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-xs">Phone</span>
                <span>{detailsView.phone || "—"}</span>
              </div>
              <div>
                <span className="text-neutral-500 block text-xs">Guardian Name</span>
                <span>{detailsView.guardianName || "—"}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <Button variant="secondary" onClick={() => setDetailsView(null)}>
                Close
              </Button>
              <Button
                variant="lime"
                onClick={() => {
                  const s = detailsView;
                  setDetailsView(null);
                  handleEdit(s);
                }}
              >
                Edit Student
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Confirm Student Deletion"
      >
        <div className="text-neutral-300 space-y-4">
          <p>
            Are you sure you want to remove this student record? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
              Yes, Delete
            </Button>
          </div>
        </div>
      </Modal>
    </PageShell>
  );
}
