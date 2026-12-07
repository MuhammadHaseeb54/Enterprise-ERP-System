"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { CreditCard, CheckCircle2, AlertCircle } from "lucide-react";

export default function StudentFeesPage() {
  const [fees, setFees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await apiClient.get("/fees");
        setFees(data);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }
    load();
  }, []);

  const paidAmt = fees
    .filter((f) => f.status === "paid" || f.paid)
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const pendingAmt = fees
    .filter((f) => f.status !== "paid" && !f.paid)
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  if (loading) {
    return (
      <PageShell title="Fees" subtitle="Your fee status and invoices.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Fees"
      subtitle="Your tuition fee status, payment history, and pending invoices."
      breadcrumbs={[{ label: "Student", href: "/student/dashboard" }, { label: "Fees" }]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Invoices</div>
            <div className="text-2xl font-extrabold text-[#0F2440]">{fees.length}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Paid</div>
            <div className="text-2xl font-extrabold text-emerald-700">
              Rs. {paidAmt.toLocaleString()}
            </div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Pending Balance</div>
            <div className="text-2xl font-extrabold text-rose-700">
              Rs. {pendingAmt.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">Fee Invoices ({fees.length})</h3>
        </div>
        {fees.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">No fee records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">Month / Label</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4">Paid Date</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fees.map((fee) => {
                  const isPaid = fee.status === "paid" || fee.paid;
                  return (
                    <tr key={fee.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        {fee.monthYear || "Tuition Fee"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0F2440]">
                        Rs. {Number(fee.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs">{fee.dueDate || "—"}</td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">{fee.paidDate || "—"}</td>
                      <td className="py-3.5 px-5 text-right">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : fee.status === "overdue"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {fee.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageShell>
  );
}
