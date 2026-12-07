"use client";

import { useRef, useState } from "react";
import { apiClient } from "@/lib/api";
import { Upload, Trash2, User } from "lucide-react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001")
  .trim()
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

type Props = {
  value: string;
  onChange: (url: string) => void;
};

export default function ImageUpload({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const imgSrc = value
    ? value.startsWith("http")
      ? value
      : `${API_BASE}${value}`
    : null;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await apiClient.post("/upload/image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onChange(data.url);
    } catch (err) {
      console.error("Upload failed", err);
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <label className="text-xs font-semibold text-slate-600 block mb-1.5">Profile Photo</label>
      <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200/90">
        <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white overflow-hidden flex-shrink-0 flex items-center justify-center shadow-2xs">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt="preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "";
              }}
            />
          ) : (
            <User className="w-5 h-5 text-slate-400" />
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:border-emerald-500 hover:text-emerald-700 transition disabled:opacity-50 shadow-2xs"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? "Uploading..." : imgSrc ? "Change Photo" : "Choose Image"}</span>
          </button>
          {imgSrc && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </div>
    </div>
  );
}
