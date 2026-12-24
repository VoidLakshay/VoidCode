"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { VerdictBadge } from "@/components/badges";
import { apiFetch } from "@/lib/apiFetch";

interface Row {
  id: string;
  problemId: string;
  language: string;
  status: string;
  verdict: string | null;
  executionTime: number | null;
  createdAt: string;
}

const PAGE_SIZE = 15;

export default function SubmissionsList({ titles }: { titles: Record<string, string> }) {
  const { user, loading: authLoading } = useAuth();
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    async function load() {
      setState("loading");
      try {
        const res = await apiFetch(`/api/submissions?page=${page}&limit=${PAGE_SIZE}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (cancelled) return;
        setRows(data.submissions);
        setTotalPages(Math.max(1, data.pagination.totalPages));
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, page]);

  if (authLoading) {
    return <div className="card h-40 animate-pulse" />;
  }

  if (!user) {
    return (
      <div className="card p-10 text-center">
        <p className="mb-4 text-slate-300">Login to see your submissions.</p>
        <Link href="/login?next=/submissions" className="btn-primary">
          Login
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="card p-10 text-center text-rose-400">
        Could not load submissions. Try again.
      </div>
    );
  }

  if (state === "ready" && rows.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="mb-4 text-slate-400">You have not submitted anything yet.</p>
        <Link href="/problems" className="btn-primary">
          Solve a problem
        </Link>
      </div>
    );
  }

  return (
    <>
      <div
        className={`card overflow-x-auto transition-opacity ${state === "loading" ? "opacity-60" : ""}`}
      >
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="border-b border-slate-700/60 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Problem</th>
              <th className="px-4 py-2 font-medium">Verdict</th>
              <th className="px-4 py-2 font-medium">Language</th>
              <th className="px-4 py-2 text-right font-medium">Runtime</th>
              <th className="px-4 py-2 text-right font-medium">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <Link href={`/problems/${row.problemId}`} className="hover:text-emerald-300">
                    {titles[row.problemId] ?? "Unknown problem"}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <VerdictBadge verdict={row.verdict} status={row.status} />
                </td>
                <td className="px-4 py-3 text-slate-400">{row.language}</td>
                <td className="px-4 py-3 text-right text-slate-400">
                  {row.executionTime != null ? `${row.executionTime} ms` : "-"}
                </td>
                <td className="px-4 py-3 text-right text-slate-500">
                  {new Date(row.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {state === "loading" && rows.length === 0 && (
              <tr>
                <td colSpan={5} className="h-40 animate-pulse" />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
          <button
            onClick={() => setPage((p) => p - 1)}
            disabled={page <= 1}
            className="btn-ghost px-3 py-1.5"
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages}
            className="btn-ghost px-3 py-1.5"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
