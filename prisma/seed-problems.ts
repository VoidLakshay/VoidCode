// Adds the practice problems and their test cases to the database.
//
//   npm run db:seed            -> writes to the database in DATABASE_URL
//   DRY_RUN=1 npm run db:seed  -> only checks the problems, touches nothing
//
// The problems are in prisma/problems, one file per topic. Expected outputs are computed by the
// reference solutions there, so they cannot drift from the problem statements.
// Problems that are already in the database (same slug) are skipped, never changed.
import "dotenv/config";
import { PROBLEMS } from "./problems";
import type { ProblemSeed } from "./problems/types";

// Same rule as in src/app/api/problems/route.ts.
const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

/** Turns one problem into database rows. Throws when an example and the solution disagree. */
function prepare(problem: ProblemSeed) {
  const { title, statement, input, output, examples, hidden, solve } = problem;

  for (const [exampleInput, expected] of examples) {
    const actual = solve(exampleInput);
    if (actual !== expected) {
      throw new Error(`${title}: solve() gives ${actual}, but the example says ${expected}`);
    }
  }

  const [firstInput, firstOutput] = examples[0];
  const test = (text: string, isHidden: boolean) => ({
    input: `${text}\n`,
    expectedOutput: solve(text),
    isHidden,
  });

  return {
    title,
    slug: slugify(title),
    difficulty: problem.difficulty,
    description: [
      statement,
      `Input format:\n${input}`,
      `Output format:\n${output}`,
      `Example:\nInput\n${firstInput}\nOutput\n${firstOutput}`,
    ].join("\n\n"),
    constraints: problem.constraints,
    tests: [
      ...examples.map(([text]) => test(text, false)),
      ...hidden.map((text) => test(text, true)),
    ],
  };
}

async function main() {
  // Prepare everything first, so a broken problem fails before anything is written.
  const problems = PROBLEMS.map(prepare);
  const testCount = problems.reduce((sum, p) => sum + p.tests.length, 0);
  console.log(`${problems.length} problems with ${testCount} tests are fine.`);

  if (process.env.DRY_RUN === "1") {
    console.log("DRY_RUN=1: nothing written.");
    return;
  }

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    const existing = await prisma.problem.findMany({ select: { slug: true } });
    const known = new Set(existing.map((p) => p.slug));
    const missing = problems.filter((p) => !known.has(p.slug));

    // All or nothing, and only a few queries, so it is also quick on a far away database.
    await prisma.$transaction(
      async (tx) => {
        const created = await tx.problem.createManyAndReturn({
          data: missing.map((p) => ({ ...p, tests: undefined })),
          select: { id: true, slug: true },
        });
        const idOf = new Map(created.map((p) => [p.slug, p.id]));

        await tx.testCase.createMany({
          data: missing.flatMap((p) =>
            p.tests.map((test) => ({ ...test, problemId: idOf.get(p.slug)! })),
          ),
        });
      },
      { timeout: 60_000 },
    );

    console.log(`Added ${missing.length}, skipped ${problems.length - missing.length}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
