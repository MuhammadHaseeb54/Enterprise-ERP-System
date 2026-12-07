"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import {
  Banknote,
  Search,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Settings2,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

function Avatar({
  image,
  name,
  size = "sm",
}: {
  image?: string | null;
  name: string;
  size?: "sm" | "lg";
}) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = size === "lg" ? "w-14 h-14 text-base" : "w-9 h-9 text-xs";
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
      className={`${sz} rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0 text-blue-700 font-bold`}
    >
      {initials || "?"}
    </div>
  );
}

type Teacher = {
  id: string;
  monthlySalary: number;
  image?: string | null;
  user?: { name: string; email: string };
  subjects?: string | null;
};
type Salary = {
  id: string;
  teacherId: string;
  amount: number;
  dueDate: string;
  paidDate: string | null;
  status: "pending" | "paid" | "overdue";
  createdAt: string;
};

const EMPTY = { teacherId: "", amount: "", dueDate: "" };

export default function AdminSalariesPage() {
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [sRes, tRes] = await Promise.all([
        apiClient.get("/salaries"),
        apiClient.get("/teachers"),
      ]);
      setSalaries(sRes.data);
      setTeachers(tRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = form.amount === "" ? 0 : Number(form.amount);
    if (amt < 0) {
      alert("Amount cannot be negative.");
      return;
    }
    setSaving(true);
    try {
      await apiClient.post("/salaries", {
        teacherId: form.teacherId,
        amount: amt,
        dueDate: form.dueDate,
      });
      setForm(EMPTY);
      setShowAdd(false);
      await loadData();
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  async function markPaid(id: string) {
    await apiClient.put(`/salaries/${id}`, {
      status: "paid",
      paidDate: new Date().toISOString().slice(0, 10),
    });
    if (selectedTeacher) {
      const { data } = await apiClient.get(`/salaries/teacher/${selectedTeacher.id}`);
      setSalaries((prev) => {
        const others = prev.filter((s) => s.teacherId !== selectedTeacher.id);
        return [...others, ...data];
      });
    } else {
      await loadData();
    }
  }

  async function handleDelete(id: string) {
    await apiClient.delete(`/salaries/${id}`);
    setDeleteConfirm(null);
    await loadData();
  }

  const q = search.toLowerCase();
  const filteredTeachers = teachers.filter(
    (t) =>
      !q ||
      (t.user?.name?.toLowerCase().includes(q) ?? false) ||
      (t.user?.email?.toLowerCase().includes(q) ?? false)
  );

  const totalPaid = salaries
    .filter((s) => s.status === "paid")
    .reduce((acc, s) => acc + Number(s.amount), 0);
  const totalPending = salaries
    .filter((s) => s.status !== "paid")
    .reduce((acc, s) => acc + Number(s.amount), 0);
  const unpaidCount = salaries.filter((s) => s.status !== "paid").length;

  const unpaidMonthsFor = (teacherId: string) =>
    salaries.filter((s) => s.teacherId === teacherId && s.status !== "paid").length;
  const lastStatusFor = (teacherId: string) => {
    const ts = salaries
      .filter((s) => s.teacherId === teacherId)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
    return ts[0]?.status ?? "—";
  };
  const teacherSalariesFor = (teacherId: string) =>
    salaries
      .filter((s) => s.teacherId === teacherId)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  if (loading) {
    return (
      <PageShell title="Teacher Salaries" subtitle="Manage teacher salary payments.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Teacher Salaries"
      subtitle="Manage faculty salary records, disbursements, and payment history."
      breadcrumbs={[
        { label: "Admin", href: "/admin/dashboard" },
        { label: "Finance" },
        { label: "Teacher Salaries" },
      ]}
      actions={
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4" />
          <span>Add Salary Entry</span>
        </Button>
      }
    >
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card erp-card-interactive erp-tint-emerald p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Total Paid</div>
            <div className="text-2xl font-extrabold text-emerald-700">
              Rs. {totalPaid.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="erp-card erp-card-interactive erp-tint-rose p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-500/30 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Outstanding</div>
            <div className="text-2xl font-extrabold text-rose-700">
              Rs. {totalPending.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="erp-card erp-card-interactive erp-tint-amber p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/30 flex items-center justify-center flex-shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Unpaid Entries</div>
            <div className="text-2xl font-extrabold text-amber-700">{unpaidCount}</div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="erp-card p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={`${inputCls} pl-9`}
            placeholder="Search teacher name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Teachers Salary Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">
            Faculty Payroll ({filteredTeachers.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Teacher</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Monthly Salary</th>
                <th className="py-3.5 px-4">Last Status</th>
                <th className="py-3.5 px-4">Unpaid Months</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeachers.map((t) => {
                const unpaid = unpaidMonthsFor(t.id);
                const lastSt = lastStatusFor(t.id);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar image={t.image} name={t.user?.name || "?"} />
                        <div>
                          <div className="font-semibold text-slate-900">{t.user?.name ?? "—"}</div>
                          {t.subjects && <div className="text-xs text-slate-400">{t.subjects}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs">{t.user?.email ?? "—"}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      Rs. {Number(t.monthlySalary || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold border capitalize ${
                          lastSt === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : lastSt === "overdue"
                            ? "bg-orange-50 text-orange-700 border-orange-200"
                            : lastSt === "pending"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {lastSt}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {unpaid > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                          {unpaid} pending
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-bold text-xs">✓ Clear</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Button size="xs" variant="outline" onClick={() => setSelectedTeacher(t)}>
                        <Settings2 className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Salary Modal */}
      <Modal
        isOpen={showAdd}
        onClose={() => {
          setShowAdd(false);
          setForm(EMPTY);
        }}
        title="Add Salary Entry"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Teacher *</label>
            <select
              required
              className={inputCls}
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
            >
              <option value="">Select teacher...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.user?.name ?? t.user?.email} (Rs. {Number(t.monthlySalary || 0).toLocaleString()}
                  /mo)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Amount (Rs.) *
            </label>
            <input
              required
              type="number"
              min="0"
              placeholder="0"
              className={inputCls}
              value={form.amount}
              onChange={(e) =>
                setForm({
                  ...form,
                  amount: e.target.value === "" ? "" : String(Math.max(0, Number(e.target.value))),
                })
              }
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Month / Due Date *
            </label>
            <input
              required
              type="date"
              className={inputCls}
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowAdd(false);
                setForm(EMPTY);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Teacher Salary Modal */}
      <Modal
        isOpen={!!selectedTeacher}
        onClose={() => setSelectedTeacher(null)}
        title={selectedTeacher?.user?.name ?? "Salary Details"}
      >
        {selectedTeacher &&
          (() => {
            const recs = teacherSalariesFor(selectedTeacher.id);
            const totalDue = recs.reduce((s, r) => s + Number(r.amount), 0);
            const paidAmt = recs
              .filter((r) => r.status === "paid")
              .reduce((s, r) => s + Number(r.amount), 0);
            const remaining = totalDue - paidAmt;
            return (
              <div className="space-y-5">
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                  <Avatar
                    image={selectedTeacher.image}
                    name={selectedTeacher.user?.name || "?"}
                    size="lg"
                  />
                  <div>
                    <div className="text-[#0F2440] font-bold text-base">
                      {selectedTeacher.user?.name}
                    </div>
                    <div className="text-xs text-slate-500">{selectedTeacher.user?.email}</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-0.5">
                      Monthly: Rs. {Number(selectedTeacher.monthlySalary || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-[#0F2440] text-sm">
                      Rs. {totalDue.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500">Total</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-emerald-700 text-sm">
                      Rs. {paidAmt.toLocaleString()}
                    </div>
                    <div className="text-xs text-emerald-600">Paid</div>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                    <div className="font-extrabold text-rose-700 text-sm">
                      Rs. {remaining.toLocaleString()}
                    </div>
                    <div className="text-xs text-rose-600">Remaining</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                    Payment History
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recs.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-6">
                        No salary records yet.
                      </p>
                    )}
                    {recs.map((s) => (
                      <div
                        key={s.id}
                        className={`flex justify-between items-center p-3.5 rounded-xl border ${
                          s.status === "paid"
                            ? "bg-emerald-50/70 border-emerald-200"
                            : s.status === "overdue"
                            ? "bg-orange-50/70 border-orange-200"
                            : "bg-amber-50/50 border-amber-200"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-sm">
                            Rs. {Number(s.amount).toLocaleString()}
                          </div>
                          <div className="text-xs text-slate-500">Due: {s.dueDate}</div>
                        </div>
                        <div className="text-right">
                          {s.status === "paid" ? (
                            <div className="text-emerald-700 font-bold text-xs">
                              ✓ Paid {s.paidDate}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <Button size="xs" onClick={() => markPaid(s.id)}>
                                Mark Paid
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm(s.id)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Confirm Delete"
      >
        <p className="text-sm text-slate-600">
          Delete this salary record? This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </PageShell>
  );
}
