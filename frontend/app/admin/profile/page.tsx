"use client";

import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: "", email: "" });

  async function loadProfile() {
    const { data } = await apiClient.get("/users/profile");
    setProfile(data);
    setForm({ name: data.name, email: data.email });
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await apiClient.put("/users/profile", form);
    loadProfile();
  }

  if (!profile) return null;

  return (
    <PageShell title="Profile" subtitle="Update your admin account details.">
      <form onSubmit={handleSubmit} className="grid gap-3 max-w-xl bg-slate-900/60 p-5 rounded-xl border border-slate-800">
        <input
          className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Full name"
        />
        <input
          className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="Email"
        />
        <button type="submit" className="py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400">
          Save changes
        </button>
      </form>
    </PageShell>
  );
}
