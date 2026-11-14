"use client";

import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = 8 }: { image?: string | null; name: string; size?: number }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = `w-${size} h-${size}`;
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  if (src) {
    return <img src={src} alt={name} className={`${sz} rounded-full object-cover border border-slate-700 flex-shrink-0`} onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />;
  }
  return (
    <div className={`${sz} rounded-full bg-emerald-700/40 border border-emerald-600/30 flex items-center justify-center flex-shrink-0 text-emerald-300 font-bold text-xs`}>
      {initials || "?"}
    </div>
  );
}

type StudentRecord = {
  id: string; fullName: string; rollNumber: string; batch: string;
  classroom: string | null; enrollmentStatus: "Active" | "Dropped" | "Graduated";
  admissionDate: string | null; enrollmentDate: string | null; droppedDate: string | null;
  graduationDate: string | null; dateOfBirth: string | null; personalEmail: string | null;
  phone: string | null; guardianName: string | null; guardianPhone: string | null;
  address: string | null; gender: string | null; nationalId: string | null;
  scholarship: string | null; siblings: string[] | null; image: string | null;
  monthlyFee: number; user?: { name: string; email: string };
};
type FeeRecord = { id: string; studentId: string; amount: number; dueDate: string; paidDate: string | null; status: "pending" | "paid" | "overdue"; };
type SiblingOption = { id: string; fullName: string; rollNumber: string; };

