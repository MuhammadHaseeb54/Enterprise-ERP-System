"use client";

import { useRef, useState } from "react";
import { apiClient } from "@/lib/api";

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
    ? value.startsWith("http") ? value : `${API_BASE}${value}`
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
      <label className="text-xs text-slate-400 block mb-1">Image</label>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg border border-slate-700 bg-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
          {imgSrc ? (
            <img src={imgSrc} alt="preview" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = ""; }} />
          ) : (
            <span className="text-slate-500 text-xl">👤</span>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium hover:bg-slate-700 transition disabled:opacity-50"
          >
            {uploading ? "Uploading..." : imgSrc ? "Change Image" : "Choose File"}
          </button>
          {imgSrc && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="px-3 py-1 rounded-md text-red-400 text-xs hover:text-red-300 text-left"
            >
              Remove
            </button>
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
    </div>
  );
}
