import { Reader, byNumber, compareLists, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(9);

const LIST_ORDER =
  "Order the lines like words in a dictionary, but compare numbers: first by the first number, then by the second, and so on. A line that is the beginning of another line comes first.";

const lists = (found: number[][], whenEmpty: string) =>
  found
    .sort(compareLists)
    .map((list) => list.join(" ") || "empty")
    .join("\n") || whenEmpty;

const allSubsets = (nums: number[]): number[][] =>
  nums.reduce<number[][]>((all, n) => [...all, ...all.map((s) => [...s, n])], [[]]);

const KEYPAD = ["", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"];

export const backtracking: ProblemSeed[] = [
  {
    title: "Subsets",
    difficulty: "MEDIUM",
    statement: `You are given different integers. Print all their subsets, including the empty one.\n\nInside a line, the numbers go from small to large. ${LIST_ORDER}`,
    input: "One line with the integers, separated by spaces.",
    output: "One subset per line. The empty subset is printed as the word empty.",
    constraints: "1 <= n <= 10. -100 <= value <= 100.",
    examples: [
      ["4 6 9", "empty\n4\n4 6\n4 6 9\n4 9\n6\n6 9\n9"],
      ["7", "empty\n7"],
    ],
    hidden: ["5 -5", "4 2 1 3", "9 0 3 5 7", "10 9 8 7 6 5 4 3 2 1"],
    solve: (input) => lists(allSubsets(new Reader(input).ints().sort(byNumber)), ""),
  },
  {
    title: "Combination Sum",
    difficulty: "MEDIUM",
    statement: `You are given different positive integers and a target. Print all combinations of these numbers that add up to the target. You can use every number as often as you like. The same numbers in another order are the same combination.\n\nInside a line, the numbers go from small to large. ${LIST_ORDER}`,
    input: "Line 1: the integers, separated by spaces.\nLine 2: the target.",
    output: "One combination per line. Print none if there is none.",
    constraints: "1 <= n <= 20. 2 <= value <= 40. 1 <= target <= 40. At most 500 combinations.",
    examples: [
      ["3 4 7\n10", "3 3 4\n3 7"],
      ["3\n5", "none"],
    ],
    hidden: ["2\n1", "2 4 5\n9", "8 3 5 2\n16", "5 3 6\n18", "7 3 11 5 13\n40"],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints().sort(byNumber);
      const found: number[][] = [];
      const search = (from: number, left: number, chosen: number[]) => {
        if (left === 0) found.push(chosen);
        for (let i = from; i < nums.length && nums[i] <= left; i++) {
          search(i, left - nums[i], [...chosen, nums[i]]);
        }
      };
      search(0, reader.int(), []);
      return lists(found, "none");
    },
  },
  {
    title: "Combination Sum II",
    difficulty: "MEDIUM",
    statement: `You are given positive integers, maybe with repeats, and a target. Print all different combinations that add up to the target. Every number of the list can be used once, so a value that appears twice can be used up to two times.\n\nInside a line, the numbers go from small to large. ${LIST_ORDER}`,
    input: "Line 1: the integers, separated by spaces.\nLine 2: the target.",
    output: "One combination per line. Print none if there is none.",
    constraints: "1 <= n <= 30. 1 <= value <= 50. 1 <= target <= 30.",
    examples: [
      ["3 1 4 3 2\n7", "1 2 4\n1 3 3\n3 4"],
      ["1 2\n4", "none"],
    ],
    hidden: [
      "1\n1",
      "3 6 3 1 2 3\n6",
      "8 1 4 3 1 9 5\n9",
      `${"1 ".repeat(30).trim()}\n30`,
      `${r.ints(25, 1, 20).join(" ")}\n24`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints().sort(byNumber);
      const found: number[][] = [];
      const search = (from: number, left: number, chosen: number[]) => {
        if (left === 0) found.push(chosen);
        for (let i = from; i < nums.length && nums[i] <= left; i++) {
          if (i > from && nums[i] === nums[i - 1]) continue; // same value, same choice
          search(i + 1, left - nums[i], [...chosen, nums[i]]);
        }
      };
      search(0, reader.int(), []);
      return lists(found, "none");
    },
  },
  {
    title: "Permutations",
    difficulty: "MEDIUM",
    statement: `You are given different integers. Print every possible order of them. ${LIST_ORDER}`,
    input: "One line with the integers, separated by spaces.",
    output: "One order per line, numbers separated by spaces.",
    constraints: "1 <= n <= 7. -10 <= value <= 10.",
    examples: [
      ["2 5 8", "2 5 8\n2 8 5\n5 2 8\n5 8 2\n8 2 5\n8 5 2"],
      ["7", "7"],
    ],
    hidden: ["1 0", "3 -1 2", "4 3 2 1", "7 6 5 4 3 2 1"],
    solve: (input) => {
      const orders = (nums: number[]): number[][] =>
        nums.length === 0
          ? [[]]
          : nums.flatMap((n, i) => orders(nums.toSpliced(i, 1)).map((rest) => [n, ...rest]));
      return lists(orders(new Reader(input).ints()), "");
    },
  },
  {
    title: "Subsets II",
    difficulty: "MEDIUM",
    statement: `You are given integers, maybe with repeats. Print all different subsets, including the empty one. Two subsets with the same values are the same subset.\n\nInside a line, the numbers go from small to large. ${LIST_ORDER}`,
    input: "One line with the integers, separated by spaces.",
    output: "One subset per line. The empty subset is printed as the word empty.",
    constraints: "1 <= n <= 11. -20 <= value <= 20.",
    examples: [
      ["3 5 3", "empty\n3\n3 3\n3 3 5\n3 5\n5"],
      ["7 7", "empty\n7\n7 7"],
    ],
    hidden: ["0", "4 6 6", "4 4 4 1 4", "1 1 2 2 3 3", "5 1 5 2 5 3 5 4 1 2 3"],
    solve: (input) => {
      const subsets = allSubsets(new Reader(input).ints().sort(byNumber));
      const different = new Map(subsets.map((s) => [s.join(" "), s]));
      return lists([...different.values()], "");
    },
  },
  {
    title: "Word Search",
    difficulty: "MEDIUM",
    statement:
      "You are given a grid of letters and a word. Print true if you can spell the word by starting at any cell and always moving to a neighbour cell (up, down, left or right), without using a cell twice. Otherwise print false.",
    input:
      "Line 1: the number of rows and the number of columns.\nNext lines: one row each, letters without spaces.\nLast line: the word.",
    output: "true or false",
    constraints: "1 <= rows, columns <= 6. 1 <= length of the word <= 15. Uppercase letters only.",
    examples: [
      ["3 4\nPLUM\nKEAR\nTONS\nPLEAR", "true"],
      ["3 4\nPLUM\nKEAR\nTONS\nPLUS", "false"],
    ],
    hidden: [
      "1 1\nA\nA",
      "1 2\nAB\nABA",
      "3 4\nGRID\nMLLO\nTEEK\nGRLLOK",
      "3 4\nGRID\nMLLO\nTEEK\nGRLRG",
      "3 3\nCAA\nAAA\nBCD\nAAB",
      `6 6\n${"AAAAAA\n".repeat(5)}AAAAAB\n${"A".repeat(10)}B`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const grid = reader.many(rows, () => [...reader.line()]);
      const word = reader.line();
      const spell = (row: number, col: number, at: number): boolean => {
        if (at === word.length) return true;
        if (grid[row]?.[col] !== word[at]) return false;
        grid[row][col] = "";
        const found =
          spell(row + 1, col, at + 1) ||
          spell(row - 1, col, at + 1) ||
          spell(row, col + 1, at + 1) ||
          spell(row, col - 1, at + 1);
        grid[row][col] = word[at];
        return found;
      };
      return String(
        range(0, rows * cols - 1).some((i) => spell(Math.floor(i / cols), i % cols, 0)),
      );
    },
  },
  {
    title: "Palindrome Partitioning",
    difficulty: "MEDIUM",
    statement:
      "Cut a word into pieces so that every piece is a palindrome (it reads the same forwards and backwards). Print all ways to do it.\n\nWays with a shorter first piece come first. If the first pieces are the same, compare the second pieces, and so on.",
    input: "One line with the word.",
    output: "One way per line, pieces separated by spaces.",
    constraints: "1 <= length <= 12. Lowercase English letters only.",
    examples: [
      ["noon", "n o o n\nn oo n\nnoon"],
      ["a", "a"],
    ],
    hidden: ["ab", "aba", "racecar", "abcba", "aaaaaaaaaa", "abbaabbaab"],
    solve: (input) => {
      const ways = (word: string): string[] => {
        if (word === "") return [""];
        return range(1, word.length).flatMap((length) => {
          const piece = word.slice(0, length);
          if (piece !== [...piece].reverse().join("")) return [];
          return ways(word.slice(length)).map((rest) => `${piece} ${rest}`.trim());
        });
      };
      return ways(new Reader(input).line()).join("\n");
    },
  },
  {
    title: "Letter Combinations of a Phone Number",
    difficulty: "MEDIUM",
    statement:
      "On old phones every digit stands for some letters:\n\n2 abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz\n\nPrint all words you can get from the given digits by choosing one letter for each digit, in alphabetical order.",
    input: "One line with the digits, without spaces.",
    output: "One word per line.",
    constraints: "1 <= number of digits <= 5. Only the digits 2 to 9.",
    examples: [
      ["56", "jm\njn\njo\nkm\nkn\nko\nlm\nln\nlo"],
      ["2", "a\nb\nc"],
    ],
    hidden: ["7", "23", "99", "258", "79797"],
    solve: (input) =>
      [...new Reader(input).line()]
        .reduce((words, d) => words.flatMap((w) => [...KEYPAD[Number(d)]].map((c) => w + c)), [""])
        .join("\n"),
  },
  {
    title: "N-Queens",
    difficulty: "HARD",
    statement: `Place n queens on an n x n chess board so that no two of them attack each other: no two in the same row, column or diagonal. Print all solutions.\n\nWrite a solution as n numbers: the column of the queen in row 1, in row 2, and so on. Columns are counted from 1. ${LIST_ORDER}`,
    input: "One integer n.",
    output: "One solution per line, numbers separated by spaces. Print none if there is none.",
    constraints: "1 <= n <= 8.",
    examples: [
      ["4", "2 4 1 3\n3 1 4 2"],
      ["1", "1"],
    ],
    hidden: ["2", "3", "5", "6", "8"],
    solve: (input) => {
      const n = new Reader(input).int();
      const found: number[][] = [];
      const place = (queens: number[]) => {
        if (queens.length === n) found.push(queens);
        else {
          for (const col of range(1, n)) {
            const attacked = queens.some(
              (other, row) => other === col || Math.abs(other - col) === queens.length - row,
            );
            if (!attacked) place([...queens, col]);
          }
        }
      };
      place([]);
      return rowsText(found) || "none";
    },
  },
];
