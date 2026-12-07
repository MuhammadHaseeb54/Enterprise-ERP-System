"use client";

import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";
import { Search, Plus, Eye, Edit3, Trash2, Users, UserCheck, Clock, UserX } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = "sm" }: { image?: string | null; name: string; size?: "sm" | "lg" }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = size === "lg" ? "w-16 h-16 text-lg" : "w-9 h-9 text-xs";
  const initials = name
    .split(" ")
    .map((w: string) => w[0])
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
      className={`${sz} rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 shadow-xs flex items-center justify-center flex-shrink-0 text-white font-bold`}
    >
      {initials || "?"}
    </div>
  );
}

type TeacherRecord = {
  id: string;
  personalEmail: string | null;
  phone: string | null;
  dob: string | null;
  nationalId: string | null;
  address: string | null;
  subjects: string | null;
  image: string | null;
  joiningDate: string | null;
  contractEndDate: string | null;
  monthlySalary: number;
  status: "Joined" | "Left" | "On Leave";
  assignedClassrooms: string[] | null;
  assignedBatches: string[] | null;
  user?: { name: string; email: string };
};

type StudentRecord = { batch: string; classroom: string | null };

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

const INITIAL_FORM = {
  name: "",
  academyEmail: "",
  password: "",
  personalEmail: "",
  phone: "",
  dob: "",
  nationalId: "",
  address: "",
  subjects: "",
  image: "",
  joiningDate: "",
  contractEndDate: "",
  monthlySalary: "" as string | number,
  status: "Joined",
  assignedClassrooms: [] as string[],
  assignedBatches: [] as string[],
};

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formExpanded, setFormExpanded] = useState(false);
  const [detailsView, setDetailsView] = useState<TeacherRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = async () => {
    const [teachersRes, studentsRes] = await Promise.all([
      apiClient.get("/teachers"),
      apiClient.get("/students"),
    ]);
    setTeachers(teachersRes.data);
    setStudents(studentsRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const classrooms = useMemo(
    () => Array.from(new Set(students.map((s) => s.classroom).filter(Boolean))) as string[],
    [students]
  );
  const batches = useMemo(
    () => Array.from(new Set(students.map((s) => s.batch).filter(Boolean))),
    [students]
  );

  const filteredTeachers = useMemo(() => {
    const searchLower = searchQuery.toLowerCase();
    return teachers
      .filter(
        (teacher) =>
          !searchLower ||
          teacher.user?.name?.toLowerCase().includes(searchLower) ||
          teacher.user?.email?.toLowerCase().includes(searchLower) ||
          (teacher.nationalId || "").toLowerCase().includes(searchLower)
      )
      .sort((a, b) => (a.user?.name || "").localeCompare(b.user?.name || ""));
  }, [teachers, searchQuery]);

  const toOptional = (value: unknown) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    }
    return value;
  };

  const toAmount = (value: string | number) => {
    if (typeof value === "number") return value;
    if (value.trim() === "") return undefined;
    return Number(value);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const monthlySalaryValue = toAmount(form.monthlySalary);
    if (monthlySalaryValue !== undefined && monthlySalaryValue < 0) {
      alert("Monthly salary cannot be negative.");
      return;
    }
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      ...(!editingId
        ? {
            academyEmail: form.academyEmail.trim().toLowerCase(),
            password: form.password,
          }
        : {}),
      personalEmail: toOptional(form.personalEmail),
      phone: toOptional(form.phone),
      dob: toOptional(form.dob),
      nationalId: toOptional(form.nationalId),
      address: toOptional(form.address),
      subjects: toOptional(form.subjects),
      image: toOptional(form.image),
      joiningDate: toOptional(form.joiningDate),
      contractEndDate: toOptional(form.contractEndDate),
      monthlySalary: monthlySalaryValue,
      status: form.status,
      assignedClassrooms: form.assignedClassrooms,
      assignedBatches: form.assignedBatches,
    };

    try {
      if (editingId) {
        await apiClient.put(`/teachers/${editingId}`, payload);
      } else {
        await apiClient.post("/teachers", payload);
      }

      setForm(INITIAL_FORM);
      setEditingId(null);
      setFormExpanded(false);
      await loadData();
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to save teacher. Please check input fields.";
      alert(Array.isArray(message) ? message.join("\n") : String(message));
    }
  };

  const handleEdit = (teacher: TeacherRecord) => {
    setDetailsView(null);
    setEditingId(teacher.id);
    setForm({
      name: teacher.user?.name || "",
      academyEmail: teacher.user?.email || "",
      password: "",
      personalEmail: teacher.personalEmail || "",
      phone: teacher.phone || "",
      dob: teacher.dob || "",
      nationalId: teacher.nationalId || "",
      address: teacher.address || "",
      subjects: teacher.subjects || "",
      image: teacher.image || "",
      joiningDate: teacher.joiningDate || "",
      contractEndDate: teacher.contractEndDate || "",
      monthlySalary:
        teacher.monthlySalary !== undefined && teacher.monthlySalary !== null
          ? String(teacher.monthlySalary)
          : "",
      status: teacher.status || "Joined",
      assignedClassrooms: teacher.assignedClassrooms || [],
      assignedBatches: teacher.assignedBatches || [],
    });
    setFormExpanded(true);
  };

  const handleDelete = async (id: string) => {
    await apiClient.delete(`/teachers/${id}`);
    setEditingId(null);
    setDeleteConfirm(null);
    setDetailsView(null);
    await loadData();
  };

  const toggleClassroom = (classroom: string) => {
    setForm((prev) => ({
      ...prev,
      assignedClassrooms: prev.assignedClassrooms.includes(classroom)
        ? prev.assignedClassrooms.filter((item) => item !== classroom)
        : [...prev.assignedClassrooms, classroom],
    }));
  };

  const toggleBatch = (batch: string) => {
    setForm((prev) => ({
      ...prev,
      assignedBatches: prev.assignedBatches.includes(batch)
        ? prev.assignedBatches.filter((item) => item !== batch)
        : [...prev.assignedBatches, batch],
    }));
  };

  const joinedCount = teachers.filter((t) => t.status === "Joined").length;
  const onLeaveCount = teachers.filter((t) => t.status === "On Leave").length;
  const leftCount = teachers.filter((t) => t.status === "Left").length;

  return (
    <PageShell
      title="Teachers"
      subtitle="Manage staff directory, employment status, salaries, and classroom assignments."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Teachers" }]}
      actions={
        <Button
          onClick={() => {
            setForm(INITIAL_FORM);
            setEditingId(null);
            setFormExpanded(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add New Staff</span>
        </Button>
      }
    >
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="erp-card erp-card-interactive erp-tint-sky p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-sky-500/30 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Total Staff</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{teachers.length}</div>
          </div>
        </div>
        <div className="erp-card erp-card-interactive erp-tint-emerald p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Joined</div>
            <div className="text-2xl font-extrabold text-emerald-700">{joinedCount}</div>
          </div>
        </div>
        <div className="erp-card erp-card-interactive erp-tint-amber p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/30 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">On Leave</div>
            <div className="text-2xl font-extrabold text-amber-700">{onLeaveCount}</div>
          </div>
        </div>
        <div className="erp-card erp-card-interactive erp-tint-rose p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-500/30 flex items-center justify-center flex-shrink-0">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Left</div>
            <div className="text-2xl font-extrabold text-rose-700">{leftCount}</div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="erp-card p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={`${inputCls} pl-10`}
            placeholder="Search by name, email, or National ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Teachers Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2440]">Staff Directory</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredTeachers.length} of {teachers.length} teachers
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Name</th>
                <th className="py-3.5 px-4">Academy Email</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Subjects</th>
                <th className="py-3.5 px-4">Monthly Salary</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    No staff members found.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar image={teacher.image} name={teacher.user?.name || "?"} />
                        <div>
                          <div className="font-semibold text-slate-900">{teacher.user?.name}</div>
                          {teacher.phone && (
                            <div className="text-xs text-slate-400">{teacher.phone}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs">{teacher.user?.email}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                          teacher.status === "Joined"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : teacher.status === "On Leave"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {teacher.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{teacher.subjects || "—"}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      Rs. {Number(teacher.monthlySalary || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setDetailsView(teacher)}
                          title="View details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F2440] hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(teacher)}
                          title="Edit staff"
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(teacher.id)}
                          title="Delete staff"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={formExpanded}
        onClose={() => {
          setFormExpanded(false);
          setEditingId(null);
        }}
        title={editingId ? "Edit Staff" : "Add New Staff"}
      >
        <form onSubmit={handleSubmit} className="grid gap-3.5 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Full Name *</label>
            <input
              className={inputCls}
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
            <label className="text-xs font-semibold text-slate-600 block mb-1">Phone</label>
            <input
              className={inputCls}
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Date of Birth</label>
            <input
              className={inputCls}
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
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
            <label className="text-xs font-semibold text-slate-600 block mb-1">Address</label>
            <input
              className={inputCls}
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Subjects Taught
            </label>
            <input
              className={inputCls}
              placeholder="Subjects taught"
              value={form.subjects}
              onChange={(e) => setForm({ ...form, subjects: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Joining Date *
            </label>
            <input
              className={inputCls}
              type="date"
              value={form.joiningDate}
              onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Contract End Date (optional)
            </label>
            <input
              className={inputCls}
              type="date"
              value={form.contractEndDate}
              onChange={(e) => setForm({ ...form, contractEndDate: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Monthly Salary (Rs.)
            </label>
            <input
              className={inputCls}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={form.monthlySalary}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || Number(value) >= 0) {
                  setForm({ ...form, monthlySalary: value });
                }
              }}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>Joined</option>
              <option>Left</option>
              <option>On Leave</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <ImageUpload value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-slate-600 mb-2">Assign Classrooms</h4>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {classrooms.map((room) => (
                <label
                  key={room}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition ${
                    form.assignedClassrooms.includes(room)
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.assignedClassrooms.includes(room)}
                    onChange={() => toggleClassroom(room)}
                    className="accent-emerald-600"
                  />
                  <span>Class {room}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold text-slate-600 mb-2">Assign Batches</h4>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {batches.map((batch) => (
                <label
                  key={batch}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition ${
                    form.assignedBatches.includes(batch)
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.assignedBatches.includes(batch)}
                    onChange={() => toggleBatch(batch)}
                    className="accent-emerald-600"
                  />
                  <span>{batch}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 flex gap-2.5 justify-end pt-4 border-t border-slate-100 mt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFormExpanded(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editingId ? "Update Staff" : "Add Staff"}</Button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={!!detailsView}
        onClose={() => setDetailsView(null)}
        title={detailsView?.user?.name || "Teacher Details"}
      >
        {detailsView && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <Avatar image={detailsView.image} name={detailsView.user?.name || "?"} size="lg" />
              <div>
                <div className="text-lg font-bold text-[#0F2440]">{detailsView.user?.name}</div>
                <div className="text-xs text-slate-500">{detailsView.user?.email}</div>
                <span
                  className={`inline-block mt-1.5 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                    detailsView.status === "Joined"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : detailsView.status === "On Leave"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {detailsView.status}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              {[
                ["Academy Email", detailsView.user?.email || "—"],
                ["Personal Email", detailsView.personalEmail || "—"],
                ["Phone", detailsView.phone || "—"],
                ["National ID", detailsView.nationalId || "—"],
                ["Date of Birth", detailsView.dob || "—"],
                ["Address", detailsView.address || "—"],
                ["Subjects", detailsView.subjects || "—"],
                ["Joining Date", detailsView.joiningDate || "—"],
                ["Contract End Date", detailsView.contractEndDate || "—"],
                ["Monthly Salary", `Rs. ${Number(detailsView.monthlySalary || 0).toLocaleString()}`],
                ["Classrooms", detailsView.assignedClassrooms?.join(", ") || "—"],
                ["Batches", detailsView.assignedBatches?.join(", ") || "—"],
              ].map(([label, val]) => (
                <div key={label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase block">
                    {label}
                  </span>
                  <span className="text-slate-800 font-semibold text-sm">{val}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setDetailsView(null)}>
                Close
              </Button>
              <Button onClick={() => handleEdit(detailsView)}>Edit Staff</Button>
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
          Are you sure you want to delete this staff member? This action cannot be undone.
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
