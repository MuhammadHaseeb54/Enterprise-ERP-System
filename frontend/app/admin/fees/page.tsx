"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";
const F = "w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-slate-100 text-sm";

type Student = {
  id: string; fullName: string | null; rollNumber: string; batch: string;
  classroom: string | null; monthlyFee: number; image?: string | null;
  user?: { name: string; email: string };
};
type FeeRecord = {
  id: string; studentId: string; monthYear: string | null; amount: number;
  dueDate: string | null; voucherIssueDate: string | null;
  paid: boolean; paidDate: string | null; status: string;
};
type OverviewRow = {
  student: Student; fees: FeeRecord[];
  paidCount: number; unpaidCount: number; totalCount: number;
  unpaidMonths: string[];
};

const EMPTY_FORM = { monthYear: "", amount: "", voucherIssueDate: "", dueDate: "" };

function Avatar({ image, name, size = 8 }: { image?: string | null; name: string; size?: number }) {
  const src = image ? (image.startsWith("http") ? image : `${API_BASE}${image}`) : null;
  const sz = `w-${size} h-${size}`;
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  if (src) {
    return (
      <img src={src} alt={name}
        className={`${sz} rounded-full object-cover border border-slate-700 flex-shrink-0`}
        onError={e => { (e.target as HTMLImageElement).src = ""; (e.target as HTMLImageElement).style.display = "none"; }} />
    );
  }
  return (
    <div className={`${sz} rounded-full bg-emerald-700/40 border border-emerald-600/30 flex items-center justify-center flex-shrink-0 text-emerald-300 font-bold text-xs`}>
      {initials || "?"}
    </div>
  );
}

