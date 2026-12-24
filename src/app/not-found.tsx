import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <p className="font-mono text-5xl font-semibold text-emerald-400">404</p>
      <h1 className="text-xl font-semibold">Nothing here</h1>
      <p className="max-w-sm text-sm text-slate-400">
        This page or problem does not exist. Maybe the link is old.
      </p>
      <Link href="/problems" className="btn-primary">
        Back to problems
      </Link>
    </main>
  );
}
