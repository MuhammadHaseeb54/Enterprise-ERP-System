"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Save, CheckCircle2, UserCircle, Lock } from "lucide-react";

const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition";

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function loadProfile() {
    try {
      const { data } = await apiClient.get("/users/profile");
      setProfile(data);
      setName(data.name || "");
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await apiClient.put("/users/profile", { name: name.trim() });
      await loadProfile();
      setSavedMsg("Profile updated successfully.");
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  }

  if (!profile) {
    return (
      <PageShell title="Profile" subtitle="View your administrator account details.">
        <div className="erp-card p-12 text-center text-slate-400 text-sm">Loading...</div>
      </PageShell>
    );
  }

  const initials = (profile.name || "AD")
    .split(" ")
    .map((w: string) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <PageShell
      title="Profile"
      subtitle="View your administrator account details."
      breadcrumbs={[{ label: "Admin", href: "/admin/dashboard" }, { label: "Profile" }]}
    >
      {/* Hero Navy Banner */}
      <div className="erp-navy-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 text-white font-extrabold text-xl flex items-center justify-center flex-shrink-0">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">{profile.name}</h2>
            <p className="text-sm text-slate-300">{profile.email}</p>
            <span className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold capitalize">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{profile.role} Account</span>
            </span>
          </div>
        </div>
      </div>

      {/* Account Details Card (Login Email & Password Locked) */}
      <div className="erp-card p-6 max-w-2xl">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-5">
          <UserCircle className="w-4 h-4 text-emerald-600" />
          <h3 className="text-base font-bold text-[#0F2440]">Account Details</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1.5">Full Name</label>
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1.5 flex items-center gap-1.5">
              <span>Registered Login Email</span>
              <Lock className="w-3 h-3 text-slate-400" />
            </label>
            <input
              className={`${inputCls} opacity-70 cursor-not-allowed bg-slate-100`}
              type="email"
              value={profile.email || ""}
              disabled
              readOnly
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Login email and password are fixed once registered and cannot be changed.
            </p>
          </div>

          {savedMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2 animate-erp-fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}

          <Button type="submit" disabled={saving}>
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Name"}</span>
          </Button>
        </form>
      </div>
    </PageShell>
  );
}