function toast(msg: string, type: "success" | "error" = "success") {
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `position:fixed;top:20px;right:20px;z-index:9999;padding:12px 20px;border-radius:8px;font-weight:600;font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,0.4);background:${type === "success" ? "#10b981" : "#ef4444"};color:white;`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

export default function AdminFeesPage() {
  const [overview, setOverview] = useState<OverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "cleared" | "pending" | "multiple">("all");

  // Modal state
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [feeForm, setFeeForm] = useState(EMPTY_FORM);
  const [formSaving, setFormSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/fees/overview");
      setOverview(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Filtered + sorted list
  const filtered = overview
    .filter(row => {
      const s = row.student;
      const q = search.toLowerCase();
      if (q && !(
        (s.fullName || "").toLowerCase().includes(q) ||
        (s.user?.email || "").toLowerCase().includes(q) ||
        (s.rollNumber || "").toLowerCase().includes(q)
      )) return false;
      if (filterStatus === "cleared") return row.unpaidCount === 0;
      if (filterStatus === "pending") return row.unpaidCount === 1;
      if (filterStatus === "multiple") return row.unpaidCount > 1;
      return true;
    })
    .sort((a, b) => (a.student.fullName || "").localeCompare(b.student.fullName || ""));

  const selectedRow = selectedStudentId ? overview.find(r => r.student.id === selectedStudentId) : null;

  async function handleMarkPaidOldest(studentId: string, studentName: string) {
    try {
      await apiClient.put(`/fees/student/${studentId}/mark-paid`);
      toast(`Fee marked as paid for ${studentName}`);
      await loadData();
    } catch (e: any) {
      toast(e?.response?.data?.message || "Failed to mark as paid", "error");
    }
  }

  async function handleMarkFeeRecordPaid(feeId: string) {
    try {
      await apiClient.put(`/fees/${feeId}/mark-paid`);
      toast("Fee marked as paid");
      await loadData();
    } catch (e: any) {
      toast(e?.response?.data?.message || "Failed", "error");
    }
  }

  async function handleSaveFee() {
    if (!selectedStudentId) return;
    if (!feeForm.monthYear || !feeForm.amount || !feeForm.voucherIssueDate || !feeForm.dueDate) {
      toast("Please fill all fields", "error"); return;
    }
    const amt = parseFloat(feeForm.amount);
    if (isNaN(amt) || amt < 0) { toast("Amount must be a positive number", "error"); return; }
    setFormSaving(true);
    try {
      await apiClient.post("/fees", {
        studentId: selectedStudentId,
        monthYear: feeForm.monthYear,
        amount: amt,
        voucherIssueDate: feeForm.voucherIssueDate,
        dueDate: feeForm.dueDate,
      });
      toast("Fee saved successfully");
      setFeeForm(EMPTY_FORM);
      await loadData();
    } catch (e: any) {
      toast(e?.response?.data?.message || "Failed to save", "error");
    }
    setFormSaving(false);
  }

  async function handleDeleteFee(feeId: string) {
    try {
      await apiClient.delete(`/fees/${feeId}`);
      toast("Fee deleted");
      setDeleteConfirm(null);
      await loadData();
    } catch { toast("Failed to delete", "error"); }
  }

  const feeStatusLabel = (row: OverviewRow) => {
    if (row.totalCount === 0) return { text: "No Records", color: "text-slate-500" };
    if (row.unpaidCount === 0) return { text: "✓ All Cleared", color: "text-emerald-400" };
    return { text: `${row.paidCount}/${row.totalCount} Paid`, color: "text-red-400" };
  };

  if (loading) return (
    <PageShell title="Student Fees" subtitle="Fee management and payment tracking.">
      <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
    </PageShell>
  );

  return (
    <PageShell title="💰 Fee Management" subtitle="Track and manage student fee payments.">

      {/* Search */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <input
          className={F + " bg-slate-950"}
          type="text"
          placeholder="Search by name, email, or roll number..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Status filter chips */}
      <div className="flex gap-2 flex-wrap">
        {([
          { key: "all", label: "All Students" },
          { key: "cleared", label: "✓ All Cleared" },
          { key: "pending", label: "1 Pending" },
          { key: "multiple", label: "Multiple Pending" },
        ] as const).map(f => (
          <button key={f.key} onClick={() => setFilterStatus(f.key)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${filterStatus === f.key ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-emerald-400">📊 Students Fee Status ({filtered.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-800/60 text-left text-slate-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Monthly Fees</th>
                <th className="px-4 py-3">Fee Status</th>
                <th className="px-4 py-3">Unpaid Months</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-12 text-slate-500">No students found.</td></tr>
              )}
              {filtered.map((row, idx) => {
                const { text: statusText, color: statusColor } = feeStatusLabel(row);
                const s = row.student;
                const name = s.fullName || s.user?.name || "—";
                return (
                  <tr key={s.id} className={`border-t border-slate-800 hover:bg-slate-800/30 ${idx % 2 === 0 ? "" : "bg-slate-900/30"}`}>
                    <td className="px-4 py-3 text-slate-400 font-semibold">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar image={s.image} name={name} size={8} />
                        <span className="font-semibold text-slate-100">{name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{s.user?.email || "—"}</td>
                    <td className="px-4 py-3 text-slate-300">{s.batch}</td>
                    <td className="px-4 py-3 text-slate-200 font-medium">Rs. {Number(s.monthlyFee || 0).toLocaleString()}</td>
                    <td className={`px-4 py-3 font-semibold ${statusColor}`}>{statusText}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-48">
                      {row.unpaidMonths.length > 0
                        ? row.unpaidMonths.slice(0, 3).join(", ") + (row.unpaidMonths.length > 3 ? "..." : "")
                        : <span className="text-slate-600">-</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 items-center flex-wrap">
                        {row.unpaidCount === 1 && (
                          <button
                            onClick={() => handleMarkPaidOldest(s.id, name)}
                            className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-colors whitespace-nowrap"
                          >✓ Mark Paid</button>
                        )}
                        {row.unpaidCount > 1 && (
                          <span className="text-red-400 text-xs font-semibold">Multiple Pending</span>
                        )}
                        <button
                          onClick={() => { setSelectedStudentId(s.id); setFeeForm(EMPTY_FORM); }}
                          className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition-colors whitespace-nowrap"
                        >Edit Fees</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fee Settings Modal */}
      <Modal
        isOpen={!!selectedStudentId && !!selectedRow}
        onClose={() => { setSelectedStudentId(null); setFeeForm(EMPTY_FORM); }}
        title={`💳 ${selectedRow?.student.fullName || selectedRow?.student.user?.name || "Student"} — Fee Management`}
      >
        {selectedRow && (
          <div className="space-y-5">
            {/* Monthly fee amount info */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-3">
              <span className="text-blue-300 text-sm"><strong>Monthly Fee Amount:</strong> Rs. {Number(selectedRow.student.monthlyFee || 0).toLocaleString()}</span>
            </div>

            {/* Add / Update Fee Form */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 border-b border-slate-700 pb-2 mb-4">Add / Update Monthly Fee</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Month-Year</label>
                  <input type="month" className={F} value={feeForm.monthYear} onChange={e => setFeeForm({ ...feeForm, monthYear: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Amount (Rs.)</label>
                  <input type="number" min="0" className={F}
                    placeholder={String(selectedRow.student.monthlyFee || "")}
                    value={feeForm.amount}
                    onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Voucher Issue Date</label>
                  <input type="date" className={F} value={feeForm.voucherIssueDate} onChange={e => setFeeForm({ ...feeForm, voucherIssueDate: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Due Date</label>
                  <input type="date" className={F} value={feeForm.dueDate} onChange={e => setFeeForm({ ...feeForm, dueDate: e.target.value })} />
                </div>
              </div>
              <button
                onClick={handleSaveFee}
                disabled={formSaving}
                className="mt-4 w-full py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 disabled:opacity-50 transition-colors"
              >
                {formSaving ? "Saving..." : "✓ Add / Update Fee"}
              </button>
            </div>

            {/* Fee History */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 border-b border-slate-700 pb-2 mb-3">Fee History</h4>
              {selectedRow.fees.length === 0 ? (
                <div className="text-slate-500 text-center py-8 text-sm">No fee records yet</div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {[...selectedRow.fees]
                    .sort((a, b) => (b.monthYear || b.dueDate || "").localeCompare(a.monthYear || a.dueDate || ""))
                    .map(fee => (
                      <div key={fee.id}
                        className={`flex justify-between items-center rounded-lg px-4 py-3 border ${fee.paid || fee.status === "paid" ? "bg-emerald-900/20 border-emerald-800/40" : "bg-red-900/10 border-red-800/30"}`}>
                        <div>
                          <div className="font-bold text-slate-200 text-sm">{fee.monthYear || fee.dueDate || "—"}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {fee.voucherIssueDate && `Voucher: ${fee.voucherIssueDate}`}
                            {fee.voucherIssueDate && fee.dueDate && " | "}
                            {fee.dueDate && `Due: ${fee.dueDate}`}
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1">
                          <div className="font-bold text-slate-100">Rs. {Number(fee.amount).toLocaleString()}</div>
                          {fee.paid || fee.status === "paid" ? (
                            <div className="text-emerald-400 text-xs font-semibold">✓ Paid on {fee.paidDate}</div>
                          ) : (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleMarkFeeRecordPaid(fee.id)}
                                className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
                              >Mark Paid Today</button>
                              <button
                                onClick={() => setDeleteConfirm(fee.id)}
                                className="px-2 py-1 rounded bg-red-900/30 text-red-400 text-xs hover:bg-red-800/40 border border-red-800/30"
                              >Del</button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <button
              onClick={() => { setSelectedStudentId(null); setFeeForm(EMPTY_FORM); }}
              className="w-full py-2.5 rounded-lg bg-slate-800 text-slate-200 font-semibold text-sm hover:bg-slate-700 transition-colors"
            >Close</button>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete">
        <p className="text-slate-300 text-sm">Delete this fee record? This cannot be undone.</p>
        <div className="mt-5 flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={() => deleteConfirm && handleDeleteFee(deleteConfirm)}>Delete</Button>
        </div>
      </Modal>
    </PageShell>
  );
}
