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
  UserCheck,
  UserX,
  Award,
  X,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = "sm" }: { image?: string | null; name: string; size?: "sm" | "lg" }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = size === "lg" ? "w-16 h-16 text-lg" : "w-9 h-9 text-xs";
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
        className={`${sz} rounded-full object-cover border border-slate-200 flex-shrink-0`}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }
  return (
    <div
      className={`${sz} rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xs flex items-center justify-center flex-shrink-0 text-white font-bold`}
    >
      {initials || "?"}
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

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

const INIT = {
  fullName: "",
  academyEmail: "",
  password: "",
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

  // Dynamic sibling search
  const [sibSearch, setSibSearch] = useState("");
  const [sibResults, setSibResults] = useState<SiblingOption[]>([]);
  const [sibLoading, setSibLoading] = useState(false);
  const sibTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    if (sibTimer.current) clearTimeout(sibTimer.current);
    sibTimer.current = setTimeout(() => {
      searchSiblings(sibSearch);
    }, 300);
    return () => {
      if (sibTimer.current) clearTimeout(sibTimer.current);
    };
  }, [sibSearch, searchSiblings]);

  const active = useMemo(
    () => students.filter((s) => s.enrollmentStatus === "Active"),
    [students]
  );
  const dropped = useMemo(
    () => students.filter((s) => s.enrollmentStatus === "Dropped"),
    [students]
  );
  const graduated = useMemo(
    () => students.filter((s) => s.enrollmentStatus === "Graduated"),
    [students]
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
    const base =
      filter.status === "active"
        ? active
        : filter.status === "dropped"
        ? dropped
        : filter.status === "graduated"
        ? graduated
        : students;
    return base
      .filter((s) => !filter.batch || s.batch === filter.batch)
      .filter((s) => !filter.classroom || s.classroom === filter.classroom)
      .filter((s) => {
        if (!filter.search) return true;
        const q = filter.search.toLowerCase();
        return (
          (s.fullName || "").toLowerCase().includes(q) ||
          (s.user?.email || "").toLowerCase().includes(q) ||
          (s.rollNumber || "").toLowerCase().includes(q) ||
          (s.nationalId || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (filter.sort === "newest")
          return (b.admissionDate || "").localeCompare(a.admissionDate || "");
        if (filter.sort === "oldest")
          return (a.admissionDate || "").localeCompare(b.admissionDate || "");
        return (a.fullName || "").localeCompare(b.fullName || "");
      });
  }, [active, dropped, graduated, filter, students]);

  const toOpt = (v: unknown) => (typeof v === "string" ? v.trim() || undefined : v);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(form.monthlyFee);
    if (fee < 0) {
      alert("Monthly fee cannot be negative.");
      return;
    }
    const payload: Record<string, unknown> = {
      fullName: form.fullName.trim(),
      ...(!editingId
        ? {
            academyEmail: form.academyEmail.trim().toLowerCase(),
            password: form.password,
          }
        : {}),
      personalEmail: toOpt(form.personalEmail),
      rollNumber: form.rollNumber.trim(),
      batch: form.batch.trim(),
      classroom: toOpt(form.classroom),
      admissionDate: toOpt(form.admissionDate),
      enrollmentDate: toOpt(form.enrollmentDate),
      enrollmentStatus: form.enrollmentStatus,
      dateOfBirth: toOpt(form.dateOfBirth),
      gender: toOpt(form.gender),
      nationalId: toOpt(form.nationalId),
      phone: toOpt(form.phone),
      guardianName: toOpt(form.guardianName),
      guardianPhone: toOpt(form.guardianPhone),
      address: toOpt(form.address),
      scholarship: toOpt(form.scholarship),
      siblings: form.siblings.length ? form.siblings : undefined,
      image: toOpt(form.image),
      monthlyFee: fee,
      droppedDate: toOpt(form.droppedDate),
      graduationDate: toOpt(form.graduationDate),
    };
    try {
      if (editingId) {
        await apiClient.put(`/students/${editingId}`, payload);
      } else {
        await apiClient.post("/students", payload);
      }
      setForm({ ...INIT });
      setEditingId(null);
      setFormOpen(false);
      await loadData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to save.";
      alert(Array.isArray(msg) ? msg.join("\n") : String(msg));
    }
  };

  const handleEdit = (s: StudentRecord) => {
    setDetailsView(null);
    setEditingId(s.id);
    setForm({
      fullName: s.fullName || s.user?.name || "",
      academyEmail: s.user?.email || "",
      password: "",
      personalEmail: s.personalEmail || "",
      rollNumber: s.rollNumber,
      batch: s.batch,
      classroom: s.classroom || "",
      admissionDate: s.admissionDate || "",
      enrollmentDate: s.enrollmentDate || "",
      enrollmentStatus: s.enrollmentStatus || "Active",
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
      monthlyFee: Number(s.monthlyFee || 0),
      droppedDate: s.droppedDate || "",
      graduationDate: s.graduationDate || "",
    });
    setSibSearch("");
    setSibResults([]);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await apiClient.delete(`/students/${id}`);
    setDetailsView(null);
    setEditingId(null);
    setDeleteConfirm(null);
    await loadData();
  };

  const toggleSibling = (id: string) => {
    setForm((p) => ({
      ...p,
      siblings: p.siblings.includes(id) ? p.siblings.filter((x) => x !== id) : [...p.siblings, id],
    }));
  };

  const pendingFees = (id: string) => fees.filter((f) => f.studentId === id && f.status !== "paid");

  return (
    <PageShell
      title="Students"
      subtitle="Manage student records, enrollment status, siblings, and tuition fees."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Students" }]}
      actions={
        <Button
          onClick={() => {
            setForm({ ...INIT });
            setEditingId(null);
            setSibSearch("");
            setSibResults([]);
            setFormOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add New Student</span>
        </Button>
      }
    >
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="erp-card erp-card-interactive erp-tint-sky p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-sky-500/30 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Total Students</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{students.length}</div>
          </div>
        </div>

        <div className="erp-card erp-card-interactive erp-tint-emerald p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Active</div>
            <div className="text-2xl font-extrabold text-emerald-700">{active.length}</div>
          </div>
        </div>

        <div className="erp-card erp-card-interactive erp-tint-violet p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm shadow-indigo-500/30 flex items-center justify-center flex-shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Graduated</div>
            <div className="text-2xl font-extrabold text-indigo-700">{graduated.length}</div>
          </div>
        </div>

        <div className="erp-card erp-card-interactive erp-tint-rose p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-500/30 flex items-center justify-center flex-shrink-0">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Dropped</div>
            <div className="text-2xl font-extrabold text-rose-700">{dropped.length}</div>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="erp-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Search name, email, ID..."
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            />
          </div>
          <select
            className={inputCls}
            value={filter.batch}
            onChange={(e) => setFilter({ ...filter, batch: e.target.value })}
          >
            <option value="">All batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            className={inputCls}
            value={filter.classroom}
            onChange={(e) => setFilter({ ...filter, classroom: e.target.value })}
          >
            <option value="">All classrooms</option>
            {classrooms.map((r) => (
              <option key={r} value={r}>
                Class {r}
              </option>
            ))}
          </select>
          <select
            className={inputCls}
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="dropped">Dropped</option>
            <option value="graduated">Graduated</option>
          </select>
          <select
            className={inputCls}
            value={filter.sort}
            onChange={(e) => setFilter({ ...filter, sort: e.target.value })}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="alpha">Sort: A–Z</option>
          </select>
        </div>
      </div>

      {/* Students Directory Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2440]">Student Directory</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredList.length} of {students.length} students
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Batch / Class</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Fee/mo</th>
                <th className="py-3.5 px-4">Pending</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    No students match your current filter.
                  </td>
                </tr>
              ) : (
                filteredList.map((s) => {
                  const pend = pendingFees(s.id).length;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <Avatar image={s.image} name={s.fullName || "?"} />
                          <div>
                            <div className="font-semibold text-slate-900">{s.fullName}</div>
                            <div className="text-xs text-slate-400 font-mono">
                              Roll: {s.rollNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs">{s.user?.email}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {s.batch}
                          </span>
                          {s.classroom && (
                            <span className="text-slate-400">Class {s.classroom}</span>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                            s.enrollmentStatus === "Active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : s.enrollmentStatus === "Dropped"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {s.enrollmentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        Rs. {Number(s.monthlyFee || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        {pend > 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                            {pend} pending
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-bold text-xs">✓ Clear</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailsView(s)}
                            title="View details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F2440] hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(s)}
                            title="Edit student"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(s.id)}
                            title="Delete student"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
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

      {/* Add/Edit Student Modal (All Original Fields Preserved) */}
      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
        }}
        title={editingId ? "Edit Student" : "Add New Student"}
      >
        <form onSubmit={handleSubmit} className="grid gap-3.5 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Full Name *</label>
            <input
              className={inputCls}
              placeholder="Full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Academy Email (login) *{editingId ? " (Locked)" : ""}
            </label>
            <input
              type="email"
              className={`${inputCls} ${editingId ? "opacity-60 cursor-not-allowed bg-slate-100" : ""}`}
              placeholder="Academy email (login)"
              value={form.academyEmail}
              onChange={(e) => setForm({ ...form, academyEmail: e.target.value })}
              disabled={!!editingId}
              required
            />
          </div>
          {!editingId && (
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Login Password (min 6 chars) *
              </label>
              <input
                type="password"
                minLength={6}
                className={inputCls}
                placeholder="Set specific login password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Personal Email
            </label>
            <input
              className={inputCls}
              placeholder="Personal email"
              value={form.personalEmail}
              onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">National ID</label>
            <input
              className={inputCls}
              placeholder="National ID"
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Phone</label>
            <input
              className={inputCls}
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Guardian Name</label>
            <input
              className={inputCls}
              placeholder="Guardian name"
              value={form.guardianName}
              onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Guardian Phone
            </label>
            <input
              className={inputCls}
              placeholder="Guardian phone"
              value={form.guardianPhone}
              onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Address</label>
            <input
              className={inputCls}
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Roll Number *</label>
            <input
              className={inputCls}
              placeholder="Roll number"
              value={form.rollNumber}
              onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Batch *</label>
            <input
              className={inputCls}
              placeholder="Batch"
              value={form.batch}
              onChange={(e) => setForm({ ...form, batch: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Classroom</label>
            <input
              className={inputCls}
              placeholder="Classroom"
              value={form.classroom}
              onChange={(e) => setForm({ ...form, classroom: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Date of Birth</label>
            <input
              className={inputCls}
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Admission Date
            </label>
            <input
              className={inputCls}
              type="date"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Enrollment Date
            </label>
            <input
              className={inputCls}
              type="date"
              value={form.enrollmentDate}
              onChange={(e) => setForm({ ...form, enrollmentDate: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Gender</label>
            <select
              className={inputCls}
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="">Select gender</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Status</label>
            <select
              className={inputCls}
              value={form.enrollmentStatus}
              onChange={(e) => setForm({ ...form, enrollmentStatus: e.target.value })}
            >
              <option>Active</option>
              <option>Dropped</option>
              <option>Graduated</option>
            </select>
          </div>
          {form.enrollmentStatus === "Dropped" && (
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Dropped Date
              </label>
              <input
                className={inputCls}
                type="date"
                value={form.droppedDate}
                onChange={(e) => setForm({ ...form, droppedDate: e.target.value })}
              />
            </div>
          )}
          {form.enrollmentStatus === "Graduated" && (
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Graduation Date
              </label>
              <input
                className={inputCls}
                type="date"
                value={form.graduationDate}
                onChange={(e) => setForm({ ...form, graduationDate: e.target.value })}
              />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Scholarship / Discount
            </label>
            <input
              className={inputCls}
              placeholder="Scholarship / discount"
              value={form.scholarship}
              onChange={(e) => setForm({ ...form, scholarship: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Monthly Fee (Rs.)
            </label>
            <input
              className={inputCls}
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 4000"
              value={form.monthlyFee === 0 ? "" : form.monthlyFee}
              onChange={(e) => {
                const raw = e.target.value;
                setForm({
                  ...form,
                  monthlyFee: raw === "" ? "" : Math.max(0, parseInt(raw, 10) || 0),
                });
              }}
            />
          </div>

          <div className="md:col-span-2">
            <ImageUpload value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          </div>

          {/* Dynamic Sibling Search */}
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Siblings (search by name)
            </label>
            <input
              className={inputCls}
              placeholder="Type a name to search..."
              value={sibSearch}
              onChange={(e) => setSibSearch(e.target.value)}
            />
            {sibLoading && <p className="text-xs text-slate-400 mt-1">Searching...</p>}
            {sibResults.length > 0 && (
              <div className="mt-1.5 border border-slate-200 rounded-xl bg-white max-h-36 overflow-y-auto shadow-sm">
                {sibResults.map((s) => (
                  <label
                    key={s.id}
                    className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 ${
                      form.siblings.includes(s.id)
                        ? "bg-emerald-50 text-emerald-800 font-semibold"
                        : "text-slate-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.siblings.includes(s.id)}
                      onChange={() => toggleSibling(s.id)}
                      className="accent-emerald-600"
                    />
                    <span>{s.fullName}</span>
                    <span className="text-slate-400">({s.rollNumber})</span>
                  </label>
                ))}
              </div>
            )}
            {form.siblings.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.siblings.map((id) => {
                  const s = students.find((x) => x.id === id);
                  return s ? (
                    <span
                      key={id}
                      className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 font-medium"
                    >
                      {s.fullName}
                      <button
                        type="button"
                        className="text-rose-500 hover:text-rose-700"
                        onClick={() => toggleSibling(id)}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex gap-2.5 justify-end pt-4 border-t border-slate-100 mt-2">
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
            <Button type="submit">{editingId ? "Update Student" : "Save Student"}</Button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal (Full Details + Fee Summary) */}
      <Modal
        isOpen={!!detailsView}
        onClose={() => setDetailsView(null)}
        title={detailsView?.fullName || "Student Details"}
      >
        {detailsView && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <Avatar image={detailsView.image} name={detailsView.fullName} size="lg" />
              <div>
                <div className="text-lg font-bold text-[#0F2440]">{detailsView.fullName}</div>
                <div className="text-xs text-slate-500">{detailsView.user?.email}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                      detailsView.enrollmentStatus === "Active"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : detailsView.enrollmentStatus === "Dropped"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                    }`}
                  >
                    {detailsView.enrollmentStatus}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    Roll: {detailsView.rollNumber}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              {[
                ["Batch", detailsView.batch],
                ["Classroom", detailsView.classroom || "—"],
                ["Monthly Fee", `Rs. ${Number(detailsView.monthlyFee || 0).toLocaleString()}`],
                ["Phone", detailsView.phone || "—"],
                ["Personal Email", detailsView.personalEmail || "—"],
                ["Guardian", detailsView.guardianName || "—"],
                ["Guardian Phone", detailsView.guardianPhone || "—"],
                ["Date of Birth", detailsView.dateOfBirth || "—"],
                ["Gender", detailsView.gender || "—"],
                ["National ID", detailsView.nationalId || "—"],
                ["Admission Date", detailsView.admissionDate || "—"],
                ["Address", detailsView.address || "—"],
              ].map(([label, val]) => (
                <div key={label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase block">
                    {label}
                  </span>
                  <span className="text-slate-800 font-semibold text-sm">{val}</span>
                </div>
              ))}
            </div>

            {/* Fee Summary */}
            {(() => {
              const sf = fees.filter((f) => f.studentId === detailsView.id);
              const due = sf.reduce((s, f) => s + Number(f.amount), 0);
              const paid = sf
                .filter((f) => f.status === "paid")
                .reduce((s, f) => s + Number(f.amount), 0);
              return (
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-[#0F2440] text-sm">
                      Rs. {due.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500">Total Due</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-emerald-700 text-sm">
                      Rs. {paid.toLocaleString()}
                    </div>
                    <div className="text-xs text-emerald-600">Paid</div>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-rose-700 text-sm">
                      Rs. {(due - paid).toLocaleString()}
                    </div>
                    <div className="text-xs text-rose-600">Remaining</div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setDetailsView(null)}>
                Close
              </Button>
              <Button onClick={() => handleEdit(detailsView)}>Edit Student</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Confirm Deletion"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete this student record? This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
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
      </Modal>
    </PageShell>
  );
}
