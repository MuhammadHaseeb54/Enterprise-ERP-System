"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { apiClient } from "@/lib/api";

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
  if (value === null || value === undefined) return "-";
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
          updatedAt: new Date().toLocaleString(),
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
      <div className="flex flex-wrap gap-2 text-xs text-slate-300">
        {showStandaloneLink ? (
          <Link href="/db-viewer" className="px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800">
            Open standalone route
          </Link>
        ) : null}
        {showAdminLink ? (
          <Link href="/admin/db-viewer" className="px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800">
            Open admin view
          </Link>
        ) : null}
        <button
          onClick={refreshAll}
          className="px-3 py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
        >
          Refresh all
        </button>
      </div>
    );
  }, [refreshAll, showAdminLink, showStandaloneLink]);

  return (
    <PageShell title={title} subtitle={subtitle}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="text-sm text-slate-300">
            Data is read-only. Some entities (like user lists) are not exposed by the backend yet.
          </div>
          {headerActions}
        </div>

        <div className="grid gap-6">
          {datasets.map((dataset) => {
            const datasetState = state[dataset.key];
            const columns = datasetState?.data?.[0] ? Object.keys(datasetState.data[0]) : [];

            return (
              <section
                key={dataset.key}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">{dataset.label}</h2>
                    <p className="text-xs text-slate-400 mt-1">{dataset.description}</p>
                  </div>
                  <div className="text-xs text-slate-400">
                    {datasetState?.updatedAt ? `Updated: ${datasetState.updatedAt}` : ""}
                  </div>
                </div>

                {datasetState?.status === "loading" ? (
                  <p className="text-sm text-slate-300 mt-4">Loading...</p>
                ) : null}

                {datasetState?.status === "error" ? (
                  <p className="text-sm text-red-400 mt-4">{datasetState.error}</p>
                ) : null}

                {datasetState?.status === "ready" && datasetState.data.length === 0 ? (
                  <p className="text-sm text-slate-300 mt-4">No records found.</p>
                ) : null}

                {datasetState?.status === "ready" && datasetState.data.length > 0 ? (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800">
                    <table className="min-w-full text-sm">
                      <thead className="text-left text-slate-400">
                        <tr>
                          {columns.map((column) => (
                            <th key={column} className="p-3">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {datasetState.data.map((row, index) => (
                          <tr key={row?.id || `${dataset.key}-${index}`} className="border-t border-slate-800">
                            {columns.map((column) => (
                              <td key={column} className="p-3 text-slate-200">
                                {formatValue((row as Record<string, unknown>)[column])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}
