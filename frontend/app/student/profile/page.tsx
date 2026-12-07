"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";
import { Button } from "@/components/ui/button";
import { GraduationCap, UserCircle, Edit3, Lock } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";
const inputCls =
  "w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ phone: "", address: "", image: "" });

  useEffect(() => {
    apiClient.get("/students/me").then(({ data }) => {
      setProfile(data);
      setForm({
        phone: data.phone || "",
        address: data.address || "",
        image: data.image || "",
      });
    });
  }, []);

  async function save() {
    setSaving(true);
    try {
      await apiClient.put("/students/me", {
        phone: form.phone || undefined,
        address: form.address || undefined,
        image: form.image || undefined,
      });
      const { data } = await apiClient.get("/students/me");
      setProfile(data);
      setEditing(false);
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  if (!profile) {
    return (
      <PageShell title="My Profile" subtitle="View your academic record and contact details.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  const imgSrc = profile.image
    ? profile.image.startsWith("http")
      ? profile.image
      : `${API_BASE}${profile.image}`
    : null;

  const studentName = profile.fullName || profile.user?.name || "Student";

  return (
    <PageShell
      title="My Profile"
      subtitle="View your academic record and update your contact details."
      breadcrumbs={[{ label: "Student", href: "/student/dashboard" }, { label: "Profile" }]}
      actions={
        !editing ? (
          <Button onClick={() => setEditing(true)}>
            <Edit3 className="w-4 h-4" />
            <span>Edit Contact Info</span>
          </Button>
        ) : undefined
      }
    >
      {/* Navy Profile Header Card */}
      <div className="erp-navy-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-5 shadow-md">
        <div className="w-20 h-20 rounded-2xl border-2 border-white/25 bg-white/10 overflow-hidden flex items-center justify-center flex-shrink-0 relative z-10">
          {imgSrc ? (
            <img src={imgSrc} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-extrabold text-white">
              {studentName.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
        <div className="relative z-10">
          <h2 className="text-xl font-extrabold text-white">{studentName}</h2>
          <p className="text-slate-300 text-sm flex items-center gap-1.5">
            <span>{profile.user?.email}</span>
            <Lock className="w-3.5 h-3.5 text-emerald-300" />
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-semibold">
              {profile.enrollmentStatus}
            </span>
            <span className="text-slate-300 font-mono">
              Roll: {profile.rollNumber} • Batch: {profile.batch}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Academic Information (Read-only) */}
        <div className="erp-card p-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
            <GraduationCap className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-[#0F2440]">Academic Information</h3>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {[
              ["Student ID", profile.id ? profile.id.slice(0, 8) + "..." : "—"],
              ["Login Email (Locked)", profile.user?.email || "—"],
              ["Roll Number", profile.rollNumber || "—"],
              ["Batch", profile.batch || "—"],
              ["Classroom", profile.classroom || "—"],
              ["Admission Date", profile.admissionDate || "—"],
              ["Status", profile.enrollmentStatus || "—"],
              ["Monthly Fee", `Rs. ${Number(profile.monthlyFee || 0).toLocaleString()}`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-2.5 gap-4">
                <span className="text-slate-500">{label}</span>
                <span className="text-slate-900 font-semibold text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Personal Contact Information (No Email / Password Change) */}
        <div className="erp-card p-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
            <UserCircle className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-[#0F2440]">Personal Information</h3>
          </div>
          {editing ? (
            <div className="space-y-3.5">
              <ImageUpload
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
              />
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Phone</label>
                <input
                  className={inputCls}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Address</label>
                <input
                  className={inputCls}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <Button onClick={save} disabled={saving} className="flex-1">
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    setEditing(false);
                    setForm({
                      phone: profile.phone || "",
                      address: profile.address || "",
                      image: profile.image || "",
                    });
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {[
                ["Phone", profile.phone || "—"],
                ["Address", profile.address || "—"],
                ["Guardian", profile.guardianName || "—"],
                ["Guardian Phone", profile.guardianPhone || "—"],
                ["Date of Birth", profile.dateOfBirth || "—"],
                ["Gender", profile.gender || "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-2.5 gap-4">
                  <span className="text-slate-500">{label}</span>
                  <span className="text-slate-900 font-semibold text-right">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
