// Seeds 6 classic practice problems with test cases.
//
//   npx tsx prisma/seed-problems.ts           -> writes to the database in DATABASE_URL
//   DRY_RUN=1 npx tsx prisma/seed-problems.ts -> only prints a summary, touches nothing
//
// Expected outputs are computed by the reference solutions below, so they
// cannot drift from the problem statements. Existing slugs are skipped.
import "dotenv/config";

interface Case {
  input: string;
  hidden: boolean;
}

interface Seed {
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  description: string;
  constraints: string;
  solve: (input: string) => string;
  cases: Case[];
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

// Deterministic pseudo-random numbers so large tests are reproducible.
function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const lines = (input: string) => input.trim().split("\n");
const nums = (line: string) => line.trim().split(/\s+/).map(Number);

// ---------------------------------------------------------------- Two Sum
function solveTwoSum(input: string): string {
  const [numsLine, targetLine] = lines(input);
  const a = nums(numsLine);
  const target = Number(targetLine);
  const found: string[] = [];

  const seen = new Map<number, number>();
  for (let j = 0; j < a.length; j++) {
    const i = seen.get(target - a[j]);
    if (i !== undefined) {
      found.push(`${i} ${j}`);
    }
    if (!seen.has(a[j])) {
      seen.set(a[j], j);
    }
  }

  // Count every pair to prove the answer is unique.
  let pairs = 0;
  if (a.length <= 3000) {
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        if (a[i] + a[j] === target) pairs++;
      }
    }
    if (pairs !== 1) {
      throw new Error(`Two Sum test has ${pairs} solutions: ${input.slice(0, 60)}`);
    }
  }

  return found[0];
}

// ---------------------------------------------------- Valid Parentheses
function solveParentheses(input: string): string {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];

  for (const ch of lines(input)[0]) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (stack.pop() !== pairs[ch]) {
      return "false";
    }
  }

  return String(stack.length === 0);
}

// ------------------------------------------------------------ Stock
function solveStock(input: string): string {
  let min = Infinity;
  let best = 0;

  for (const price of nums(lines(input)[0])) {
    min = Math.min(min, price);
    best = Math.max(best, price - min);
  }

  return String(best);
}

// -------------------------------------------------------- Climbing Stairs
function solveStairs(input: string): string {
  const n = Number(lines(input)[0]);
  let a = 1;
  let b = 1;

  for (let i = 2; i <= n; i++) {
    [a, b] = [b, a + b];
  }

  return String(b);
}

// ---------------------------------------------- Longest Substring
function solveLongestSubstring(input: string): string {
  const s = lines(input)[0];
  const last = new Map<string, number>();
  let start = 0;
  let best = 0;

  for (let i = 0; i < s.length; i++) {
    const prev = last.get(s[i]);
    if (prev !== undefined && prev >= start) {
      start = prev + 1;
    }
    last.set(s[i], i);
    best = Math.max(best, i - start + 1);
  }

  return String(best);
}

// ----------------------------------------------------- Merge Intervals
function solveMerge(input: string): string {
  const [first, ...rest] = lines(input);
  const intervals = rest.slice(0, Number(first)).map(nums);
  intervals.sort((x, y) => x[0] - y[0]);

  const merged: number[][] = [];
  for (const [s, e] of intervals) {
    const top = merged[merged.length - 1];
    if (top && s <= top[1]) {
      top[1] = Math.max(top[1], e);
    } else {
      merged.push([s, e]);
    }
  }

  return merged.map(([s, e]) => `${s} ${e}`).join("\n");
}

// ------------------------------------------------------------ test data
const random = rng(42);
const randomPrices = Array.from({ length: 20000 }, () => Math.floor(random() * 10001));
const randomString = Array.from({ length: 50000 }, () =>
  String.fromCharCode(97 + Math.floor(random() * 26)),
).join("");
const bigIntervals = Array.from({ length: 5000 }, () => {
  const s = Math.floor(random() * 100000);
  return `${s} ${s + Math.floor(random() * 50)}`;
});
const longParens = "([{}])".repeat(5000);
const sortedTwoSum = Array.from({ length: 2000 }, (_, i) => i + 1);

