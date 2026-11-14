"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

export default function TeacherAttendancePage() {
  const [records, setRecords] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const { data } = await apiClient.get("/attendance");
      setRecords(data);
    }

    load();
  }, []);

  return (
    <PageShell title="Attendance" subtitle="Review attendance records for your classes.">
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="p-3">Student</th>
              <th className="p-3">Date</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-t border-slate-800">
                <td className="p-3 text-slate-100">{record.studentId}</td>
                <td className="p-3 text-slate-300">{record.date}</td>
                <td className="p-3 text-slate-300">{record.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}
