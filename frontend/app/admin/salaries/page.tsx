"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

function Avatar({ image, name, size = 8 }: { image?: string | null; name: string; size?: number }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = `w-${size} h-${size}`;
  const initials = name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
  if (src) return <img src={src} alt={name} className={`${sz} rounded-full object-cover border border-slate-700 flex-shrink-0`} onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />;
  return <div className={`${sz} rounded-full bg-violet-700/40 border border-violet-600/30 flex items-center justify-center flex-shrink-0 text-violet-300 font-bold text-xs`}>{initials || "?"}</div>;
}

type Teacher = { id: string; monthlySalary: number; image?: string | null; user?: { name: string; email: string }; subjects?: string | null; };
type Salary = { id: string; teacherId: string; amount: number; dueDate: string; paidDate: string | null; status: "pending" | "paid" | "overdue"; createdAt: string; };

const EMPTY = { teacherId: "", amount: "", dueDate: "" };

export default function AdminSalariesPage() {
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [sRes, tRes] = await Promise.all([apiClient.get("/salaries"), apiClient.get("/teachers")]);
      setSalaries(sRes.data); setTeachers(tRes.data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = form.amount === "" ? 0 : Number(form.amount);
    if (amt < 0) { alert("Amount cannot be negative."); return; }
    setSaving(true);
    try {
      await apiClient.post("/salaries", { teacherId: form.teacherId, amount: amt, dueDate: form.dueDate });
      setForm(EMPTY); setShowAdd(false); await loadData();
    } catch (e) { console.error(e); }
    setSaving(false);
  }

  async function markPaid(id: string) {
    await apiClient.put(`/salaries/${id}`, { status: "paid", paidDate: new Date().toISOString().slice(0, 10) });
    if (selectedTeacher) {
      const { data } = await apiClient.get(`/salaries/teacher/${selectedTeacher.id}`);
      setSalaries(prev => { const others = prev.filter(s => s.teacherId !== selectedTeacher.id); return [...others, ...data]; });
    } else { await loadData(); }
  }

  async function handleDelete(id: string) {
    await apiClient.delete(`/salaries/${id}`);
    setDeleteConfirm(null); await loadData();
  }

  const q = search.toLowerCase();
  const filteredTeachers = teachers.filter(t =>
    (!q || (t.user?.name?.toLowerCase().includes(q)) || (t.user?.email?.toLowerCase().includes(q)))
  );

  // Summary stats
  const totalPaid = salaries.filter(s => s.status === "paid").reduce((acc, s) => acc + Number(s.amount), 0);
  const totalPending = salaries.filter(s => s.status !== "paid").reduce((acc, s) => acc + Number(s.amount), 0);
  const unpaidCount = salaries.filter(s => s.status !== "paid").length;

  const unpaidMonthsFor = (teacherId: string) => salaries.filter(s => s.teacherId === teacherId && s.status !== "paid").length;
  const lastStatusFor = (teacherId: string) => {
    const ts = salaries.filter(s => s.teacherId === teacherId).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
    return ts[0]?.status ?? "—";
  };
  const teacherSalariesFor = (teacherId: string) => salaries.filter(s => s.teacherId === teacherId).sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  if (loading) return <PageShell title="Salaries" subtitle="Manage teacher salary payments."><div className="flex items-center justify-center h-64 text-slate-400">Loading...</div></PageShell>;

  return (
    <PageShell title="Teacher Salaries" subtitle="Manage salary records and payment status.">

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-5 text-center">
          <div className="text-2xl font-bold text-emerald-400">Rs. {totalPaid.toLocaleString()}</div>
          <div className="text-xs text-slate-400 mt-1">Total Paid</div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-center">
          <div className="text-2xl font-bold text-red-400">Rs. {totalPending.toLocaleString()}</div>
          <div className="text-xs text-slate-400 mt-1">Outstanding</div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-5 text-center">
          <div className="text-2xl font-bold text-orange-400">{unpaidCount}</div>
          <div className="text-xs text-slate-400 mt-1">Unpaid Entries</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <input className="flex-1 min-w-48 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500" placeholder="Search teacher name or email..." value={search} onChange={e => setSearch(e.target.value)} />
        <div className="flex-1" />
        <Button onClick={() => setShowAdd(true)}>+ Add Salary Entry</Button>
      </div>

      {/* Add Salary Modal */}
      <Modal isOpen={showAdd} onClose={() => { setShowAdd(false); setForm(EMPTY); }} title="Add Salary Entry">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Teacher *</label>
            <select required className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100" value={form.teacherId} onChange={e => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">Select teacher...</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.user?.name ?? t.user?.email} (Rs.{Number(t.monthlySalary||0).toLocaleString()}/mo)</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Amount (Rs.) *</label>
            <input required type="number" min="0" placeholder="0" className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value === "" ? "" : String(Math.max(0, Number(e.target.value))) })} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Month / Due Date *</label>
            <input required type="date" className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setShowAdd(false); setForm(EMPTY); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </form>
      </Modal>

      {/* Teachers Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400"><tr>
            <th className="p-3">Teacher</th>
            <th className="p-3">Email</th>
            <th className="p-3">Monthly Salary</th>
            <th className="p-3">Last Status</th>
            <th className="p-3">Unpaid Months</th>
            <th className="p-3">Actions</th>
          </tr></thead>
          <tbody>
            {filteredTeachers.map(t => {
              const unpaid = unpaidMonthsFor(t.id);
              const lastSt = lastStatusFor(t.id);
              return (
                <tr key={t.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Avatar image={t.image} name={t.user?.name || "?"} size={8} />
                      <span className="text-slate-100 font-medium">{t.user?.name ?? "—"}</span>
                    </div>
                  </td>
                  <td className="p-3 text-slate-300 text-xs">{t.user?.email ?? "—"}</td>
                  <td className="p-3 text-slate-200 font-medium">Rs. {Number(t.monthlySalary||0).toLocaleString()}</td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${lastSt === "paid" ? "bg-emerald-500/20 text-emerald-300" : lastSt === "overdue" ? "bg-orange-500/20 text-orange-300" : lastSt === "pending" ? "bg-yellow-500/20 text-yellow-300" : "bg-slate-700 text-slate-400"}`}>{lastSt}</span>
                  </td>
                  <td className="p-3">{unpaid > 0 ? <span className="text-red-400 font-bold">{unpaid}</span> : <span className="text-emerald-400">✓ Clear</span>}</td>
                  <td className="p-3">
                    <button className="text-xs text-emerald-300 hover:text-emerald-200" onClick={() => setSelectedTeacher(t)}>Manage</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Manage Teacher Salary Modal */}
      <Modal isOpen={!!selectedTeacher} onClose={() => setSelectedTeacher(null)} title={selectedTeacher?.user?.name ?? "Salary Details"}>
        {selectedTeacher && (() => {
          const recs = teacherSalariesFor(selectedTeacher.id);
          const totalDue = recs.reduce((s, r) => s + Number(r.amount), 0);
          const paidAmt = recs.filter(r => r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);
          const remaining = totalDue - paidAmt;
          return (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar image={selectedTeacher.image} name={selectedTeacher.user?.name || "?"} size={14} />
                <div>
                  <div className="text-white font-semibold">{selectedTeacher.user?.name}</div>
                  <div className="text-xs text-slate-400">{selectedTeacher.user?.email}</div>
                  <div className="text-xs text-slate-400 mt-0.5">Monthly: Rs. {Number(selectedTeacher.monthlySalary||0).toLocaleString()}</div>
                </div>
              </div>
              {/* Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-800/60 rounded-xl p-3 text-center"><div className="font-bold text-slate-100 text-sm">Rs. {totalDue.toLocaleString()}</div><div className="text-xs text-slate-400">Total</div></div>
                <div className="bg-emerald-900/20 border border-emerald-800/30 rounded-xl p-3 text-center"><div className="font-bold text-emerald-400 text-sm">Rs. {paidAmt.toLocaleString()}</div><div className="text-xs text-slate-400">Paid</div></div>
                <div className="bg-red-900/20 border border-red-800/30 rounded-xl p-3 text-center"><div className="font-bold text-red-400 text-sm">Rs. {remaining.toLocaleString()}</div><div className="text-xs text-slate-400">Remaining</div></div>
              </div>
              <h3 className="text-sm font-semibold text-slate-300">Payment History</h3>
              <div className="space-y-2">
                {recs.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No salary records yet.</p>}
                {recs.map(s => (
                  <div key={s.id} className={`flex justify-between items-center p-3 rounded-xl border ${s.status === "paid" ? "bg-green-900/20 border-green-800/30" : s.status === "overdue" ? "bg-orange-900/20 border-orange-800/30" : "bg-yellow-900/10 border-yellow-800/30"}`}>
                    <div>
                      <div className="font-bold text-slate-200 text-sm">Rs. {Number(s.amount).toLocaleString()}</div>
                      <div className="text-xs text-slate-400">Due: {s.dueDate}</div>
                    </div>
                    <div className="text-right">
                      {s.status === "paid" ? (
                        <div className="text-green-400 font-bold text-xs">✓ Paid {s.paidDate}</div>
                      ) : (
                        <div className="flex gap-2">
                          <button onClick={() => markPaid(s.id)} className="px-2 py-1 rounded bg-green-500/20 text-green-400 text-xs font-bold">Mark Paid</button>
                          <button onClick={() => setDeleteConfirm(s.id)} className="px-2 py-1 rounded bg-red-500/10 text-red-400 text-xs">Del</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete">
        <p className="text-slate-300">Delete this salary record? This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Delete</Button>
        </div>
      </Modal>
    </PageShell>
  );
}
