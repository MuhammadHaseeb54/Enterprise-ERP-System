"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

export default function StudentFeesPage() {
  const [fees, setFees] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const { data } = await apiClient.get("/fees");
      setFees(data);
    }

    load();
  }, []);

  return (
    <PageShell title="Fees" subtitle="Your fee status and invoices.">
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="p-3">Amount</th>
              <th className="p-3">Due date</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {fees.map((fee) => (
              <tr key={fee.id} className="border-t border-slate-800">
                <td className="p-3 text-slate-300">{fee.amount}</td>
                <td className="p-3 text-slate-300">{fee.dueDate}</td>
                <td className="p-3 text-slate-100">{fee.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}
