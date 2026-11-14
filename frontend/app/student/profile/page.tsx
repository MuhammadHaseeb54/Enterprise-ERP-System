"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import ImageUpload from "@/components/ImageUpload";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:3001";
const F = "px-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-slate-100 text-sm w-full";

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pwMode, setPwMode] = useState(false);
  const [form, setForm] = useState({ phone: "", address: "", personalEmail: "", image: "" });
  const [pwForm, setPwForm] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    apiClient.get("/students/me").then(({ data }) => {
      setProfile(data);
      setForm({ phone: data.phone || "", address: data.address || "", personalEmail: data.personalEmail || "", image: data.image || "" });
    });
  }, []);

  async function save() {
    setSaving(true);
    try {
      await apiClient.put("/students/me", { phone: form.phone || undefined, address: form.address || undefined, personalEmail: form.personalEmail || undefined, image: form.image || undefined });
      const { data } = await apiClient.get("/students/me");
      setProfile(data);
      setEditing(false);
    } catch (e) { console.error(e); }
    setSaving(false);
  }

  async function savePassword() {
    if (pwForm.newPassword !== pwForm.confirm) { setPwError("Passwords do not match."); return; }
    if (pwForm.newPassword.length < 6) { setPwError("Min 6 characters."); return; }
    setPwError(""); setSaving(true);
    try {
      await apiClient.post("/users/change-password", { oldPassword: pwForm.oldPassword, newPassword: pwForm.newPassword });
      setPwMode(false); setPwForm({ oldPassword: "", newPassword: "", confirm: "" });
    } catch (e: any) { setPwError(e?.response?.data?.message || "Failed to change password."); }
    setSaving(false);
  }

  if (!profile) return <PageShell title="Profile" subtitle=""><div className="flex items-center justify-center h-64 text-slate-400">Loading...</div></PageShell>;

  const imgSrc = profile.image ? (profile.image.startsWith("http") ? profile.image : `${API_BASE}${profile.image}`) : null;

  return (
    <PageShell title="My Profile" subtitle="View and update your personal information.">
      {/* Header */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-full border-2 border-slate-700 bg-slate-800 overflow-hidden flex items-center justify-center flex-shrink-0">
            {imgSrc ? <img src={imgSrc} alt="" className="w-full h-full object-cover" /> : <span className="text-4xl">👤</span>}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{profile.fullName || profile.user?.name}</h2>
            <p className="text-slate-400 text-sm">{profile.user?.email}</p>
            <p className="text-slate-500 text-xs mt-1">Roll: {profile.rollNumber} • Batch: {profile.batch} • {profile.enrollmentStatus}</p>
          </div>
          <div className="ml-auto flex gap-2">
            {!editing && <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400">Edit Profile</button>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Personal Info (read-only) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">📋 Academic Information</h3>
          <div className="space-y-3 text-sm">
            {[
              ["Student ID", profile.id?.slice(0,8) + "..."],
              ["Academy Email", profile.user?.email],
              ["Roll Number", profile.rollNumber],
              ["Batch", profile.batch],
              ["Classroom", profile.classroom || "—"],
              ["Admission Date", profile.admissionDate || "—"],
              ["Status", profile.enrollmentStatus],
              ["Monthly Fee", `Rs. ${Number(profile.monthlyFee||0).toLocaleString()}`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">{label}</span>
                <span className="text-slate-200 font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Editable Fields */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">✏️ Personal Information</h3>
          {editing ? (
            <div className="space-y-3">
              <ImageUpload value={form.image} onChange={url => setForm({ ...form, image: url })} />
              <div><label className="text-xs text-slate-400 block mb-1">Phone</label><input className={F} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="text-xs text-slate-400 block mb-1">Address</label><input className={F} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
              <div><label className="text-xs text-slate-400 block mb-1">Personal Email</label><input className={F} type="email" value={form.personalEmail} onChange={e => setForm({ ...form, personalEmail: e.target.value })} /></div>
              <div className="flex gap-2 pt-2">
                <button onClick={save} disabled={saving} className="flex-1 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50">{saving ? "Saving..." : "Save Changes"}</button>
                <button onClick={() => { setEditing(false); setForm({ phone: profile.phone||"", address: profile.address||"", personalEmail: profile.personalEmail||"", image: profile.image||"" }); }} className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-sm hover:bg-slate-700">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              {[
                ["Phone", profile.phone || "—"],
                ["Address", profile.address || "—"],
                ["Personal Email", profile.personalEmail || "—"],
                ["Guardian", profile.guardianName || "—"],
                ["Guardian Phone", profile.guardianPhone || "—"],
                ["Date of Birth", profile.dateOfBirth || "—"],
                ["Gender", profile.gender || "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-slate-200">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Change Password */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-300">🔐 Security</h3>
          {!pwMode && <button onClick={() => setPwMode(true)} className="text-xs text-emerald-400 hover:text-emerald-300">Change Password</button>}
        </div>
        {pwMode ? (
          <div className="grid md:grid-cols-3 gap-3">
            <div><label className="text-xs text-slate-400 block mb-1">Current Password</label><input className={F} type="password" value={pwForm.oldPassword} onChange={e => setPwForm({ ...pwForm, oldPassword: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 block mb-1">New Password</label><input className={F} type="password" value={pwForm.newPassword} onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })} /></div>
            <div><label className="text-xs text-slate-400 block mb-1">Confirm Password</label><input className={F} type="password" value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} /></div>
            {pwError && <p className="md:col-span-3 text-xs text-red-400">{pwError}</p>}
            <div className="md:col-span-3 flex gap-2">
              <button onClick={savePassword} disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50">{saving ? "..." : "Update Password"}</button>
              <button onClick={() => { setPwMode(false); setPwError(""); }} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 text-sm hover:bg-slate-700">Cancel</button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Your password is encrypted and secure.</p>
        )}
      </div>
    </PageShell>
  );
}
