"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import {
  Users,
  GraduationCap,
  CalendarCheck2,
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Bell,
  Wallet,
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

function SemiGauge({ percent, label }: { percent: number; label: string }) {
  const [animatedPct, setAnimatedPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(Math.max(0, Math.min(100, percent))), 120);
    return () => clearTimeout(t);
  }, [percent]);

  const r = 54;
  const circ = Math.PI * r;
  const dash = (animatedPct / 100) * circ;

  return (
    <div className="flex flex-col items-center justify-center">
      <svg width="144" height="86" viewBox="0 0 144 86" className="overflow-visible">
        <defs>
          <linearGradient id="adminGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <path
          d="M 18 74 A 54 54 0 0 1 126 74"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 18 74 A 54 54 0 0 1 126 74"
          fill="none"
          stroke="url(#adminGaugeGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{
            transition: "stroke-dasharray 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
            filter: "drop-shadow(0 3px 6px rgba(16, 185, 129, 0.25))",
          }}
        />
        <text x="72" y="64" textAnchor="middle" fill="#0F2440" fontSize="24" fontWeight="800">
          {animatedPct}%
        </text>
        <text x="72" y="81" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="600">
          {label}
        </text>
      </svg>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuthStore();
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
            .map((fee: any) => fee.studentId)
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
    []
  );

  const alertStyles: Record<AlertItem["type"], string> = {
    critical: "border-rose-200 bg-rose-50/80 text-rose-800",
    warning: "border-amber-200 bg-amber-50/80 text-amber-800",
    info: "border-blue-200 bg-blue-50/80 text-blue-800",
    success: "border-emerald-200 bg-emerald-50/80 text-emerald-800",
  };

  return (
    <PageShell
      title={`Hello, ${user?.name || "Admin"}!`}
      subtitle="System overview, live attendance performance, and financial metrics."
      breadcrumbs={[{ label: "Admin" }, { label: "Dashboard" }]}
      actions={
        <>
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold shadow-2xs transition"
          >
            <GraduationCap className="w-4 h-4 text-[#0F2440]" />
            <span>Students</span>
          </Link>
          <Link
            href="/admin/reports"
            className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold shadow-sm shadow-emerald-600/20 transition"
          >
            <span>View Reports</span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </>
      }
    >
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-2.5 font-medium animate-erp-fade-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Top Row: 4 KPI Stat Cards + Animated Semi-Donut Gauge */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            href={metricLinks.students}
            className="erp-card erp-card-interactive erp-tint-emerald p-5 group flex flex-col justify-between animate-erp-fade-up erp-delay-1"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200/70">
                Active
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Active Students</p>
              {loading ? (
                <div className="h-7 w-16 erp-skeleton mt-1.5" />
              ) : (
                <p className="text-2xl font-extrabold text-[#0F2440] mt-1">
                  {stats.activeStudents}
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-1">
                {loading ? "Loading..." : `${stats.leftStudents} dropped/graduated`}
              </p>
            </div>
          </Link>

          <Link
            href={metricLinks.teachers}
            className="erp-card erp-card-interactive erp-tint-sky p-5 group flex flex-col justify-between animate-erp-fade-up erp-delay-2"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-sky-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-100/80 text-sky-800 border border-sky-200/70">
                Faculty
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Total Teachers</p>
              {loading ? (
                <div className="h-7 w-16 erp-skeleton mt-1.5" />
              ) : (
                <p className="text-2xl font-extrabold text-[#0F2440] mt-1">{stats.teachers}</p>
              )}
              <p className="text-[11px] text-slate-500 mt-1">Active teaching staff</p>
            </div>
          </Link>

          <Link
            href={metricLinks.fees}
            className="erp-card erp-card-interactive erp-tint-rose p-5 group flex flex-col justify-between animate-erp-fade-up erp-delay-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <AlertCircle className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-100/80 text-rose-800 border border-rose-200/70">
                Pending
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">Unpaid Fees</p>
              {loading ? (
                <div className="h-7 w-16 erp-skeleton mt-1.5" />
              ) : (
                <p className="text-2xl font-extrabold text-[#0F2440] mt-1">
                  {stats.unpaidStudents}
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-1">Students with dues</p>
            </div>
          </Link>

          <Link
            href={metricLinks.revenue}
            className="erp-navy-card rounded-2xl p-5 hover:-translate-y-0.5 transition group flex flex-col justify-between shadow-md animate-erp-fade-up erp-delay-4"
          >
            <div className="flex items-center justify-between relative z-10">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400/30 to-cyan-400/25 border border-white/15 text-emerald-300 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Wallet className="w-5 h-5" />
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="mt-4 relative z-10">
              <p className="text-xs font-medium text-slate-300">This Month Revenue</p>
              <p className="text-xl font-extrabold text-white mt-1 truncate">
                {loading ? "--" : `PKR ${stats.monthRevenue.toLocaleString()}`}
              </p>
              <p className="text-[11px] text-emerald-300/90 mt-1">Fees collected</p>
            </div>
          </Link>
        </div>

        {/* Semi-Donut Attendance Gauge Card */}
        <Link
          href={metricLinks.attendance}
          className="lg:col-span-3 erp-card erp-card-interactive erp-tint-violet p-5 flex flex-col items-center justify-between animate-erp-fade-up erp-delay-5"
        >
          <div className="w-full flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-[#0F2440] uppercase tracking-wider">
              Today Attendance
            </span>
            <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
          </div>
          <SemiGauge percent={loading ? 0 : stats.attendanceRate} label="Present Rate" />
          <span className="text-[11px] text-indigo-700 font-semibold mt-2">
            View attendance log →
          </span>
        </Link>
      </div>

      {/* Middle Row: Alerts & Academic Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-2">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0F2440] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-emerald-600" />
              <span>{alerts.length > 0 ? "Alerts & Attention Required" : "System Status"}</span>
            </h3>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/70">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Monitor
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {loading ? (
              <div className="space-y-2.5">
                <div className="h-14 erp-skeleton" />
                <div className="h-14 erp-skeleton" />
              </div>
            ) : alerts.length > 0 ? (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition hover:scale-[1.01] ${
                    alertStyles[alert.type]
                  }`}
                >
                  <div>
                    <div className="font-bold">{alert.title}</div>
                    <div className="text-xs opacity-85 mt-0.5">
                      {alert.count} {alert.actionText || "items"}
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/70">
                    {alert.count}
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-800 flex items-center gap-2.5 font-medium">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>All systems operating normally.</span>
              </div>
            )}
          </div>
        </div>

        <div className="erp-card p-6 animate-erp-fade-up erp-delay-3">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0F2440] flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>Academic Activity</span>
            </h3>
            <Link
              href="/admin/reports"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View in Reports →
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {loading ? (
              <>
                <div className="h-20 erp-skeleton" />
                <div className="h-20 erp-skeleton" />
              </>
            ) : activities.length > 0 ? (
              activities.map((activity, idx) => {
                const accents = [
                  "bg-emerald-50 border-emerald-100 text-emerald-700",
                  "bg-blue-50 border-blue-100 text-blue-700",
                  "bg-amber-50 border-amber-100 text-amber-700",
                  "bg-indigo-50 border-indigo-100 text-indigo-700",
                ];
                return (
                  <div
                    key={activity.id}
                    className={`rounded-xl border p-4 transition-transform duration-200 hover:-translate-y-0.5 ${
                      accents[idx % accents.length]
                    }`}
                  >
                    <div className="text-xs font-semibold opacity-90">{activity.label}</div>
                    <div className="text-2xl font-extrabold text-[#0F2440] mt-1">
                      {activity.count}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-400 py-4 col-span-2">
                No academic activity recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Payments & Fee Status Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="erp-card p-6 animate-erp-fade-up erp-delay-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#0F2440]">Recent Payments</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest student fee transactions</p>
            </div>
            <Link
              href="/admin/fees"
              className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition"
            >
              View all
            </Link>
          </div>

          <div className="mt-3 divide-y divide-slate-100 text-sm">
            {loading ? (
              <div className="space-y-2.5 pt-2">
                <div className="h-12 erp-skeleton" />
                <div className="h-12 erp-skeleton" />
              </div>
            ) : payments.length > 0 ? (
              payments.slice(0, 5).map((payment, idx) => {
                const avatarGradients = [
                  "from-emerald-500 to-teal-500",
                  "from-sky-500 to-indigo-500",
                  "from-violet-500 to-purple-500",
                  "from-amber-500 to-orange-500",
                  "from-rose-500 to-pink-500",
                ];
                return (
                <div
                  key={payment.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-emerald-50/40 px-2.5 -mx-2.5 rounded-xl transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full bg-gradient-to-br ${
                        avatarGradients[idx % avatarGradients.length]
                      } text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-xs`}
                    >
                      {(payment.studentName || "S").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">
                        {payment.studentName}
                      </div>
                      <div className="text-xs text-slate-400">
                        {payment.monthLabel || payment.paidAt}
                      </div>
                    </div>
                  </div>
                  <div className="font-bold text-emerald-600 whitespace-nowrap">
                    +PKR {Number(payment.amount).toLocaleString()}
                  </div>
                </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-400 py-6 text-center">No recent payments.</p>
            )}
          </div>
        </div>

        <div className="erp-card p-6 flex flex-col justify-between animate-erp-fade-up erp-delay-5">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#0F2440]">Fee Status Summary</h3>
                <p className="text-xs text-slate-500 mt-0.5">Overall tuition collection progress</p>
              </div>
              <span className="text-lg font-extrabold text-emerald-600">
                {feeSummary.paidPercent}%
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
                <span>Collection Progress</span>
                <span>
                  {feeSummary.paid} / {feeSummary.paid + feeSummary.unpaid} Invoices
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200/70">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 rounded-full animate-erp-bar transition-all duration-700"
                  style={{ width: `${feeSummary.paidPercent}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3.5">
                  <div className="text-xs font-medium text-emerald-700">Paid</div>
                  <div className="text-xl font-extrabold text-emerald-800 mt-0.5">
                    {feeSummary.paid}
                  </div>
                </div>
                <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-3.5">
                  <div className="text-xs font-medium text-rose-700">Unpaid</div>
                  <div className="text-xl font-extrabold text-rose-800 mt-0.5">
                    {feeSummary.unpaid}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Button
            className="mt-5 w-full"
            variant="navy"
            onClick={() => alert("Fee reminders sent to pending accounts.")}
          >
            <Bell className="w-4 h-4 text-emerald-400" />
            <span>Send fee reminder</span>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
