"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { DifficultyBadge } from "@/components/badges";

export interface ProblemRow {
  id: string;
  problemNumber: number;
  title: string;
  difficulty: string;
}

const FILTERS = ["ALL", "EASY", "MEDIUM", "HARD"] as const;
type Filter = (typeof FILTERS)[number];

export default function ProblemTable({ problems }: { problems: ProblemRow[] }) {
  const { user, solved, attempted } = useAuth();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems.filter(
      (p) =>
        (filter === "ALL" || p.difficulty.toUpperCase() === filter) &&
        (!q || p.title.toLowerCase().includes(q) || String(p.problemNumber) === q),
    );
  }, [problems, query, filter]);

  const solvedCount = problems.filter((p) => solved.has(p.id)).length;

  return (
    <>
      {user && problems.length > 0 && (
        <div className="card mb-6 p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-slate-300">Your progress</span>
            <span className="text-slate-400">
              {solvedCount} / {problems.length} solved
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-ink transition-all"
              style={{ width: `${(solvedCount / problems.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title or number"
          className="input max-w-xs"
        />
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 text-sm transition ${
                filter === f ? "bg-ink text-paper" : "text-slate-400 hover:text-slate-100"
              }`}
            >
              {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          {problems.length === 0
            ? "No problems yet. Run the seed script to add some."
            : "No problems match your search."}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-[2.5rem_1fr_5.5rem] gap-3 border-b border-slate-700/60 px-4 py-2 text-xs uppercase tracking-wide text-slate-500">
            <span>Status</span>
            <span>Title</span>
            <span className="text-right">Difficulty</span>
          </div>
          <ul className="divide-y divide-slate-800">
            {visible.map((problem) => (
              <li key={problem.id}>
                <Link
                  href={`/problems/${problem.id}`}
                  className="grid grid-cols-[2.5rem_1fr_5.5rem] items-center gap-3 px-4 py-3 transition hover:bg-slate-800/50"
                >
                  <StatusIcon
                    solved={solved.has(problem.id)}
                    attempted={attempted.has(problem.id)}
                  />
                  <span className="truncate">
                    <span className="mr-2 text-slate-500">{problem.problemNumber}.</span>
                    {problem.title}
                  </span>
                  <span className="text-right">
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function StatusIcon({ solved, attempted }: { solved: boolean; attempted: boolean }) {
  if (solved) {
    return (
      <span title="Solved" className="text-emerald-400">
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-label="Solved">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 10-1.4 1.4l2 2a1 1 0 001.4 0l4-4z"
          />
        </svg>
      </span>
    );
  }

  if (attempted) {
    return (
      <span title="Attempted" className="text-amber-400">
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-label="Attempted"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.5 1.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  return <span className="ml-1.5 h-3 w-3 rounded-full border border-slate-600" aria-hidden />;
}
