import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import ProblemTable from "@/components/ProblemTable";

export const metadata: Metadata = { title: "Problems" };

// Read from the DB on every request instead of at build time.
export const dynamic = "force-dynamic";

export default async function ProblemsPage() {
  const problems = await prisma.problem.findMany({
    orderBy: { problemNumber: "asc" },
    select: {
      id: true,
      problemNumber: true,
      title: true,
      difficulty: true,
    },
  });

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Problems</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">
        Pick one, write a solution, and ask Ducky when you get stuck.
      </p>

      <ProblemTable problems={problems} />
    </main>
  );
}
