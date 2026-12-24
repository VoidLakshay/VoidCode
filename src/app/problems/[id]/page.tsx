import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Workspace from "@/components/Workspace";

export const dynamic = "force-dynamic";

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const problem = await prisma.problem.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      difficulty: true,
      description: true,
      constraints: true,
      // Only the public examples; hidden tests never leave the server.
      testCases: {
        where: { isHidden: false },
        select: { id: true, input: true, expectedOutput: true },
      },
    },
  });

  if (!problem) {
    notFound();
  }

  return <Workspace key={problem.id} problem={problem} />;
}
