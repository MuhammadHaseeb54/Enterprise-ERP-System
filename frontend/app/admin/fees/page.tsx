"use client";

import { useEffect, useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import {
  Wallet,
  Search,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Trash2,
  Check,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";

const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

type Student = {
  id: string;
  fullName: string | null;
  rollNumber: string;
  batch: string;
  classroom: string | null;
  monthlyFee: number;
  image?: string | null;
  user?: { name: string; email: string };
};
type FeeRecord = {
  id: string;
  studentId: string;
  monthYear: string | null;
  amount: number;
  dueDate: string | null;
  voucherIssueDate: string | null;
  paid: boolean;
  paidDate: string | null;
  status: string;
};
type OverviewRow = {
  student: Student;
  fees: FeeRecord[];
  paidCount: number;
  unpaidCount: number;
  totalCount: number;
  unpaidMonths: string[];
};

const EMPTY_FORM = { monthYear: "", amount: "", voucherIssueDate: "", dueDate: "" };

function Avatar({ image, name }: { image?: string | null; name: string }) {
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
        className="w-9 h-9 rounded-full object-cover border border-slate-200 flex-shrink-0"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0 text-emerald-700 font-bold text-xs">
      {initials || "?"}
    </div>
  );
}

function toast(msg: string, type: "success" | "error" = "success") {
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `position:fixed;top:20px;right:20px;z-index:9999;padding:12px 20px;border-radius:12px;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(15,36,64,0.18);background:${
    type === "success" ? "#0E9F6E" : "#E11D48"
  };color:white;`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

export default function AdminFeesPage() {
  const [overview, setOverview] = useState<OverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "cleared" | "pending" | "multiple">(
    "all"
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [feeForm, setFeeForm] = useState(EMPTY_FORM);
  const [formSaving, setFormSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/fees/overview");
      setOverview(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = overview
    .filter((row) => {
      const s = row.student;
      const q = search.toLowerCase();
      if (
        q &&
        !(
          (s.fullName || "").toLowerCase().includes(q) ||
          (s.user?.email || "").toLowerCase().includes(q) ||
          (s.rollNumber || "").toLowerCase().includes(q)
        )
      )
        return false;
      if (filterStatus === "cleared") return row.unpaidCount === 0;
      if (filterStatus === "pending") return row.unpaidCount === 1;
      if (filterStatus === "multiple") return row.unpaidCount > 1;
      return true;
    })
    .sort((a, b) => (a.student.fullName || "").localeCompare(b.student.fullName || ""));

  const selectedRow = selectedStudentId
    ? overview.find((r) => r.student.id === selectedStudentId)
    : null;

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
      toast("Please fill all fields", "error");
      return;
    }
    const amt = parseFloat(feeForm.amount);
    if (isNaN(amt) || amt < 0) {
      toast("Amount must be a positive number", "error");
      return;
    }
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
    } catch {
      toast("Failed to delete", "error");
    }
  }

  const feeStatusLabel = (row: OverviewRow) => {
    if (row.totalCount === 0)
      return { text: "No Records", cls: "bg-slate-100 text-slate-500 border-slate-200" };
    if (row.unpaidCount === 0)
      return { text: "✓ All Cleared", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    return {
      text: `${row.paidCount}/${row.totalCount} Paid`,
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  };

  const clearedStudents = overview.filter((r) => r.unpaidCount === 0).length;
  const pendingStudents = overview.filter((r) => r.unpaidCount > 0).length;

  if (loading) {
    return (
      <PageShell title="Student Fees" subtitle="Track and manage student fee payments.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Student Fees"
      subtitle="Track and manage student fee vouchers, payments, and dues."
      breadcrumbs={[
        { label: "Admin", href: "/admin/dashboard" },
        { label: "Finance" },
        { label: "Student Fees" },
      ]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card erp-card-interactive erp-tint-sky p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-sky-500/30 flex items-center justify-center flex-shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Total Student Accounts</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{overview.length}</div>
          </div>
        </div>
        <div className="erp-card erp-card-interactive erp-tint-emerald p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">All Cleared</div>
            <div className="text-2xl font-extrabold text-emerald-700">{clearedStudents}</div>
          </div>
        </div>
        <div className="erp-card erp-card-interactive erp-tint-rose p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-500/30 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Pending Dues</div>
            <div className="text-2xl font-extrabold text-rose-700">{pendingStudents}</div>
          </div>
        </div>
      </div>

      {/* Search & Status Filter Chips */}
      <div className="erp-card p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-52">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={`${inputCls} pl-9`}
            type="text"
            placeholder="Search by name, email, or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5 flex-wrap bg-slate-100 p-1 rounded-xl">
          {(
            [
              { key: "all", label: "All Students" },
              { key: "cleared", label: "✓ All Cleared" },
              { key: "pending", label: "1 Pending" },
              { key: "multiple", label: "Multiple Pending" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterStatus(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterStatus === f.key
                  ? "bg-[#0F2440] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2440]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Fee Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">
            Students Fee Status ({filtered.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">#</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Batch</th>
                <th className="py-3.5 px-4">Monthly Fees</th>
                <th className="py-3.5 px-4">Fee Status</th>
                <th className="py-3.5 px-4">Unpaid Months</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    No students found.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const statusInfo = feeStatusLabel(row);
                  const s = row.student;
                  const name = s.fullName || s.user?.name || "—";
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-slate-400 font-semibold text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar image={s.image} name={name} />
                          <div>
                            <div className="font-semibold text-slate-900">{name}</div>
                            <div className="text-xs text-slate-400">{s.user?.email || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                          {s.batch}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        Rs. {Number(s.monthlyFee || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${statusInfo.cls}`}
                        >
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs max-w-48">
                        {row.unpaidMonths.length > 0 ? (
                          row.unpaidMonths.slice(0, 3).join(", ") +
                          (row.unpaidMonths.length > 3 ? "..." : "")
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {row.unpaidCount > 0 && (
                            <Button
                              size="xs"
                              onClick={() => handleMarkPaidOldest(s.id, name)}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Mark Paid</span>
                            </Button>
                          )}
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setSelectedStudentId(s.id);
                              setFeeForm({
                                ...EMPTY_FORM,
                                amount: s.monthlyFee ? String(s.monthlyFee) : "",
                              });
                            }}
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                            <span>Manage</span>
                          </Button>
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

      {/* Manage Student Fees Modal (All Original Functionality Preserved) */}
      <Modal
        isOpen={!!selectedRow}
        onClose={() => {
          setSelectedStudentId(null);
          setFeeForm(EMPTY_FORM);
        }}
        title={`Manage Fees — ${selectedRow?.student.fullName || "Student"}`}
      >
        {selectedRow && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3">
                <Avatar
                  image={selectedRow.student.image}
                  name={selectedRow.student.fullName || "?"}
                />
                <div>
                  <div className="font-bold text-[#0F2440]">{selectedRow.student.fullName}</div>
                  <div className="text-xs text-slate-500">
                    Roll: {selectedRow.student.rollNumber} • Batch {selectedRow.student.batch}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Monthly Tuition</div>
                <div className="text-base font-extrabold text-emerald-700">
                  Rs. {Number(selectedRow.student.monthlyFee || 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Add / Update Fee Form */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F2440]">
                Add / Update Fee Voucher
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Month / Label
                  </label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="e.g. January 2026"
                    value={feeForm.monthYear}
                    onChange={(e) => setFeeForm({ ...feeForm, monthYear: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Amount (Rs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    placeholder={String(selectedRow.student.monthlyFee || "")}
                    value={feeForm.amount}
                    onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Voucher Issue Date
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    value={feeForm.voucherIssueDate}
                    onChange={(e) => setFeeForm({ ...feeForm, voucherIssueDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    value={feeForm.dueDate}
                    onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <Button onClick={handleSaveFee} disabled={formSaving} className="w-full">
                {formSaving ? "Saving..." : "✓ Add / Update Fee"}
              </Button>
            </div>

            {/* Fee History */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 mb-3">
                Fee History ({selectedRow.fees.length})
              </h4>
              {selectedRow.fees.length === 0 ? (
                <div className="text-slate-400 text-center py-8 text-sm">No fee records yet</div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {[...selectedRow.fees]
                    .sort((a, b) =>
                      (b.monthYear || b.dueDate || "").localeCompare(
                        a.monthYear || a.dueDate || ""
                      )
                    )
                    .map((fee) => (
                      <div
                        key={fee.id}
                        className={`flex justify-between items-center rounded-xl px-4 py-3 border ${
                          fee.paid || fee.status === "paid"
                            ? "bg-emerald-50/70 border-emerald-200"
                            : "bg-rose-50/50 border-rose-200"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-sm">
                            {fee.monthYear || fee.dueDate || "—"}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {fee.voucherIssueDate && `Voucher: ${fee.voucherIssueDate}`}
                            {fee.voucherIssueDate && fee.dueDate && " | "}
                            {fee.dueDate && `Due: ${fee.dueDate}`}
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1.5">
                          <div className="font-extrabold text-[#0F2440]">
                            Rs. {Number(fee.amount).toLocaleString()}
                          </div>
                          {fee.paid || fee.status === "paid" ? (
                            <div className="text-emerald-700 text-xs font-semibold">
                              ✓ Paid on {fee.paidDate}
                            </div>
                          ) : (
                            <div className="flex gap-1.5">
                              <Button
                                size="xs"
                                onClick={() => handleMarkFeeRecordPaid(fee.id)}
                              >
                                Mark Paid Today
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm(fee.id)}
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
              )}
            </div>

            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setSelectedStudentId(null);
                setFeeForm(EMPTY_FORM);
              }}
            >
              Close
            </Button>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Confirm Delete"
      >
        <p className="text-slate-600 text-sm">
          Delete this fee record? This cannot be undone.
        </p>
        <div className="mt-5 flex gap-2.5 justify-end">
          <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => deleteConfirm && handleDeleteFee(deleteConfirm)}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </PageShell>
  );
}