const cls = "px-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-slate-100 text-sm w-full";
const INIT = {
  fullName: "", academyEmail: "", personalEmail: "", rollNumber: "", batch: "",
  classroom: "", admissionDate: "", enrollmentDate: "", enrollmentStatus: "Active",
  dateOfBirth: "", gender: "", nationalId: "", phone: "", guardianName: "",
  guardianPhone: "", address: "", scholarship: "", siblings: [] as string[],
  image: "", monthlyFee: "" as string | number, droppedDate: "", graduationDate: "",
};

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [form, setForm] = useState({ ...INIT });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailsView, setDetailsView] = useState<StudentRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [filter, setFilter] = useState({ batch: "", classroom: "", status: "all", sort: "newest", search: "" });

  // Sibling search
  const [sibSearch, setSibSearch] = useState("");
  const [sibResults, setSibResults] = useState<SiblingOption[]>([]);
  const [sibLoading, setSibLoading] = useState(false);
  const sibTimer = useRef<NodeJS.Timeout | null>(null);

  const loadData = async () => {
    const [sRes, fRes] = await Promise.all([apiClient.get("/students"), apiClient.get("/fees")]);
    setStudents(sRes.data); setFees(fRes.data);
  };
  useEffect(() => { loadData(); }, []);

  // Dynamic sibling search
  const searchSiblings = useCallback(async (q: string) => {
    if (!q.trim()) { setSibResults([]); return; }
    setSibLoading(true);
    try {
      const { data } = await apiClient.get(`/students/search?query=${encodeURIComponent(q)}&limit=10`);
      const items: SiblingOption[] = (data.items ?? data).filter((s: any) => s.id !== editingId).map((s: any) => ({ id: s.id, fullName: s.fullName ?? s.user?.name ?? "", rollNumber: s.rollNumber }));
      setSibResults(items);
    } catch { setSibResults([]); }
    setSibLoading(false);
  }, [editingId]);

  useEffect(() => {
    if (sibTimer.current) clearTimeout(sibTimer.current);
    sibTimer.current = setTimeout(() => searchSiblings(sibSearch), 300);
    return () => { if (sibTimer.current) clearTimeout(sibTimer.current); };
  }, [sibSearch, searchSiblings]);

  const active = students.filter(s => s.enrollmentStatus === "Active");
  const dropped = students.filter(s => s.enrollmentStatus === "Dropped");
  const graduated = students.filter(s => s.enrollmentStatus === "Graduated");
  const batches = useMemo(() => Array.from(new Set(students.map(s => s.batch).filter(Boolean))), [students]);
  const classrooms = useMemo(() => Array.from(new Set(students.map(s => s.classroom).filter(Boolean))) as string[], [students]);

  const filteredList = useMemo(() => {
    const base = filter.status === "active" ? active : filter.status === "dropped" ? dropped : filter.status === "graduated" ? graduated : students;
    const q = filter.search.toLowerCase();
    return base
      .filter(s => !filter.batch || s.batch === filter.batch)
      .filter(s => !filter.classroom || s.classroom === filter.classroom)
      .filter(s => !q || s.fullName.toLowerCase().includes(q) || (s.user?.email || "").toLowerCase().includes(q) || (s.nationalId || "").toLowerCase().includes(q))
      .sort((a, b) => {
        if (filter.sort === "newest") return (b.admissionDate || "").localeCompare(a.admissionDate || "");
        if (filter.sort === "oldest") return (a.admissionDate || "").localeCompare(b.admissionDate || "");
        return a.fullName.localeCompare(b.fullName);
      });
  }, [active, dropped, graduated, filter, students]);

  const toOpt = (v: unknown) => typeof v === "string" ? (v.trim() || undefined) : v;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(form.monthlyFee);
    if (fee < 0) { alert("Monthly fee cannot be negative."); return; }
    const payload = {
      fullName: form.fullName.trim(), academyEmail: form.academyEmail.trim(),
      personalEmail: toOpt(form.personalEmail), rollNumber: form.rollNumber.trim(),
      batch: form.batch.trim(), classroom: toOpt(form.classroom),
      admissionDate: toOpt(form.admissionDate), enrollmentDate: toOpt(form.enrollmentDate),
      enrollmentStatus: form.enrollmentStatus, dateOfBirth: toOpt(form.dateOfBirth),
      gender: toOpt(form.gender), nationalId: toOpt(form.nationalId),
      phone: toOpt(form.phone), guardianName: toOpt(form.guardianName),
      guardianPhone: toOpt(form.guardianPhone), address: toOpt(form.address),
      scholarship: toOpt(form.scholarship), siblings: form.siblings.length ? form.siblings : undefined,
      image: toOpt(form.image), monthlyFee: fee,
      droppedDate: toOpt(form.droppedDate), graduationDate: toOpt(form.graduationDate),
    };
    try {
      editingId ? await apiClient.put(`/students/${editingId}`, payload) : await apiClient.post("/students", payload);
      setForm({ ...INIT }); setEditingId(null); setFormOpen(false); await loadData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to save.";
      alert(Array.isArray(msg) ? msg.join("\n") : String(msg));
    }
  };

  const handleEdit = (s: StudentRecord) => {
    setDetailsView(null); setEditingId(s.id);
    setForm({ fullName: s.fullName || s.user?.name || "", academyEmail: s.user?.email || "", personalEmail: s.personalEmail || "", rollNumber: s.rollNumber, batch: s.batch, classroom: s.classroom || "", admissionDate: s.admissionDate || "", enrollmentDate: s.enrollmentDate || "", enrollmentStatus: s.enrollmentStatus || "Active", dateOfBirth: s.dateOfBirth || "", gender: s.gender || "", nationalId: s.nationalId || "", phone: s.phone || "", guardianName: s.guardianName || "", guardianPhone: s.guardianPhone || "", address: s.address || "", scholarship: s.scholarship || "", siblings: s.siblings || [], image: s.image || "", monthlyFee: Number(s.monthlyFee || 0), droppedDate: s.droppedDate || "", graduationDate: s.graduationDate || "" });
    setSibSearch(""); setSibResults([]); setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await apiClient.delete(`/students/${id}`);
    setDetailsView(null); setEditingId(null); setDeleteConfirm(null); await loadData();
  };

  const toggleSibling = (id: string) => {
    setForm(p => ({ ...p, siblings: p.siblings.includes(id) ? p.siblings.filter(x => x !== id) : [...p.siblings, id] }));
  };

  const pendingFees = (id: string) => fees.filter(f => f.studentId === id && f.status !== "paid");

  const imgStyle = "w-8 h-8 rounded-full object-cover border border-slate-700 bg-slate-800";

  return (
    <PageShell title="Students" subtitle="Manage student records, status, and enrollment.">
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setForm({ ...INIT }); setEditingId(null); setSibSearch(""); setSibResults([]); setFormOpen(true); }}>Add New Student</Button>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={formOpen} onClose={() => { setFormOpen(false); setEditingId(null); }} title={editingId ? "Edit Student" : "Add New Student"}>
        <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
          <input className={cls} placeholder="Full name *" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required />
          <input className={cls} placeholder="Academy email *" value={form.academyEmail} onChange={e => setForm({ ...form, academyEmail: e.target.value })} required />
          <input className={cls} placeholder="Personal email" value={form.personalEmail} onChange={e => setForm({ ...form, personalEmail: e.target.value })} />
          <input className={cls} placeholder="National ID" value={form.nationalId} onChange={e => setForm({ ...form, nationalId: e.target.value })} />
          <input className={cls} placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <input className={cls} placeholder="Guardian name" value={form.guardianName} onChange={e => setForm({ ...form, guardianName: e.target.value })} />
          <input className={cls} placeholder="Guardian phone" value={form.guardianPhone} onChange={e => setForm({ ...form, guardianPhone: e.target.value })} />
          <input className={cls} placeholder="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          <input className={cls} placeholder="Batch *" value={form.batch} onChange={e => setForm({ ...form, batch: e.target.value })} required />
          <input className={cls} placeholder="Classroom" value={form.classroom} onChange={e => setForm({ ...form, classroom: e.target.value })} />
          <input className={cls} placeholder="Roll number *" value={form.rollNumber} onChange={e => setForm({ ...form, rollNumber: e.target.value })} required />
          {/* Date fields with labels */}
          <div><label className="text-xs text-slate-400 block mb-1">Date of Birth</label><input className={cls} type="date" value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
          <div><label className="text-xs text-slate-400 block mb-1">Admission Date</label><input className={cls} type="date" value={form.admissionDate} onChange={e => setForm({ ...form, admissionDate: e.target.value })} /></div>
          <div><label className="text-xs text-slate-400 block mb-1">Enrollment Date</label><input className={cls} type="date" value={form.enrollmentDate} onChange={e => setForm({ ...form, enrollmentDate: e.target.value })} /></div>
          {/* Gender — same height as other inputs */}
          <div><label className="text-xs text-slate-400 block mb-1">Gender</label>
            <select className={cls} value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
              <option value="">Select gender</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          {/* Enrollment status */}
          <div><label className="text-xs text-slate-400 block mb-1">Status</label>
            <select className={cls} value={form.enrollmentStatus} onChange={e => setForm({ ...form, enrollmentStatus: e.target.value })}>
              <option>Active</option><option>Dropped</option><option>Graduated</option>
            </select>
          </div>
          {/* Conditional date fields */}
          {form.enrollmentStatus === "Dropped" && <div><label className="text-xs text-slate-400 block mb-1">Dropped Date</label><input className={cls} type="date" value={form.droppedDate} onChange={e => setForm({ ...form, droppedDate: e.target.value })} /></div>}
          {form.enrollmentStatus === "Graduated" && <div><label className="text-xs text-slate-400 block mb-1">Graduation Date</label><input className={cls} type="date" value={form.graduationDate} onChange={e => setForm({ ...form, graduationDate: e.target.value })} /></div>}
          <input className={cls} placeholder="Scholarship / discount" value={form.scholarship} onChange={e => setForm({ ...form, scholarship: e.target.value })} />
          {/* Monthly fee — empty by default, no leading zero */}
          <div><label className="text-xs text-slate-400 block mb-1">Monthly Fee (Rs.)</label>
            <input className={cls} type="number" min="0" step="1" placeholder="e.g. 4000"
              value={form.monthlyFee === 0 ? "" : form.monthlyFee}
              onChange={e => {
                const raw = e.target.value;
                setForm({ ...form, monthlyFee: raw === "" ? "" : Math.max(0, parseInt(raw, 10) || 0) });
              }}
            />
          </div>

          {/* Image upload */}
          <div className="md:col-span-2">
            <ImageUpload value={form.image} onChange={url => setForm({ ...form, image: url })} />
          </div>

          {/* Dynamic sibling search */}
          <div className="md:col-span-2">
            <label className="text-xs text-slate-400 block mb-1">Siblings (search by name)</label>
            <input className={cls} placeholder="Type a name to search..." value={sibSearch} onChange={e => setSibSearch(e.target.value)} />
            {sibLoading && <p className="text-xs text-slate-500 mt-1">Searching...</p>}
            {sibResults.length > 0 && (
              <div className="mt-1 border border-slate-700 rounded-md bg-slate-900 max-h-36 overflow-y-auto">
                {sibResults.map(s => (
                  <label key={s.id} className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-slate-800 ${form.siblings.includes(s.id) ? "bg-emerald-500/10 text-emerald-300" : "text-slate-200"}`}>
                    <input type="checkbox" checked={form.siblings.includes(s.id)} onChange={() => toggleSibling(s.id)} />
                    <span>{s.fullName}</span><span className="text-slate-500">({s.rollNumber})</span>
                  </label>
                ))}
              </div>
            )}
            {form.siblings.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {form.siblings.map(id => {
                  const s = students.find(x => x.id === id);
                  return s ? (
                    <span key={id} className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                      {s.fullName}
                      <button type="button" className="text-red-400 ml-1" onClick={() => toggleSibling(id)}>✕</button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex gap-2 justify-end mt-2">
            <Button type="button" variant="secondary" onClick={() => { setFormOpen(false); setEditingId(null); }}>Cancel</Button>
            <Button type="submit">{editingId ? "Update" : "Save"}</Button>
          </div>
        </form>
      </Modal>

      {/* Filters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <input className={cls} placeholder="Search name, email, ID" value={filter.search} onChange={e => setFilter({ ...filter, search: e.target.value })} />
          <select className={cls} value={filter.batch} onChange={e => setFilter({ ...filter, batch: e.target.value })}>
            <option value="">All batches</option>
            {batches.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className={cls} value={filter.classroom} onChange={e => setFilter({ ...filter, classroom: e.target.value })}>
            <option value="">All classrooms</option>
            {classrooms.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select className={cls} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
            <option value="all">All</option><option value="active">Active</option>
            <option value="dropped">Dropped</option><option value="graduated">Graduated</option>
          </select>
          <select className={cls} value={filter.sort} onChange={e => setFilter({ ...filter, sort: e.target.value })}>
            <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="alpha">A-Z</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400"><tr>
            <th className="p-3">Student</th><th className="p-3">Email</th>
            <th className="p-3">Batch</th><th className="p-3">Status</th>
            <th className="p-3">Fee/mo</th><th className="p-3">Pending</th>
            <th className="p-3">Actions</th>
          </tr></thead>
          <tbody>
            {filteredList.map(s => {
              const pend = pendingFees(s.id).length;
              return (
                <tr key={s.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Avatar image={s.image} name={s.fullName || "?"} size={8} />
                      <span className="text-slate-100 font-medium">{s.fullName}</span>
                    </div>
                  </td>
                  <td className="p-3 text-slate-300 text-xs">{s.user?.email}</td>
                  <td className="p-3 text-slate-300">{s.batch}</td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.enrollmentStatus === "Active" ? "bg-emerald-500/20 text-emerald-300" : s.enrollmentStatus === "Dropped" ? "bg-red-500/20 text-red-300" : "bg-blue-500/20 text-blue-300"}`}>{s.enrollmentStatus}</span>
                  </td>
                  <td className="p-3 text-slate-300">Rs.{Number(s.monthlyFee||0).toLocaleString()}</td>
                  <td className="p-3">{pend > 0 ? <span className="text-red-400 font-medium">{pend}</span> : <span className="text-emerald-400">✓</span>}</td>
                  <td className="p-3 flex gap-2">
                    <button className="text-xs text-emerald-300" onClick={() => setDetailsView(s)}>View</button>
                    <button className="text-xs text-sky-300" onClick={() => handleEdit(s)}>Edit</button>
                    <button className="text-xs text-red-400" onClick={() => setDeleteConfirm(s.id)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* View Modal */}
      <Modal isOpen={!!detailsView} onClose={() => setDetailsView(null)} title={detailsView?.fullName || "Details"}>
        {detailsView && (
          <div>
            <div className="flex items-center gap-4 mb-4">
              {detailsView.image ? (
                <img src={detailsView.image} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-slate-700" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-2xl">👤</div>
              )}
              <div>
                <div className="text-white font-semibold">{detailsView.fullName}</div>
                <div className="text-xs text-slate-400">{detailsView.user?.email}</div>
              </div>
            </div>
            <div className="grid gap-2 md:grid-cols-2 text-sm text-slate-200">
              <div><strong>Roll:</strong> {detailsView.rollNumber}</div>
              <div><strong>Batch:</strong> {detailsView.batch}</div>
              <div><strong>Status:</strong> {detailsView.enrollmentStatus}</div>
              <div><strong>Monthly Fee:</strong> Rs.{Number(detailsView.monthlyFee||0).toLocaleString()}</div>
              <div><strong>Phone:</strong> {detailsView.phone||"-"}</div>
              <div><strong>Guardian:</strong> {detailsView.guardianName||"-"}</div>
              <div><strong>DOB:</strong> {detailsView.dateOfBirth||"-"}</div>
              <div><strong>Gender:</strong> {detailsView.gender||"-"}</div>
              <div><strong>Address:</strong> {detailsView.address||"-"}</div>
              <div><strong>Admission:</strong> {detailsView.admissionDate||"-"}</div>
            </div>
            {/* Fee summary */}
            {(() => {
              const sf = fees.filter(f => f.studentId === detailsView.id);
              const due = sf.reduce((s,f) => s+Number(f.amount),0);
              const paid = sf.filter(f=>f.status==="paid").reduce((s,f)=>s+Number(f.amount),0);
              return (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="bg-slate-800/60 rounded-lg p-2 text-center"><div className="font-bold text-slate-100 text-sm">Rs.{due.toLocaleString()}</div><div className="text-xs text-slate-400">Total Due</div></div>
                  <div className="bg-emerald-900/20 rounded-lg p-2 text-center"><div className="font-bold text-emerald-400 text-sm">Rs.{paid.toLocaleString()}</div><div className="text-xs text-slate-400">Paid</div></div>
                  <div className="bg-red-900/20 rounded-lg p-2 text-center"><div className="font-bold text-red-400 text-sm">Rs.{(due-paid).toLocaleString()}</div><div className="text-xs text-slate-400">Remaining</div></div>
                </div>
              );
            })()}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDetailsView(null)}>Close</Button>
              <Button onClick={() => handleEdit(detailsView)}>Edit</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Deletion">
        <p className="text-slate-300">Are you sure you want to delete this student? This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Yes, Delete</Button>
        </div>
      </Modal>
    </PageShell>
  );
}
