"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";
import { Database, RefreshCw, ExternalLink } from "lucide-react";

type DatasetState = {
  status: "idle" | "loading" | "ready" | "error";
  data: any[];
  error?: string;
  updatedAt?: string;
};

type DatasetDefinition = {
  key: string;
  label: string;
  endpoint: string;
  description: string;
};

type DbViewerProps = {
  title?: string;
  subtitle?: string;
  showAdminLink?: boolean;
  showStandaloneLink?: boolean;
};

const datasets: DatasetDefinition[] = [
  {
    key: "students",
    label: "Students",
    endpoint: "/students",
    description: "Student profiles and enrollment details.",
  },
  {
    key: "teachers",
    label: "Teachers",
    endpoint: "/teachers",
    description: "Staff directory and subjects.",
  },
  {
    key: "fees",
    label: "Fees",
    endpoint: "/fees",
    description: "Student fee status and payments.",
  },
  {
    key: "attendance",
    label: "Attendance",
    endpoint: "/attendance",
    description: "Attendance entries and summaries.",
  },
];

const formatValue = (value: unknown) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "[object]";
    }
  }
  return String(value);
};

const normalizeRows = (data: unknown) => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return [data];
  return [];
};

export default function DbViewer({
  title = "Database Viewer",
  subtitle = "Read-only snapshot of ERP system data.",
  showAdminLink,
  showStandaloneLink,
}: DbViewerProps) {
  const [state, setState] = useState<Record<string, DatasetState>>(() => {
    const initial: Record<string, DatasetState> = {};
    datasets.forEach((dataset) => {
      initial[dataset.key] = { status: "idle", data: [] };
    });
    return initial;
  });

  const fetchDataset = useCallback(async (dataset: DatasetDefinition) => {
    setState((prev) => ({
      ...prev,
      [dataset.key]: { ...prev[dataset.key], status: "loading", error: undefined },
    }));

    try {
      const response = await apiClient.get(dataset.endpoint);
      const rows = normalizeRows(response.data);
      setState((prev) => ({
        ...prev,
        [dataset.key]: {
          status: "ready",
          data: rows,
          updatedAt: new Date().toLocaleTimeString(),
        },
      }));
    } catch (error: any) {
      setState((prev) => ({
        ...prev,
        [dataset.key]: {
          status: "error",
          data: [],
          error: error?.response?.data?.message || "Failed to load data.",
        },
      }));
    }
  }, []);

  const refreshAll = useCallback(() => {
    datasets.forEach((dataset) => {
      fetchDataset(dataset);
    });
  }, [fetchDataset]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const headerActions = useMemo(() => {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {showStandaloneLink ? (
          <Link
            href="/db-viewer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition"
          >
            <span>Open standalone route</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        ) : null}
        {showAdminLink ? (
          <Link
            href="/admin/db-viewer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition"
          >
            <span>Open admin view</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        ) : null}
        <button
          type="button"
          onClick={refreshAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E9F6E] hover:bg-[#057A55] text-white font-semibold shadow-xs transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh all</span>
        </button>
      </div>
    );
  }, [refreshAll, showAdminLink, showStandaloneLink]);

  return (
    <PageShell
      title={title}
      subtitle={subtitle}
      breadcrumbs={[{ label: "System" }, { label: "DB View" }]}
      actions={headerActions}
    >
      <div className="erp-card p-4 text-xs text-slate-600 flex items-center gap-2 bg-blue-50/50 border-blue-200/70">
        <Database className="w-4 h-4 text-[#0F2440] flex-shrink-0" />
        <span>
          Data is read-only. Some entities (like user lists) are not exposed by the backend yet.
        </span>
      </div>

      <div className="grid gap-6">
        {datasets.map((dataset) => {
          const datasetState = state[dataset.key];
          const columns = datasetState?.data?.[0] ? Object.keys(datasetState.data[0]) : [];

          return (
            <section key={dataset.key} className="erp-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F2440]">
                      {dataset.label}{" "}
                      {datasetState?.status === "ready" && (
                        <span className="ml-1.5 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {datasetState.data.length}
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-slate-500">{dataset.description}</p>
                  </div>
                </div>
                {datasetState?.updatedAt && (
                  <div className="text-xs font-mono text-slate-400">
                    Updated: {datasetState.updatedAt}
                  </div>
                )}
              </div>

              {datasetState?.status === "loading" && (
                <p className="text-sm text-slate-400 py-8 text-center">Loading...</p>
              )}

              {datasetState?.status === "error" && (
                <p className="text-sm text-rose-600 py-8 text-center">{datasetState.error}</p>
              )}

              {datasetState?.status === "ready" && datasetState.data.length === 0 && (
                <p className="text-sm text-slate-400 py-8 text-center">No records found.</p>
              )}

              {datasetState?.status === "ready" && datasetState.data.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-100">
                      <tr>
                        {columns.map((column) => (
                          <th key={column} className="py-3 px-4 font-semibold whitespace-nowrap">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {datasetState.data.map((row, index) => (
                        <tr
                          key={row?.id || `${dataset.key}-${index}`}
                          className="hover:bg-slate-50/80 transition"
                        >
                          {columns.map((column) => (
                            <td
                              key={column}
                              className="py-2.5 px-4 text-slate-700 max-w-xs truncate"
                            >
                              {formatValue((row as Record<string, unknown>)[column])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </PageShell>
  );
}
