"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";

type AlertItem = {
  id: string;
  type: "critical" | "warning" | "info" | "success";
  title: string;
  count: number;
  actionText?: string | null;
};

type ActivityItem = {
  id: string;
  key: string;
  label: string;
  count: number;
};

type PaymentItem = {
  id: string;
  studentName: string;
  amount: number;
  paidAt: string;
  monthLabel?: string | null;
};

type FeeSummary = {
  paid: number;
  unpaid: number;
  paidPercent: number;
};

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [feeSummary, setFeeSummary] = useState<FeeSummary>({ paid: 0, unpaid: 0, paidPercent: 0 });
  const [stats, setStats] = useState({
    students: 0,
    activeStudents: 0,
    leftStudents: 0,
    teachers: 0,
    attendanceRate: 0,
    unpaidStudents: 0,
    monthRevenue: 0,
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const today = new Date().toISOString().slice(0, 10);

        const [
          studentsRes,
          teachersRes,
          feesRes,
          attendanceRes,
          alertsRes,
          activityRes,
          paymentsRes,
          feeSummaryRes,
        ] = await Promise.all([
          apiClient.get("/students"),
          apiClient.get("/teachers"),
          apiClient.get("/fees"),
          apiClient.get("/attendance"),
          apiClient.get("/alerts"),
          apiClient.get("/academic-activities"),
          apiClient.get("/payments"),
          apiClient.get("/fee-summary"),
        ]);

        const attendanceToday = attendanceRes.data.filter((entry: any) => entry.date === today);
        const presentCount = attendanceToday.filter((entry: any) => entry.status === "present").length;
        const attendanceRate = attendanceToday.length
          ? Math.round((presentCount / attendanceToday.length) * 100)
          : 0;

        const unpaidStudentIds = new Set(
          feesRes.data
            .filter((fee: any) => fee.status !== "paid")
            .map((fee: any) => fee.studentId),
        );

        const currentMonth = new Date().toISOString().slice(0, 7);
        // Compute revenue from fees marked paid this month (paidDate), fallback to payments table
        const monthRevenue = feesRes.data
          .filter((fee: any) => fee.status === "paid" && fee.paidDate?.startsWith(currentMonth))
          .reduce((sum: number, fee: any) => sum + Number(fee.amount), 0) ||
          paymentsRes.data
            .filter((payment: any) => payment.paidAt?.startsWith(currentMonth))
            .reduce((sum: number, payment: any) => sum + Number(payment.amount), 0);

        const activeStudents = studentsRes.data.filter((s: any) => s.enrollmentStatus === "Active");
        const droppedStudents = studentsRes.data.filter((s: any) => s.enrollmentStatus === "Dropped");
        const leftStudents = studentsRes.data.filter((s: any) => s.enrollmentStatus === "Dropped" || s.enrollmentStatus === "Graduated");

        setStats({
          students: activeStudents.length,
          activeStudents: activeStudents.length,
          leftStudents: leftStudents.length,
          teachers: teachersRes.data.length,
          attendanceRate,
          unpaidStudents: unpaidStudentIds.size,
          monthRevenue,
        });

        setAlerts(alertsRes.data);
        setActivities(activityRes.data);
        setPayments(paymentsRes.data);
        setFeeSummary(feeSummaryRes.data);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const metricLinks = useMemo(
    () => ({
      students: "/admin/students",
      teachers: "/admin/teachers",
      attendance: "/admin/attendance",
      fees: "/admin/fees",
      revenue: "/admin/reports",
    }),
    [],
  );

  const alertStyles: Record<AlertItem["type"], string> = {
    critical: "border-red-500/40 bg-red-500/10 text-red-200",
    warning: "border-amber-500/40 bg-amber-500/10 text-amber-200",
    info: "border-sky-500/40 bg-sky-500/10 text-sky-200",
    success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  };

  return (
    <PageShell title="Admin Dashboard" subtitle="System overview and quick controls">
      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Link
          href={metricLinks.students}
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-center transition hover:border-emerald-400/40 hover:bg-slate-900"
        >
          <p className="text-xs uppercase text-slate-400">Active Students</p>
          <p className="text-2xl font-semibold text-white mt-2">{loading ? "--" : stats.activeStudents}</p>
          <p className="text-xs text-slate-500 mt-1">
            {loading ? "" : `${stats.leftStudents} dropped/graduated`}
          </p>
        </Link>
        <Link
          href={metricLinks.teachers}
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-center transition hover:border-violet-400/40 hover:bg-slate-900"
        >
          <p className="text-xs uppercase text-slate-400">Total teachers</p>
          <p className="text-2xl font-semibold text-white mt-2">{loading ? "--" : stats.teachers}</p>
          <p className="text-xs text-slate-500 mt-1">Active teachers</p>
        </Link>
        <Link
          href={metricLinks.attendance}
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center transition hover:border-emerald-400/60"
        >
          <p className="text-xs uppercase text-emerald-200">Today attendance</p>
          <p className="text-2xl font-semibold text-white mt-2">
            {loading ? "--" : `${stats.attendanceRate}%`}
          </p>
          <p className="text-xs text-emerald-200/80 mt-1">Present</p>
        </Link>
        <Link
          href={metricLinks.fees}
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-center transition hover:border-red-400/60"
        >
          <p className="text-xs uppercase text-red-200">Unpaid fees</p>
          <p className="text-2xl font-semibold text-white mt-2">{loading ? "--" : stats.unpaidStudents}</p>
          <p className="text-xs text-red-200/80 mt-1">Students pending</p>
        </Link>
        <Link
          href={metricLinks.revenue}
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-center transition hover:border-amber-400/60"
        >
          <p className="text-xs uppercase text-amber-200">This month revenue</p>
          <p className="text-2xl font-semibold text-white mt-2">
            {loading ? "--" : `PKR ${stats.monthRevenue.toLocaleString()}`}
          </p>
          <p className="text-xs text-amber-200/80 mt-1">Fees collected</p>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-lg font-semibold text-white">
            {alerts.length > 0 ? "Alerts & Attention Required" : "System Status"}
          </h3>
          <div className="mt-4 space-y-2">
            {loading ? (
              <p className="text-sm text-slate-300">Loading alerts...</p>
            ) : alerts.length > 0 ? (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    alertStyles[alert.type]
                  }`}
                >
                  <div>
                    <div className="font-semibold text-white">{alert.title}</div>
                    <div className="text-xs opacity-80">
                      {alert.count} {alert.actionText || "items"}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                All systems operating normally.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-lg font-semibold text-white">Academic Activity</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {loading ? (
              <p className="text-sm text-slate-300">Loading activity...</p>
            ) : (
              activities.map((activity) => (
                <div
                  key={activity.id}
                  className="rounded-lg border border-purple-500/30 bg-purple-500/10 p-3"
                >
                  <div className="text-xs font-semibold text-purple-200">{activity.label}</div>
                  <div className="text-xl font-semibold text-white mt-1">{activity.count}</div>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 text-xs text-slate-400">View details in Reports.</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Recent Payments</h3>
            <Link href="/admin/fees" className="text-xs text-emerald-300">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            {loading ? (
              <p className="text-sm text-slate-300">Loading payments...</p>
            ) : payments.length > 0 ? (
              payments.slice(0, 5).map((payment) => (
                <div key={payment.id} className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <div className="font-semibold text-slate-100">{payment.studentName}</div>
                    <div className="text-xs text-slate-400">
                      {payment.monthLabel || payment.paidAt}
                    </div>
                  </div>
                  <div className="font-semibold text-emerald-300">PKR {Number(payment.amount).toLocaleString()}</div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No recent payments.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-lg font-semibold text-white">Fee Status Summary</h3>
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>Paid</span>
              <span className="font-semibold text-white">{feeSummary.paidPercent}%</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${feeSummary.paidPercent}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>{feeSummary.paid} Paid</span>
              <span>{feeSummary.unpaid} Unpaid</span>
            </div>
          </div>
          <Button className="mt-4 w-full" variant="secondary">
            Send fee reminder
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
