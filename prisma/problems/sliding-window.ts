import { Reader, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(3);
const LETTERS = "abcdefghijklmnopqrstuvwxyz";

export const slidingWindow: ProblemSeed[] = [
  {
    title: "Best Time to Buy and Sell Stock",
    difficulty: "EASY",
    statement:
      "You are given the price of a stock on each day. You may buy on one day and sell on a LATER day, once.\n\nPrint the maximum profit. If no profit is possible, print 0.",
    input: "One line with the daily prices, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= days <= 20000. 0 <= price <= 10000.",
    examples: [
      ["8 3 6 2 9 5", "7"],
      ["9 7 4 2", "0"],
    ],
    hidden: ["1", "5 9 2", "6 4 11 9 1 7", "1 2", r.ints(20000, 0, 10000).join(" ")],
    solve: (input) => {
      let lowest = Infinity;
      let best = 0;
      for (const price of new Reader(input).ints()) {
        lowest = Math.min(lowest, price);
        best = Math.max(best, price - lowest);
      }
      return String(best);
    },
  },
  {
    title: "Longest Substring Without Repeating Characters",
    difficulty: "MEDIUM",
    statement:
      "You are given a string. Print the length of the longest substring (a continuous part of the string) that has no repeating characters.",
    input: "One line with the string.",
    output: "One integer.",
    constraints: "1 <= length <= 50000. Lowercase English letters only.",
    examples: [
      ["banana", "3"],
      ["zzzz", "1"],
    ],
    hidden: ["programming", "a", "xkxm", "noon", r.text(50000, LETTERS)],
    solve: (input) => {
      const text = new Reader(input).line();
      const lastSeen = new Map<string, number>();
      let start = 0;
      let best = 0;
      for (let i = 0; i < text.length; i++) {
        start = Math.max(start, (lastSeen.get(text[i]) ?? -1) + 1);
        lastSeen.set(text[i], i);
        best = Math.max(best, i - start + 1);
      }
      return String(best);
    },
  },
  {
    title: "Longest Repeating Character Replacement",
    difficulty: "MEDIUM",
    statement:
      "You are given a string and a number k. You may change at most k characters of the string into any other letter.\n\nPrint the length of the longest substring made of one single letter that you can get.",
    input: "Line 1: the string.\nLine 2: k.",
    output: "One integer.",
    constraints: "1 <= length <= 50000. Uppercase English letters only. 0 <= k <= length.",
    examples: [
      ["PQPPQR\n1", "4"],
      ["MNNM\n2", "4"],
    ],
    hidden: [
      "A\n0",
      "KLMNO\n1",
      "TTTU\n0",
      "GHHH\n4",
      `${r.text(50000, "ABC")}\n200`,
      `${r.text(50000, "AB")}\n0`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const text = reader.line();
      const k = reader.int();
      let best = 0;
      // One window per letter: at most k other letters inside.
      for (const letter of new Set(text)) {
        let start = 0;
        let others = 0;
        for (let end = 0; end < text.length; end++) {
          if (text[end] !== letter) others++;
          while (others > k) if (text[start++] !== letter) others--;
          best = Math.max(best, end - start + 1);
        }
      }
      return String(best);
    },
  },
  {
    title: "Permutation in String",
    difficulty: "MEDIUM",
    statement:
      "You are given two strings, a and b. Print true if some substring of b is a rearrangement of a (exactly the same letters in any order), otherwise print false.",
    input: "Line 1: the string a.\nLine 2: the string b.",
    output: "true or false",
    constraints: "1 <= length of each string <= 20000. Lowercase English letters only.",
    examples: [
      ["dog\nxxgodyy", "true"],
      ["dog\ndooggd", "false"],
    ],
    hidden: [
      "a\na",
      "abc\nab",
      "nno\nonmnonm",
      "river\nvverriirevx",
      `${"a".repeat(9999)}b\n${"a".repeat(20000)}`,
      `${"ab".repeat(4000)}\n${"abc".repeat(3000)}${"ba".repeat(4000)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const a = reader.line();
      const b = reader.line();
      // How many more of each letter the window still needs.
      const need = new Map<string, number>();
      for (const c of a) need.set(c, (need.get(c) ?? 0) + 1);
      let start = 0;
      for (let end = 0; end < b.length; end++) {
        need.set(b[end], (need.get(b[end]) ?? 0) - 1);
        while (need.get(b[end])! < 0) {
          need.set(b[start], need.get(b[start])! + 1);
          start++;
        }
        if (end - start + 1 === a.length) return "true";
      }
      return "false";
    },
  },
  {
    title: "Minimum Window Substring",
    difficulty: "HARD",
    statement:
      "You are given two strings, s and t. Find the shortest substring of s that contains every letter of t, counting repeats (if t has two a's, the substring needs at least two a's).\n\nIf several substrings are equally short, print the leftmost one.",
    input: "Line 1: the string s.\nLine 2: the string t.",
    output: "The substring. Print none if there is no such substring.",
    constraints:
      "1 <= length of each string <= 20000. Uppercase and lowercase English letters. A and a are different letters.",
    examples: [
      ["KQARTBXTRA\nTRA", "ART"],
      ["dot\ndot", "dot"],
    ],
    hidden: [
      "x\nxy",
      "MXPQNMOPQM\nMPQ",
      "aa\naa",
      "abab\nab",
      "aA\nAA",
      `${r.text(20000, "abcdefgh")}\naabbcchh`,
      `${"a".repeat(10000)}b${"a".repeat(9999)}\n${"a".repeat(5000)}b`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const s = reader.line();
      const t = reader.line();
      const need = new Map<string, number>();
      for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
      let missing = t.length;
      let start = 0;
      let best: [number, number] | null = null;
      for (let end = 0; end < s.length; end++) {
        const left = need.get(s[end]) ?? 0;
        if (left > 0) missing--;
        need.set(s[end], left - 1);
        while (missing === 0) {
          if (!best || end - start < best[1] - best[0]) best = [start, end];
          const back = need.get(s[start])! + 1;
          need.set(s[start], back);
          if (back > 0) missing++;
          start++;
        }
      }
      return best ? s.slice(best[0], best[1] + 1) : "none";
    },
  },
  {
    title: "Sliding Window Maximum",
    difficulty: "HARD",
    statement:
      "A window that is k numbers wide moves over a list of integers from left to right, one step at a time. For every position of the window, print the largest number inside it.",
    input: "Line 1: the integers, separated by spaces.\nLine 2: k.",
    output: "One line with n - k + 1 integers, separated by spaces.",
    constraints: "1 <= k <= n <= 20000. -10^4 <= value <= 10^4.",
    examples: [
      ["4 1 3 8 2 5\n3", "4 8 8 8"],
      ["6 -2 7\n1", "6 -2 7"],
    ],
    hidden: [
      "1\n1",
      "4 2 3\n3",
      "15 11 8 4 3\n2",
      "-5 -4 -3 -9\n2",
      `${r.ints(20000, -10000, 10000).join(" ")}\n5000`,
      `${range(1, 20000)
        .map((i) => 10000 - i)
        .join(" ")}\n10000`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      const k = reader.int();
      const result: number[] = [];
      const queue: number[] = []; // positions, their values go from large to small
      let head = 0;
      for (let i = 0; i < nums.length; i++) {
        while (queue.length > head && nums[queue[queue.length - 1]] <= nums[i]) queue.pop();
        queue.push(i);
        if (queue[head] <= i - k) head++;
        if (i >= k - 1) result.push(nums[queue[head]]);
      }
      return result.join(" ");
    },
  },
];
