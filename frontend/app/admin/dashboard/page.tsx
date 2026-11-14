"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import {
  Users,
  GraduationCap,
  CalendarCheck2,
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
  CreditCard,
  Sparkles,
} from "lucide-react";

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
        const monthRevenue =
          feesRes.data
            .filter((fee: any) => fee.status === "paid" && fee.paidDate?.startsWith(currentMonth))
            .reduce((sum: number, fee: any) => sum + Number(fee.amount), 0) ||
          paymentsRes.data
            .filter((payment: any) => payment.paidAt?.startsWith(currentMonth))
            .reduce((sum: number, payment: any) => sum + Number(payment.amount), 0);

        const activeStudents = studentsRes.data.filter((s: any) => s.enrollmentStatus === "Active");
        const leftStudents = studentsRes.data.filter(
          (s: any) => s.enrollmentStatus === "Dropped" || s.enrollmentStatus === "Graduated"
        );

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
    critical: "border-red-500/30 bg-red-500/10 text-red-200",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    info: "border-sky-500/30 bg-sky-500/10 text-sky-200",
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  };

  return (
    <PageShell
      title="Admin Workspace Overview"
      subtitle="Comprehensive metrics, attendance monitoring, and operations command."
      breadcrumbs={[{ label: "Workspace" }, { label: "Executive Dashboard" }]}
      actions={
        <div className="flex items-center gap-3">
          <Link
            href="/admin/teachers"
            className="bg-[#E9FFA6] hover:bg-[#ddf58e] text-[#0D0E12] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full flex items-center gap-1.5 shadow-md active:scale-95 transition"
          >
            <span>Current Staff</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      }
    >
      {error ? (
        <div className="rounded-[24px] border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* 5-Column Neo Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Link
          href={metricLinks.students}
          className="rounded-[28px] border border-white/5 bg-[#15161C] p-6 transition-all hover:border-[#E9FFA6]/40 hover:-translate-y-0.5 shadow-lg group relative overflow-hidden"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Students</span>
            <GraduationCap className="w-4 h-4 text-[#E9FFA6] group-hover:scale-110 transition" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
            {loading ? "--" : stats.activeStudents}
          </p>
          <p className="text-xs text-neutral-400 mt-2">
            {loading ? "" : `${stats.leftStudents} archived / alumni`}
          </p>
        </Link>

        {/* Highlight Card: Teachers (matching electric lime accent) */}
        <Link
          href={metricLinks.teachers}
          className="rounded-[28px] border border-transparent bg-[#E9FFA6] text-[#0D0E12] p-6 transition-all hover:bg-[#ddf58e] hover:-translate-y-0.5 shadow-xl group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-800">
              Total Faculty
            </span>
            <Users className="w-4 h-4 text-black group-hover:scale-110 transition" />
          </div>
          <p className="text-3xl font-black text-black mt-3 tracking-tight">
            {loading ? "--" : stats.teachers}
          </p>
          <p className="text-xs font-semibold text-neutral-800 mt-2">Current staff directory →</p>
        </Link>

        <Link
          href={metricLinks.attendance}
          className="rounded-[28px] border border-white/5 bg-[#15161C] p-6 transition-all hover:border-emerald-500/40 hover:-translate-y-0.5 shadow-lg group relative overflow-hidden"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Today Attendance</span>
            <CalendarCheck2 className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
            {loading ? "--" : `${stats.attendanceRate}%`}
          </p>
          <p className="text-xs text-emerald-400 font-medium mt-2">Recorded today</p>
        </Link>

        <Link
          href={metricLinks.fees}
          className="rounded-[28px] border border-white/5 bg-[#15161C] p-6 transition-all hover:border-red-500/40 hover:-translate-y-0.5 shadow-lg group relative overflow-hidden"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Unpaid Fees</span>
            <AlertCircle className="w-4 h-4 text-red-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
            {loading ? "--" : stats.unpaidStudents}
          </p>
          <p className="text-xs text-red-400 font-medium mt-2">Pending dues</p>
        </Link>

        <Link
          href={metricLinks.revenue}
          className="rounded-[28px] border border-white/5 bg-[#15161C] p-6 transition-all hover:border-violet-500/40 hover:-translate-y-0.5 shadow-lg group relative overflow-hidden"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Monthly Revenue</span>
            <TrendingUp className="w-4 h-4 text-[#5245CC] group-hover:scale-110 transition" />
          </div>
          <p className="text-2xl font-extrabold text-white mt-3 tracking-tight truncate">
            {loading ? "--" : `${stats.monthRevenue.toLocaleString()} ₽`}
          </p>
          <p className="text-xs text-neutral-400 mt-2">Collected this cycle</p>
        </Link>
      </div>

      {/* Middle Grid: Alerts & Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Alerts Card */}
        <div className="rounded-[32px] border border-white/5 bg-[#15161C] p-6 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#E9FFA6]" />
              <span>{alerts.length > 0 ? "Attention Required" : "System Health"}</span>
            </h3>
            <span className="text-xs text-neutral-500">Realtime Monitor</span>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-sm text-neutral-400">Loading alerts...</p>
            ) : alerts.length > 0 ? (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-center justify-between rounded-2xl border p-3.5 text-sm transition ${
                    alertStyles[alert.type]
                  }`}
                >
                  <div>
                    <div className="font-semibold text-white">{alert.title}</div>
                    <div className="text-xs opacity-75 mt-0.5">
                      {alert.count} {alert.actionText || "items pending action"}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5 text-sm text-emerald-300">
                All academic nodes & records are synced and operating normally.
              </div>
            )}
          </div>
        </div>

        {/* Academic Activity Card */}
        <div className="rounded-[32px] border border-white/5 bg-[#15161C] p-6 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#5245CC]" />
              <span>Academic Activity</span>
            </h3>
            <Link href="/admin/reports" className="text-xs text-[#E9FFA6] hover:underline">
              View Reports
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {loading ? (
              <p className="text-sm text-neutral-400">Loading activities...</p>
            ) : (
              activities.map((activity) => (
                <div
                  key={activity.id}
                  className="rounded-2xl border border-white/5 bg-[#1B1D25] p-4 hover:border-white/10 transition"
                >
                  <div className="text-xs font-medium text-neutral-400">{activity.label}</div>
                  <div className="text-2xl font-bold text-white mt-1.5">{activity.count}</div>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 text-xs text-neutral-500">
            System automatically calculates batch activity updates every hour.
          </div>
        </div>
      </div>

      {/* Bottom Grid: Payments & Fee Progress */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pure White Card: Recent Payments */}
        <div className="rounded-[32px] bg-white text-neutral-900 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
            <div>
              <h3 className="text-xl font-bold tracking-tight text-neutral-900">Recent Payments</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Direct tuition & fee inflows</p>
            </div>
            <Link
              href="/admin/fees"
              className="text-xs font-bold text-[#5245CC] hover:underline bg-[#5245CC]/10 px-3 py-1.5 rounded-full"
            >
              View all
            </Link>
          </div>

          <div className="mt-4 divide-y divide-neutral-100 text-sm">
            {loading ? (
              <p className="text-sm text-neutral-400 py-3">Loading payments...</p>
            ) : payments.length > 0 ? (
              payments.slice(0, 5).map((payment) => (
                <div key={payment.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-neutral-900">{payment.studentName}</div>
                    <div className="text-xs text-neutral-500">
                      {payment.monthLabel || payment.paidAt}
                    </div>
                  </div>
                  <div className="font-bold text-emerald-600 text-sm">
                    +{Number(payment.amount).toLocaleString()} ₽
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-neutral-400 py-4">No recent payment activity.</p>
            )}
          </div>
        </div>

        {/* Fee Status Summary Card */}
        <div className="rounded-[32px] border border-white/5 bg-[#15161C] p-6 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <h3 className="text-xl font-bold text-white tracking-tight">Collection Summary</h3>
            <span className="text-xs text-neutral-500">Monthly Cycle</span>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-400">Total Invoiced Paid</span>
              <span className="font-extrabold text-[#E9FFA6] text-lg">
                {feeSummary.paidPercent}%
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#20222B] p-0.5">
              <div
                className="h-full bg-gradient-to-r from-[#5245CC] to-[#E9FFA6] rounded-full transition-all duration-500"
                style={{ width: `${feeSummary.paidPercent}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
              <span className="font-medium text-white">{feeSummary.paid} Cleared</span>
              <span>{feeSummary.unpaid} Outstanding</span>
            </div>
          </div>

          <Button
            className="mt-6 w-full rounded-2xl"
            variant="secondary"
            onClick={() => alert("Notification dispatched to outstanding accounts.")}
          >
            Dispatch Fee Notification
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
