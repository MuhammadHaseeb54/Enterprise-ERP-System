"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { register as registerApi } from "@/lib/api";
import {
  UserPlus,
  Users,
  GraduationCap,
  Mail,
  Lock,
  User,
  Phone,
  BookOpen,
  Hash,
  Layers,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

const inputCls =
  "w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "teacher" ? "teacher" : "student";

  const [role, setRole] = useState<"teacher" | "student">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [batch, setBatch] = useState("2026-A");
  const [classroom, setClassroom] = useState("");
  const [subjects, setSubjects] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await registerApi({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        phone: phone.trim() || undefined,
        ...(role === "student"
          ? {
              rollNumber: rollNumber.trim() || undefined,
              batch: batch.trim() || undefined,
              classroom: classroom.trim() || undefined,
            }
          : {
              subjects: subjects.trim() || undefined,
            }),
      });

      const targetPortal =
        role === "teacher" ? "/auth/teacher/login" : "/auth/student/login";
      router.push(
        `${targetPortal}?registered=1&email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(
        typeof msg === "string"
          ? msg
          : Array.isArray(msg)
          ? msg.join(", ")
          : "Registration failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-10 erp-canvas-auth relative overflow-hidden">
      <div className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none animate-erp-float" />
      <div
        className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none animate-erp-float"
        style={{ animationDelay: "2.2s" }}
      />
      <div
        className="absolute top-1/3 -right-20 w-72 h-72 rounded-full bg-pink-300/18 blur-3xl pointer-events-none animate-erp-float"
        style={{ animationDelay: "4s" }}
      />

      <div className="relative w-full max-w-lg space-y-4 z-10 animate-erp-scale-in">
        {/* Role Switcher */}
        <div className="bg-white/80 backdrop-blur-xl border border-white/90 rounded-2xl p-1.5 shadow-lg shadow-indigo-950/5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRole("student");
              setError("");
            }}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              role === "student"
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/25"
                : "text-slate-600 hover:bg-white/90 hover:text-[#0F2440]"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Register as Student</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole("teacher");
              setError("");
            }}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              role === "teacher"
                ? "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-sm shadow-teal-600/25"
                : "text-slate-600 hover:bg-white/90 hover:text-[#0F2440]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Register as Teacher</span>
          </button>
        </div>

        {/* Main Registration Card */}
        <div className="relative overflow-hidden bg-white/88 backdrop-blur-xl border border-white/90 rounded-2xl shadow-2xl shadow-indigo-950/10 p-7 sm:p-8 space-y-5">
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
              role === "teacher"
                ? "from-teal-400 via-emerald-500 to-amber-400"
                : "from-indigo-500 via-violet-500 to-pink-400"
            }`}
          />
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div
              className={`w-13 h-13 rounded-2xl ${
                role === "teacher"
                  ? "bg-gradient-to-br from-teal-500 via-emerald-500 to-amber-400"
                  : "bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500"
              } text-white flex items-center justify-center shadow-lg`}
            >
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <p
                className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                  role === "teacher" ? "text-teal-600" : "text-indigo-600"
                }`}
              >
                Account Registration
              </p>
              <h1 className="text-2xl font-extrabold text-[#0F2440] tracking-tight mt-0.5">
                {role === "teacher" ? "Create Teacher Account" : "Create Student Account"}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Set your specific login email and password. Credentials are locked after
                registration.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === "teacher" ? "e.g. Sarah Ahmed" : "e.g. Ali Hassan"}
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Login Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={role === "teacher" ? "teacher@school.edu" : "student@school.edu"}
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Password (min 6 chars) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    minLength={6}
                    className={`${inputCls} pr-10`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    minLength={6}
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 ..."
                    className={inputCls}
                  />
                </div>
              </div>

              {role === "teacher" ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Subjects Taught
                  </label>
                  <div className="relative">
                    <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={subjects}
                      onChange={(e) => setSubjects(e.target.value)}
                      placeholder="e.g. Math, Physics"
                      className={inputCls}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Roll Number *
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="e.g. STD-2026-002"
                        pattern="[A-Za-z0-9-]+"
                        title="Alphanumeric and hyphens only"
                        className={inputCls}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Batch *
                    </label>
                    <div className="relative">
                      <Layers className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        placeholder="e.g. 2026-A"
                        className={inputCls}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Classroom
                    </label>
                    <div className="relative">
                      <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={classroom}
                        onChange={(e) => setClassroom(e.target.value)}
                        placeholder="e.g. 10-A"
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 animate-erp-fade-in">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`group w-full py-3 rounded-xl ${
                role === "teacher"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 shadow-teal-600/25"
                  : "bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 hover:brightness-110 shadow-indigo-600/25"
              } text-white font-semibold text-sm transition-all shadow-md hover:shadow-lg active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer`}
            >
              <span>
                {loading
                  ? "Registering..."
                  : `Register ${role === "teacher" ? "Teacher" : "Student"} Account`}
              </span>
              <ArrowRight className="w-4 h-4 text-emerald-300 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href={role === "teacher" ? "/auth/teacher/login" : "/auth/student/login"}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Already registered? Sign in</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Portal</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA]">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
