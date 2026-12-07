"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { CalendarCheck2, CheckCircle2, XCircle } from "lucide-react";

export default function StudentAttendancePage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await apiClient.get("/attendance");
        setRecords(data);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }
    load();
  }, []);

  const presentCount = records.filter((r) => r.status === "present").length;
  const absentCount = records.filter((r) => r.status === "absent").length;
  const rate = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

  if (loading) {
    return (
      <PageShell title="Attendance" subtitle="Your attendance history.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Attendance"
      subtitle="Your classroom attendance history and presence percentage."
      breadcrumbs={[{ label: "Student", href: "/student/dashboard" }, { label: "Attendance" }]}
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="erp-navy-card rounded-2xl p-5 flex items-center gap-4 shadow-md">
          <div className="w-11 h-11 rounded-xl bg-white/15 text-emerald-300 flex items-center justify-center">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-300">Attendance Rate</div>
            <div className="text-2xl font-extrabold text-white">{rate}%</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Present Days</div>
            <div className="text-2xl font-extrabold text-emerald-700">{presentCount}</div>
          </div>
        </div>
        <div className="erp-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Absent Days</div>
            <div className="text-2xl font-extrabold text-rose-700">{absentCount}</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="erp-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-[#0F2440]">
            Attendance Log ({records.length})
          </h3>
        </div>
        {records.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            No attendance records yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{record.date}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold border capitalize ${
                          record.status === "present"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {record.status === "present" ? "✓ Present" : "✗ Absent"}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-slate-500">
                      {record.reason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageShell>
  );
}
