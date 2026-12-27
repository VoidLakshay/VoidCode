import { Reader, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(14);
const TWO_WORDS = "Line 1: the first string.\nLine 2: the second string.";

/** Remembers results, so every combination of numbers is calculated only once. */
function memo<T>(calculate: (...key: number[]) => T): (...key: number[]) => T {
  const known = new Map<string, T>();
  return (...key) => {
    const name = key.join(",");
    if (!known.has(name)) known.set(name, calculate(...key));
    return known.get(name)!;
  };
}

export const dp2d: ProblemSeed[] = [
  {
    title: "Unique Paths",
    difficulty: "MEDIUM",
    statement:
      "A robot stands in the top left corner of a grid and wants to go to the bottom right corner. It can only move right or down, one cell at a time. Print the number of different paths.",
    input: "One line: the number of rows and the number of columns.",
    output: "One integer.",
    constraints: "1 <= rows, columns <= 100. The answer fits in a 32-bit integer.",
    examples: [
      ["2 5", "5"],
      ["4 3", "10"],
    ],
    hidden: ["1 1", "1 100", "6 4", "10 10", "17 17", "100 5"],
    solve: (input) => {
      const [rows, cols] = new Reader(input).ints();
      const paths = memo((row, col): number =>
        row === 1 || col === 1 ? 1 : paths(row - 1, col) + paths(row, col - 1),
      );
      return String(paths(rows, cols));
    },
  },
  {
    title: "Longest Common Subsequence",
    difficulty: "MEDIUM",
    statement:
      "A subsequence is what is left of a string when you remove some letters (or none) and keep the order of the rest. Print the length of the longest subsequence that two strings have in common, or 0 if there is none.",
    input: TWO_WORDS,
    output: "One integer.",
    constraints: "1 <= length of each string <= 500. Lowercase English letters only.",
    examples: [
      ["planet\nplate", "4"],
      ["sun\nmoody", "0"],
    ],
    hidden: [
      "a\na",
      "stormy\ntry",
      "qwpzoxkv\nzwoqxvkp",
      `${"a".repeat(500)}\n${"a".repeat(400)}`,
      `${r.text(500, "abcd")}\n${r.text(500, "abcd")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [a, b] = [reader.line(), reader.line()];
      const common = memo((i, j): number => {
        if (i === a.length || j === b.length) return 0;
        if (a[i] === b[j]) return 1 + common(i + 1, j + 1);
        return Math.max(common(i + 1, j), common(i, j + 1));
      });
      return String(common(0, 0));
    },
  },
  {
    title: "Best Time to Buy and Sell Stock With Cooldown",
    difficulty: "MEDIUM",
    statement:
      "You are given the price of a stock on each day. You can buy and sell as often as you like, but you can only hold one share at a time, and after you sell you have to wait one day before you buy again.\n\nPrint the largest total profit.",
    input: "One line with the daily prices, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= days <= 1000. 0 <= price <= 1000.",
    examples: [
      ["2 6 5 1 8", "11"],
      ["1", "0"],
    ],
    hidden: ["3 5 4 1 6 2", "5 4 3", "1 2 4", "4 7 3 8 2 2 10", r.ints(1000, 0, 1000).join(" ")],
    solve: (input) => {
      const prices = new Reader(input).ints();
      const best = memo((day, holding): number => {
        if (day >= prices.length) return 0;
        const wait = best(day + 1, holding);
        return holding
          ? Math.max(wait, prices[day] + best(day + 2, 0))
          : Math.max(wait, best(day + 1, 1) - prices[day]);
      });
      return String(best(0, 0));
    },
  },
  {
    title: "Coin Change II",
    difficulty: "MEDIUM",
    statement:
      "You are given the values of some coins and an amount. You have as many of each coin as you like. Print how many different combinations of coins add up to the amount. The order of the coins does not matter: 1 + 2 and 2 + 1 are the same combination.",
    input: "Line 1: the different coin values, separated by spaces.\nLine 2: the amount.",
    output: "One integer. For the amount 0 it is 1.",
    constraints:
      "1 <= number of coins <= 50. 1 <= coin <= 5000. 0 <= amount <= 2000. The answer fits in a 32-bit integer.",
    examples: [
      ["2 3 5\n8", "3"],
      ["4\n6", "0"],
    ],
    hidden: ["7\n0", "1 4 6\n12", "10\n10", "5 10 25 1 50\n500", "4 6 7 9 12 13\n290"],
    solve: (input) => {
      const reader = new Reader(input);
      const coins = reader.ints();
      const amount = reader.int();
      const ways = range(0, amount).map((sum) => Number(sum === 0));
      for (const coin of coins) {
        for (let sum = coin; sum <= amount; sum++) ways[sum] += ways[sum - coin];
      }
      return String(ways[amount]);
    },
  },
  {
    title: "Target Sum",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of numbers and a target. Write a plus or a minus in front of every number and calculate the sum. Print how many ways there are to choose the signs so that the sum is the target.",
    input: "Line 1: the numbers, separated by spaces.\nLine 2: the target.",
    output: "One integer.",
    constraints: "1 <= n <= 20. 0 <= number <= 1000. -1000 <= target <= 1000.",
    examples: [
      ["3 1 2\n0", "2"],
      ["1\n2", "0"],
    ],
    hidden: [
      "2 2 2 2\n4",
      "0 0 1\n1",
      "5\n-5",
      `${"1 ".repeat(20).trim()}\n0`,
      `${r.ints(20, 0, 50).join(" ")}\n20`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      const target = reader.int();
      const ways = memo((i, sum): number =>
        i === nums.length
          ? Number(sum === target)
          : ways(i + 1, sum + nums[i]) + ways(i + 1, sum - nums[i]),
      );
      return String(ways(0, 0));
    },
  },
  {
    title: "Interleaving String",
    difficulty: "MEDIUM",
    statement:
      "You are given three strings a, b and c. Print true if c can be made by mixing a and b: all letters of both are used exactly once, and the letters of a stay in their order, and so do the letters of b. Otherwise print false.",
    input: "Line 1: the string a.\nLine 2: the string b.\nLine 3: the string c.",
    output: "true or false",
    constraints:
      "1 <= length of a and b <= 100. 1 <= length of c <= 200. Lowercase English letters only.",
    examples: [
      ["red\nblue\nrbleude", "true"],
      ["a\nb\nabc", "false"],
    ],
    hidden: [
      "a\nb\nba",
      "ccadb\ncbaca\nccbacadcab",
      "ccadb\ncbaca\nccbaaaccdb",
      "abc\nxyz\nabxzcy",
      `${"a".repeat(100)}\n${"a".repeat(99)}b\n${"a".repeat(198)}ba`,
      `${"ab".repeat(50)}\n${"ab".repeat(50)}\n${"aabb".repeat(50)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [a, b, c] = [reader.line(), reader.line(), reader.line()];
      const mix = memo(
        (i, j): boolean =>
          (i === a.length && j === b.length) ||
          (i < a.length && a[i] === c[i + j] && mix(i + 1, j)) ||
          (j < b.length && b[j] === c[i + j] && mix(i, j + 1)),
      );
      return String(a.length + b.length === c.length && mix(0, 0));
    },
  },
  {
    title: "Longest Increasing Path in a Matrix",
    difficulty: "HARD",
    statement:
      "You are given a grid of integers. Start at any cell and move up, down, left or right, but only to a cell with a larger number. Print the largest number of cells that such a path can have.",
    input:
      "Line 1: the number of rows and the number of columns.\nNext lines: one row each, numbers separated by spaces.",
    output: "One integer.",
    constraints: "1 <= rows, columns <= 60. 0 <= value <= 10^6.",
    examples: [
      ["2 3\n1 4 6\n3 2 5", "3"],
      ["2 2\n8 7\n9 3", "4"],
    ],
    hidden: [
      "1 1\n7",
      "2 2\n5 5\n5 5",
      "3 3\n7 2 3\n8 1 4\n9 6 5",
      `60 60\n${rowsText(range(1, 60).map(() => r.ints(60, 0, 1000000)))}`,
      `60 60\n${rowsText(range(1, 60).map((i) => range(1, 60).map((j) => i + j)))}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const grid = reader.many(rows, () => reader.ints());
      const longest = memo((row, col): number => {
        const next = [
          [row + 1, col],
          [row - 1, col],
          [row, col + 1],
          [row, col - 1],
        ].filter(([a, b]) => grid[a]?.[b] > grid[row][col]);
        return 1 + Math.max(0, ...next.map(([a, b]) => longest(a, b)));
      });
      return String(
        Math.max(...range(0, rows * cols - 1).map((i) => longest(Math.floor(i / cols), i % cols))),
      );
    },
  },
  {
    title: "Distinct Subsequences",
    difficulty: "HARD",
    statement:
      "You are given two strings, s and t. Print in how many ways you can remove letters from s (or none) so that exactly t is left. Two ways are different when they keep letters at different places.",
    input: "Line 1: the string s.\nLine 2: the string t.",
    output: "One integer.",
    constraints:
      "1 <= length of each string <= 500. Lowercase English letters only. The answer fits in a 32-bit integer.",
    examples: [
      ["book\nbok", "2"],
      ["ppqpq\npq", "5"],
    ],
    hidden: [
      "a\nb",
      "ab\nabc",
      "hellllo\nhello",
      "tatotto\ntto",
      `${"a".repeat(30)}\n${"a".repeat(15)}`,
      `${"abc".repeat(12)}\nabcabc`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [s, t] = [reader.line(), reader.line()];
      const ways = memo((i, j): number => {
        if (j === t.length) return 1;
        if (i === s.length) return 0;
        return ways(i + 1, j) + (s[i] === t[j] ? ways(i + 1, j + 1) : 0);
      });
      return String(ways(0, 0));
    },
  },
  {
    title: "Edit Distance",
    difficulty: "MEDIUM",
    statement:
      "You want to turn one word into another. In one step you can insert a letter, delete a letter, or replace a letter by another one. Print the smallest number of steps.",
    input: TWO_WORDS,
    output: "One integer.",
    constraints: "1 <= length of each string <= 300. Lowercase English letters only.",
    examples: [
      ["garden\ngrade", "3"],
      ["table\ncables", "2"],
    ],
    hidden: [
      "a\na",
      "a\nb",
      "planet\nant",
      "computer\ncommuter",
      "abc\nxyzabc",
      `${r.text(300, "abc")}\n${r.text(280, "abc")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [a, b] = [reader.line(), reader.line()];
      const steps = memo((i, j): number => {
        if (i === a.length) return b.length - j;
        if (j === b.length) return a.length - i;
        if (a[i] === b[j]) return steps(i + 1, j + 1);
        return 1 + Math.min(steps(i + 1, j), steps(i, j + 1), steps(i + 1, j + 1));
      });
      return String(steps(0, 0));
    },
  },
  {
    title: "Burst Balloons",
    difficulty: "HARD",
    statement:
      "Balloons hang in a row, and each has a number. When you burst a balloon, you get coins: its number times the numbers of the two balloons that hang next to it at that moment. If there is no balloon on one side, use 1 for that side. Then the gap closes.\n\nPrint the largest number of coins you can get by bursting all balloons.",
    input: "One line with the numbers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 80. 0 <= number <= 100.",
    examples: [
      ["2 6 3", "45"],
      ["1 5", "10"],
    ],
    hidden: ["9", "4 2 7 3", "0 0 5", "6 4 0 9 2 8 1 7 3 5", r.ints(80, 0, 100).join(" ")],
    solve: (input) => {
      const row = [1, ...new Reader(input).ints(), 1];
      // Coins for everything between two balloons that are still there. `last` bursts last.
      const coins = memo((left, right): number =>
        Math.max(
          0,
          ...range(left + 1, right - 1).map(
            (last) => coins(left, last) + row[left] * row[last] * row[right] + coins(last, right),
          ),
        ),
      );
      return String(coins(0, row.length - 1));
    },
  },
  {
    title: "Regular Expression Matching",
    difficulty: "HARD",
    statement:
      "You are given a text and a pattern. In the pattern, a dot stands for any single letter, and a star means that the character before it appears any number of times, also zero times. So a* fits an empty text, a, aa and so on, and .* fits everything.\n\nPrint true if the pattern fits the whole text, otherwise print false. Please write the matching yourself instead of using a regex library.",
    input: "Line 1: the text.\nLine 2: the pattern.",
    output: "true or false",
    constraints:
      "1 <= length of the text <= 20. 1 <= length of the pattern <= 20. The text has lowercase letters, the pattern also . and *. A star always has a letter or a dot before it.",
    examples: [
      ["go\n.a", "false"],
      ["zzz\nz*", "true"],
    ],
    hidden: [
      "aa\na",
      "ab\n.*",
      "xxy\nq*x*y",
      "bookkeeper\nbo*k*e*per.",
      "a\nab*",
      "ab\n.*c",
      `${"a".repeat(19)}b\na*a*a*a*a*a*a*a*a*c`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [text, pattern] = [reader.line(), reader.line()];
      const fits = memo((i, j): boolean => {
        if (j === pattern.length) return i === text.length;
        const first = i < text.length && (pattern[j] === "." || pattern[j] === text[i]);
        if (pattern[j + 1] === "*") return fits(i, j + 2) || (first && fits(i + 1, j));
        return first && fits(i + 1, j + 1);
      });
      return String(fits(0, 0));
    },
  },
];