const SEEDS: Seed[] = [
  {
    title: "Two Sum",
    difficulty: "EASY",
    description: `You are given a list of integers and a target number. Exactly one pair of different positions adds up to the target.

Print the two positions (0-indexed), smaller first, separated by a space.

Input format:
Line 1: the integers, separated by spaces.
Line 2: the target.

Output format:
Two integers i and j with i < j.

Example:
Input
2 7 11 15
9
Output
0 1`,
    constraints: "2 <= n <= 2000. Values fit in a 32-bit integer. Exactly one valid pair exists.",
    solve: solveTwoSum,
    cases: [
      { input: "2 7 11 15\n9\n", hidden: false },
      { input: "3 2 4\n6\n", hidden: false },
      { input: "3 3\n6\n", hidden: true },
      { input: "0 4 3 0\n0\n", hidden: true },
      { input: "-1 -2 -3 -4 -5\n-8\n", hidden: true },
      { input: "1 2 3 4 5 6 7 8 9 10\n19\n", hidden: true },
      { input: `${sortedTwoSum.join(" ")}\n3999\n`, hidden: true },
    ],
  },
  {
    title: "Valid Parentheses",
    difficulty: "EASY",
    description: `You are given a string made only of the characters ( ) [ ] { }.

Print true if every opening bracket is closed by the same kind of bracket, in the correct order. Otherwise print false.

Input format:
One line with the string.

Output format:
true or false

Example:
Input
()[]{}
Output
true`,
    constraints: "1 <= length <= 100000. The string has only ()[]{} characters.",
    solve: solveParentheses,
    cases: [
      { input: "()\n", hidden: false },
      { input: "()[]{}\n", hidden: false },
      { input: "(]\n", hidden: true },
      { input: "([)]\n", hidden: true },
      { input: "{[]}\n", hidden: true },
      { input: "(((\n", hidden: true },
      { input: "]\n", hidden: true },
      { input: `${longParens}\n`, hidden: true },
    ],
  },
  {
    title: "Best Time to Buy and Sell Stock",
    difficulty: "EASY",
    description: `You are given the price of a stock on each day. You may buy on one day and sell on a LATER day, once.

Print the maximum profit. If no profit is possible, print 0.

Input format:
One line with the daily prices, separated by spaces.

Output format:
One integer.

Example:
Input
7 1 5 3 6 4
Output
5`,
    constraints: "1 <= days <= 100000. 0 <= price <= 10000.",
    solve: solveStock,
    cases: [
      { input: "7 1 5 3 6 4\n", hidden: false },
      { input: "7 6 4 3 1\n", hidden: false },
      { input: "1\n", hidden: true },
      { input: "2 4 1\n", hidden: true },
      { input: "3 2 6 5 0 3\n", hidden: true },
      { input: `${randomPrices.join(" ")}\n`, hidden: true },
    ],
  },
  {
    title: "Climbing Stairs",
    difficulty: "EASY",
    description: `You are climbing a staircase with n steps. Each time you can climb 1 or 2 steps.

Print the number of distinct ways to reach the top.

Input format:
One integer n.

Output format:
One integer.

Example:
Input
3
Output
3`,
    constraints: "1 <= n <= 45.",
    solve: solveStairs,
    cases: [
      { input: "2\n", hidden: false },
      { input: "3\n", hidden: false },
      { input: "1\n", hidden: true },
      { input: "5\n", hidden: true },
      { input: "10\n", hidden: true },
      { input: "30\n", hidden: true },
      { input: "45\n", hidden: true },
    ],
  },
  {
    title: "Longest Substring Without Repeating Characters",
    difficulty: "MEDIUM",
    description: `You are given a string. Print the length of the longest substring (a continuous part of the string) that has no repeating characters.

Input format:
One line with the string.

Output format:
One integer.

Example:
Input
abcabcbb
Output
3`,
    constraints: "1 <= length <= 50000. Lowercase English letters only.",
    solve: solveLongestSubstring,
    cases: [
      { input: "abcabcbb\n", hidden: false },
      { input: "bbbbb\n", hidden: false },
      { input: "pwwkew\n", hidden: true },
      { input: "a\n", hidden: true },
      { input: "dvdf\n", hidden: true },
      { input: "abba\n", hidden: true },
      { input: `${randomString}\n`, hidden: true },
    ],
  },
  {
    title: "Merge Intervals",
    difficulty: "MEDIUM",
    description: `You are given a list of intervals [start, end]. Merge all intervals that overlap (touching at an end point counts as overlapping) and print the result sorted by start.

Input format:
Line 1: n, the number of intervals.
Next n lines: two integers, start and end.

Output format:
The merged intervals, one per line, as "start end".

Example:
Input
4
1 3
2 6
8 10
15 18
Output
1 6
8 10
15 18`,
    constraints: "1 <= n <= 5000. 0 <= start <= end <= 100000. The intervals are not sorted.",
    solve: solveMerge,
    cases: [
      { input: "4\n1 3\n2 6\n8 10\n15 18\n", hidden: false },
      { input: "2\n1 4\n4 5\n", hidden: false },
      { input: "2\n1 4\n0 4\n", hidden: true },
      { input: "2\n1 4\n2 3\n", hidden: true },
      { input: "5\n2 3\n4 5\n6 7\n8 9\n1 10\n", hidden: true },
      { input: "1\n5 5\n", hidden: true },
      { input: `5000\n${bigIntervals.join("\n")}\n`, hidden: true },
    ],
  },
];

async function main() {
  const dryRun = process.env.DRY_RUN === "1";

  // Compute every expected output first, so a bad reference fails before any write.
  const prepared = SEEDS.map((seed) => ({
    ...seed,
    slug: slugify(seed.title),
    tests: seed.cases.map((c) => ({
      input: c.input,
      expectedOutput: seed.solve(c.input),
      isHidden: c.hidden,
    })),
  }));

  for (const p of prepared) {
    console.log(
      `${p.title} (${p.slug}): ${p.tests.length} tests, ` +
        `${p.tests.filter((t) => !t.isHidden).length} public`,
    );
    for (const t of p.tests.filter((t) => !t.isHidden)) {
      console.log(`  ${JSON.stringify(t.input)} -> ${JSON.stringify(t.expectedOutput)}`);
    }
  }

  if (dryRun) {
    console.log("DRY_RUN=1: nothing written.");
    return;
  }

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    for (const p of prepared) {
      const exists = await prisma.problem.findUnique({
        where: { slug: p.slug },
        select: { id: true },
      });

      if (exists) {
        console.log(`Skipped (already exists): ${p.slug}`);
        continue;
      }

      await prisma.problem.create({
        data: {
          title: p.title,
          slug: p.slug,
          difficulty: p.difficulty,
          description: p.description,
          constraints: p.constraints,
          testCases: { create: p.tests },
        },
      });

      console.log(`Created: ${p.slug}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
