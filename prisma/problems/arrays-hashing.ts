import { Reader, byNumber, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(1);

const SUDOKU = [
  "1.3..6.8.",
  ".5..8.1.3",
  "7..1.3..6",
  ".34..7.9.",
  "5..8..2.4",
  ".9.2.4..7",
  "3..6..9.2",
  ".7..1.3..",
  "9.2..5.7.",
];

// The same board with one line replaced.
const sudokuWith = (row: number, line: string) =>
  SUDOKU.map((old, i) => (i === row ? line : old)).join("\n");

export const arraysAndHashing: ProblemSeed[] = [
  {
    title: "Contains Duplicate",
    difficulty: "EASY",
    statement:
      "You are given a list of integers. Print true if any value appears at least twice, and false if all values are different.",
    input: "One line with the integers, separated by spaces.",
    output: "true or false",
    constraints: "1 <= n <= 20000. -10^9 <= value <= 10^9.",
    examples: [
      ["8 3 5 8", "true"],
      ["6 1 9 4", "false"],
    ],
    hidden: [
      "7",
      "5 5",
      "-1 1 -2 2 0",
      "12 40 7 33 40 5",
      r.shuffle(range(1, 20000)).join(" "),
      [...r.shuffle(range(1, 19999)), 1].join(" "),
    ],
    solve: (input) => {
      const nums = new Reader(input).ints();
      return String(new Set(nums).size < nums.length);
    },
  },
  {
    title: "Valid Anagram",
    difficulty: "EASY",
    statement:
      "You are given two words. Print true if the second word uses exactly the same letters as the first one, each letter the same number of times, in any order. Otherwise print false.",
    input: "Line 1: the first word.\nLine 2: the second word.",
    output: "true or false",
    constraints: "1 <= length of each word <= 50000. Lowercase English letters only.",
    examples: [
      ["stone\nnotes", "true"],
      ["lamp\nlime", "false"],
    ],
    hidden: [
      "a\na",
      "ab\na",
      "mmnn\nnnmn",
      "aabbcc\nabcabc",
      (() => {
        const word = r.text(50000, "abcdefghijklmnopqrstuvwxyz");
        return `${word}\n${r.shuffle([...word]).join("")}`;
      })(),
      `${"ab".repeat(20000)}a\n${"ab".repeat(20000)}b`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const sorted = () => [...reader.line()].sort().join("");
      return String(sorted() === sorted());
    },
  },
  {
    title: "Two Sum",
    difficulty: "EASY",
    statement:
      "You are given a list of integers and a target number. Exactly one pair of different positions adds up to the target.\n\nPrint the two positions (0-indexed), smaller first, separated by a space.",
    input: "Line 1: the integers, separated by spaces.\nLine 2: the target.",
    output: "Two integers i and j with i < j.",
    constraints: "2 <= n <= 2000. Values fit in a 32-bit integer. Exactly one valid pair exists.",
    examples: [
      ["4 9 1 12\n10", "1 2"],
      ["5 8 2 6\n14", "1 3"],
    ],
    hidden: [
      "6 6\n12",
      "0 7 5 0\n0",
      "-6 -1 -9 -4\n-15",
      "1 2 3 4 5 6 7 8 9 10\n19",
      `${range(1, 2000).join(" ")}\n3999`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      const target = reader.int();
      const pairs: string[] = [];
      for (let i = 0; i < nums.length; i++) {
        for (let j = i + 1; j < nums.length; j++) {
          if (nums[i] + nums[j] === target) pairs.push(`${i} ${j}`);
        }
      }
      if (pairs.length !== 1) throw new Error(`Two Sum test has ${pairs.length} answers`);
      return pairs[0];
    },
  },
  {
    title: "Group Anagrams",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of words. Put words that are anagrams of each other (same letters, different order) into one group.\n\nSo that there is only one correct answer: inside a group, print the words in alphabetical order, and print the groups ordered by their first word.",
    input: "Line 1: n, the number of words.\nNext n lines: one word each.",
    output: "One group per line, words separated by spaces.",
    constraints:
      "1 <= n <= 5000. 1 <= length of a word <= 20. Lowercase English letters only. A word can appear more than once.",
    examples: [
      ["6\npots\narc\nstop\ncar\nsun\nspot", "arc car\npots spot stop\nsun"],
      ["1\nmoon", "moon"],
    ],
    hidden: [
      "3\na\nb\na",
      "4\nabc\nbca\ncab\nabd",
      "3\nab\nabb\naab",
      "4\nzz\nyy\nxx\nzz",
      `5000\n${range(1, 5000)
        .map(() => r.text(4, "abcde"))
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const words = reader.many(reader.int(), () => reader.line()).sort();
      const groups = new Map<string, string[]>();
      for (const word of words) {
        const key = [...word].sort().join("");
        groups.set(key, [...(groups.get(key) ?? []), word]);
      }
      // The words are sorted already, so the groups were created in the right order.
      return [...groups.values()].map((group) => group.join(" ")).join("\n");
    },
  },
  {
    title: "Top K Frequent Elements",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers and a number k. Print the k values that appear most often, the most frequent first. If two values appear equally often, the smaller value comes first.",
    input: "Line 1: the integers, separated by spaces.\nLine 2: k.",
    output: "k integers, separated by spaces.",
    constraints:
      "1 <= n <= 20000. -10000 <= value <= 10000. k is between 1 and the number of different values.",
    examples: [
      ["5 5 8 5 8 2\n2", "5 8"],
      ["4 4 -1 -1 9\n2", "-1 4"],
    ],
    hidden: [
      "7\n1",
      "5 4 3 2 1\n3",
      "6 9 9 7 7 7\n3",
      "0 0 -5 -5 -5 8\n1",
      `${r.ints(20000, -300, 300).join(" ")}\n50`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const counts = new Map<number, number>();
      for (const n of reader.ints()) counts.set(n, (counts.get(n) ?? 0) + 1);
      return [...counts]
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, reader.int())
        .map(([value]) => value)
        .join(" ");
    },
  },
  {
    title: "Encode and Decode Strings",
    difficulty: "MEDIUM",
    statement:
      "A list of texts has to be sent as one single line, and split again on the other side. Use this format: every text is written as its length, then the character #, then the text itself, with nothing in between.\n\nExample: the list [hi, a#b] becomes 2#hi3#a#b\n\nYour program must do both directions. Careful: the texts can contain digits and # themselves.",
    input:
      "Line 1: the word encode or decode.\nFor encode: line 2 is n, then n lines with one text each.\nFor decode: line 2 is the encoded line.",
    output: "For encode: the encoded line.\nFor decode: the texts, one per line.",
    constraints:
      "1 <= n <= 1000. 1 <= length of a text <= 100. Texts have letters, digits and symbols, but no spaces.",
    examples: [
      ["encode\n2\nhi\na#b", "2#hi3#a#b"],
      ["decode\n4#code1#5", "code\n5"],
    ],
    hidden: [
      "encode\n1\n#",
      "decode\n1##",
      "decode\n5#3#abc2#1#",
      "encode\n3\n12#\n0\nlong-text-here",
      (() => {
        const texts = range(1, 1000).map(() => r.text(r.int(1, 60), "ab#123#xyz"));
        return `decode\n${texts.map((t) => `${t.length}#${t}`).join("")}`;
      })(),
      `encode\n1000\n${range(1, 1000)
        .map(() => r.text(r.int(1, 60), "ab#123#xyz"))
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      if (reader.line() === "encode") {
        return reader
          .many(reader.int(), () => reader.line())
          .map((text) => `${text.length}#${text}`)
          .join("");
      }
      const line = reader.line();
      const texts: string[] = [];
      for (let i = 0; i < line.length;) {
        const hash = line.indexOf("#", i);
        const end = hash + 1 + Number(line.slice(i, hash));
        texts.push(line.slice(hash + 1, end));
        i = end;
      }
      return texts.join("\n");
    },
  },
  {
    title: "Product of Array Except Self",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers. For every position, print the product of all the other numbers (everything except the number at that position).\n\nTry to do it in linear time and without division.",
    input: "One line with the integers, separated by spaces.",
    output: "One line with n integers, separated by spaces.",
    constraints: "2 <= n <= 20000. -30 <= value <= 30. Every product fits in a 32-bit integer.",
    examples: [
      ["2 5 3", "15 6 10"],
      ["-2 4 0 1", "0 0 -8 0"],
    ],
    hidden: [
      "5 7",
      "0 0 4",
      "0 2",
      "-2 -3 -4",
      r.shuffle([2, 3, 5, 7, -4, ...range(1, 19995).map((i) => (i % 3 ? 1 : -1))]).join(" "),
    ],
    solve: (input) => {
      const nums = new Reader(input).ints();
      const result: number[] = nums.map(() => 1);
      let left = 1;
      for (let i = 0; i < nums.length; i++) {
        result[i] *= left;
        left *= nums[i];
      }
      let right = 1;
      for (let i = nums.length - 1; i >= 0; i--) {
        result[i] *= right;
        right *= nums[i];
      }
      return result.join(" ");
    },
  },
  {
    title: "Valid Sudoku",
    difficulty: "MEDIUM",
    statement:
      "You are given a 9 x 9 Sudoku board that may be only partly filled. Print true if no digit is repeated in any row, in any column, or in any of the nine 3 x 3 boxes. Otherwise print false.\n\nThe board does not have to be solvable. Only the filled cells count.",
    input: "9 lines with 9 characters each: a digit from 1 to 9, or a dot for an empty cell.",
    output: "true or false",
    constraints: "The board is always 9 x 9.",
    examples: [
      [SUDOKU.join("\n"), "true"],
      [sudokuWith(0, "7.3..6.8."), "false"],
    ],
    hidden: [
      range(1, 9)
        .map(() => ".........")
        .join("\n"),
      sudokuWith(7, ".7..1.3.1"),
      sudokuWith(3, ".34.17.9."),
      sudokuWith(1, ".57.8.1.3"),
      sudokuWith(8, "9.2..5.78"),
      "123456789\n456789123\n789123456\n234567891\n567891234\n891234567\n345678912\n678912345\n912345678",
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const board = reader.many(9, () => reader.line());
      const seen = new Set<string>();
      for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
          const digit = board[row][col];
          if (digit === ".") continue;
          const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
          for (const key of [`row${row}:${digit}`, `col${col}:${digit}`, `box${box}:${digit}`]) {
            if (seen.has(key)) return "false";
            seen.add(key);
          }
        }
      }
      return "true";
    },
  },
  {
    title: "Longest Consecutive Sequence",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers in any order. Print the length of the longest run of consecutive values (like 4, 5, 6, 7) that can be built from the list. The values do not have to be next to each other in the list.\n\nTry to solve it without sorting, in linear time.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. -10^9 <= value <= 10^9. Values can repeat.",
    examples: [
      ["30 7 9 50 8 6", "4"],
      ["12 3 11 5 4 13 10 2", "4"],
    ],
    hidden: [
      "5",
      "1 1 1",
      "-2 -1 0 1 10",
      "10 30 20",
      r.shuffle(range(1, 20000)).join(" "),
      r.ints(20000, -20000, 20000).join(" "),
    ],
    solve: (input) => {
      const sorted = [...new Set(new Reader(input).ints())].sort(byNumber);
      let best = 1;
      let length = 1;
      for (let i = 1; i < sorted.length; i++) {
        length = sorted[i] === sorted[i - 1] + 1 ? length + 1 : 1;
        best = Math.max(best, length);
      }
      return String(best);
    },
  },
];
