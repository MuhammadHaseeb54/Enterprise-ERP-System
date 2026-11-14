"use client";

import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = 8 }: { image?: string | null; name: string; size?: number }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = `w-${size} h-${size}`;
  const initials = name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
  if (src) return <img src={src} alt={name} className={`${sz} rounded-full object-cover border border-slate-700 flex-shrink-0`} onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />;
  return <div className={`${sz} rounded-full bg-violet-700/40 border border-violet-600/30 flex items-center justify-center flex-shrink-0 text-violet-300 font-bold text-xs`}>{initials || "?"}</div>;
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

const INITIAL_FORM = {
  name: "",
  academyEmail: "",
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
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");

  const loadData = async () => {
    const [teachersRes, studentsRes] = await Promise.all([apiClient.get("/teachers"), apiClient.get("/students")]);
    setTeachers(teachersRes.data);
    setStudents(studentsRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const classrooms = useMemo(
    () => Array.from(new Set(students.map((s) => s.classroom).filter(Boolean))) as string[],
    [students],
  );
  const batches = useMemo(() => Array.from(new Set(students.map((s) => s.batch).filter(Boolean))), [students]);

  const filteredTeachers = useMemo(() => {
    const searchLower = searchQuery.toLowerCase();
    return teachers
      .filter((teacher) =>
        !searchLower ||
        teacher.user?.name?.toLowerCase().includes(searchLower) ||
        teacher.user?.email?.toLowerCase().includes(searchLower) ||
        (teacher.nationalId || "").toLowerCase().includes(searchLower),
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
    const payload = {
      name: form.name.trim(),
      academyEmail: form.academyEmail.trim(),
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
      personalEmail: teacher.personalEmail || "",
      phone: teacher.phone || "",
      dob: teacher.dob || "",
      nationalId: teacher.nationalId || "",
      address: teacher.address || "",
      subjects: teacher.subjects || "",
      image: teacher.image || "",
      joiningDate: teacher.joiningDate || "",
      contractEndDate: teacher.contractEndDate || "",
      monthlySalary: teacher.monthlySalary !== undefined && teacher.monthlySalary !== null ? String(teacher.monthlySalary) : "",
      status: teacher.status || "Joined",
      assignedClassrooms: teacher.assignedClassrooms || [],
      assignedBatches: teacher.assignedBatches || [],
    });
    setImageError("");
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

  const handleImageUpload = async (file: File) => {
    setImageUploading(true);
    setImageError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await apiClient.post("/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({ ...prev, image: data?.url || "" }));
    } catch (error: any) {
      const message = error?.response?.data?.message || "Image upload failed";
      setImageError(String(message));
    } finally {
      setImageUploading(false);
    }
  };

  const handleImageRemove = () => {
    setForm((prev) => ({ ...prev, image: "" }));
    setImageError("");
  };

  return (
    <PageShell title="Teachers" subtitle="Manage staff directory, status, and assignments.">
      <div className="flex justify-end mb-4">
        <Button
          onClick={() => {
            setForm(INITIAL_FORM);
            setEditingId(null);
            setImageError("");
            setFormExpanded(true);
          }}
        >
          Add New Staff
        </Button>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={formExpanded}
        onClose={() => {
          setFormExpanded(false);
          setEditingId(null);
          setImageError("");
        }}
        title={editingId ? "Edit Staff" : "Add New Staff"}
      >
        <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Academy email (login)" value={form.academyEmail} onChange={(e) => setForm({ ...form, academyEmail: e.target.value })} required />
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Personal email" value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} />
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <div>
            <label className="text-xs text-slate-400 block mb-1">Date of Birth</label>
            <input className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">National ID</label>
            <input className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="National ID" value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value })} />
          </div>
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <input className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800" placeholder="Subjects taught" value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} />
          <div>
            <label className="text-xs text-slate-400 block mb-1">Joining Date *</label>
            <input className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800" type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Contract End Date (optional)</label>
            <input className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800" type="date" value={form.contractEndDate} onChange={(e) => setForm({ ...form, contractEndDate: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Monthly Salary (Rs.)</label>
            <input
              className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800"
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
          <div className="md:col-span-2">
            <ImageUpload value={form.image} onChange={url => setForm({ ...form, image: url })} />
          </div>
          <select className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-slate-100 text-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option>Joined</option>
            <option>Left</option>
            <option>On Leave</option>
          </select>

          <div className="md:col-span-2">
            <h4 className="text-sm text-slate-300">Assign Classrooms</h4>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              {classrooms.map((room) => (
                <label key={room} className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs cursor-pointer ${form.assignedClassrooms.includes(room) ? "border-emerald-400/60 bg-emerald-500/10" : "border-slate-800"}`}>
                  <input type="checkbox" checked={form.assignedClassrooms.includes(room)} onChange={() => toggleClassroom(room)} />
                  <span>Class {room}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-sm text-slate-300">Assign Batches</h4>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              {batches.map((batch) => (
                <label key={batch} className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs cursor-pointer ${form.assignedBatches.includes(batch) ? "border-emerald-400/60 bg-emerald-500/10" : "border-slate-800"}`}>
                  <input type="checkbox" checked={form.assignedBatches.includes(batch)} onChange={() => toggleBatch(batch)} />
                  <span>{batch}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 flex gap-2 justify-end mt-4">
            <Button type="button" variant="secondary" onClick={() => { setFormExpanded(false); setEditingId(null); }}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? "Update Staff" : "Add Staff"}</Button>
          </div>
        </form>
      </Modal>

      {/* Search */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <input
          className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800"
          placeholder="Search by name, email, or ID"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Academy Email</th>
              <th className="p-3">Status</th>
              <th className="p-3">Subjects</th>
              <th className="p-3">Monthly Salary</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTeachers.map((teacher) => (
              <tr key={teacher.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Avatar image={teacher.image} name={teacher.user?.name || "?"} size={8} />
                    <span className="text-slate-100 font-medium">{teacher.user?.name}</span>
                  </div>
                </td>
                <td className="p-3 text-slate-300">{teacher.user?.email}</td>
                <td className="p-3 text-slate-300">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${teacher.status === "Joined" ? "bg-emerald-500/20 text-emerald-300" : teacher.status === "On Leave" ? "bg-yellow-500/20 text-yellow-300" : "bg-red-500/20 text-red-300"}`}>
                    {teacher.status}
                  </span>
                </td>
                <td className="p-3 text-slate-300">{teacher.subjects || "-"}</td>
                <td className="p-3 text-slate-300">Rs. {Number(teacher.monthlySalary || 0).toLocaleString()}</td>
                <td className="p-3 flex gap-2">
                  <button className="text-xs text-emerald-300" onClick={() => setDetailsView(teacher)}>View</button>
                  <button className="text-xs text-sky-300" onClick={() => handleEdit(teacher)}>Edit</button>
                  <button className="text-xs text-red-400" onClick={() => setDeleteConfirm(teacher.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View Details Modal */}
      <Modal
        isOpen={!!detailsView}
        onClose={() => setDetailsView(null)}
        title={detailsView?.user?.name || "Teacher Details"}
      >
        {detailsView && (
          <div>
            <div className="grid gap-3 md:grid-cols-2 text-sm text-slate-200">
              <div><strong>Academy Email:</strong> {detailsView.user?.email || "-"}</div>
              <div><strong>Personal Email:</strong> {detailsView.personalEmail || "-"}</div>
              <div><strong>Phone:</strong> {detailsView.phone || "-"}</div>
              <div><strong>National ID:</strong> {detailsView.nationalId || "-"}</div>
              <div><strong>Date of Birth:</strong> {detailsView.dob || "-"}</div>
              <div><strong>Address:</strong> {detailsView.address || "-"}</div>
              <div><strong>Subjects:</strong> {detailsView.subjects || "-"}</div>
              <div><strong>Status:</strong> {detailsView.status}</div>
              <div><strong>Joining Date:</strong> {detailsView.joiningDate || "-"}</div>
              <div><strong>Contract End Date:</strong> {detailsView.contractEndDate || "-"}</div>
              <div><strong>Monthly Salary:</strong> Rs. {Number(detailsView.monthlySalary || 0).toLocaleString()}</div>
              {detailsView.assignedClassrooms?.length ? (
                <div><strong>Classrooms:</strong> {detailsView.assignedClassrooms.join(", ")}</div>
              ) : null}
              {detailsView.assignedBatches?.length ? (
                <div><strong>Batches:</strong> {detailsView.assignedBatches.join(", ")}</div>
              ) : null}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setDetailsView(null)}>Close</Button>
              <Button onClick={() => handleEdit(detailsView)}>Edit</Button>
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
        <div className="text-slate-300">
          <p>Are you sure you want to delete this staff member? This action cannot be undone.</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>
              Yes, Delete
            </Button>
          </div>
        </div>
      </Modal>
    </PageShell>
  );
}
