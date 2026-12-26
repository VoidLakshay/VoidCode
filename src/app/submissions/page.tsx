import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import SubmissionsList from "@/components/SubmissionsList";

export const metadata: Metadata = { title: "My submissions" };

export const dynamic = "force-dynamic";

export default async function SubmissionsPage() {
  // Titles only (public data). The submissions themselves load per user in the browser.
  const problems = await prisma.problem.findMany({ select: { id: true, title: true } });
  const titles = Object.fromEntries(problems.map((p) => [p.id, p.title]));

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <h1 className="text-4xl font-semibold tracking-tight">My submissions</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">Everything you have run, newest first.</p>

      <SubmissionsList titles={titles} />
    </main>
  );
}
