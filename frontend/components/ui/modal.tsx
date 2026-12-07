"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function Modal({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div
        className="fixed inset-0 bg-[#0B1B34]/45 backdrop-blur-sm animate-erp-fade-in"
        onClick={onClose}
      />
      <div
        ref={modalRef}
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-white/80 bg-white/95 backdrop-blur-xl text-slate-900 shadow-2xl shadow-indigo-950/20 z-10 animate-erp-scale-in"
      >
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-sky-500 to-indigo-500 flex-shrink-0" />
        <div className="overflow-y-auto p-6 sm:p-7">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-extrabold tracking-tight text-[#0F2440]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-50 flex items-center justify-center text-slate-500 hover:text-rose-600 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div>{children}</div>
        </div>
      </div>
    </div>
  );
}
