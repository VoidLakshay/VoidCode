import { Reader, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(18);
const ones = (n: number) => [...n.toString(2)].filter((bit) => bit === "1").length;

export const bitManipulation: ProblemSeed[] = [
  {
    title: "Single Number",
    difficulty: "EASY",
    statement:
      "In a list of integers every value appears exactly twice, except for one value that appears only once. Print that value.\n\nTry to do it in linear time with constant extra memory.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 19999. -30000 <= value <= 30000.",
    examples: [
      ["9 4 9", "4"],
      ["5 1 5 8 1", "8"],
    ],
    hidden: [
      "1",
      "-1 -1 -2",
      "6 3 8 3 6",
      r.shuffle([...range(1, 9999), ...range(1, 9999), 20000]).join(" "),
    ],
    solve: (input) => String(new Reader(input).ints().reduce((a, b) => a ^ b)),
  },
  {
    title: "Number of 1 Bits",
    difficulty: "EASY",
    statement:
      "Print how many ones the binary form of a number has. For 23 it is 4, because 23 is 10111 in binary.",
    input: "One integer n.",
    output: "One integer.",
    constraints: "0 <= n <= 4294967295 (it can need all 32 bits).",
    examples: [
      ["29", "4"],
      ["1000", "6"],
    ],
    hidden: ["0", "1", "64", "4294967295", "2147483648", "305419896"],
    solve: (input) => String(ones(new Reader(input).int())),
  },
  {
    title: "Counting Bits",
    difficulty: "EASY",
    statement:
      "For every number from 0 to n, print how many ones its binary form has. Try to use the answers of smaller numbers for the larger ones.",
    input: "One integer n.",
    output: "One line with n + 1 integers, separated by spaces.",
    constraints: "0 <= n <= 20000.",
    examples: [
      ["6", "0 1 1 2 1 2 2"],
      ["3", "0 1 1 2"],
    ],
    hidden: ["0", "1", "16", "31", "20000"],
    solve: (input) => range(0, new Reader(input).int()).map(ones).join(" "),
  },
  {
    title: "Reverse Bits",
    difficulty: "EASY",
    statement:
      "Write a number with exactly 32 binary digits (with zeroes at the front), read these digits from right to left, and print the new number in normal decimal form.\n\nExample: 1 is 31 zeroes and a one. Reversed it is a one and 31 zeroes, which is 2147483648.",
    input: "One integer n.",
    output: "One integer between 0 and 4294967295.",
    constraints: "0 <= n <= 4294967295.",
    examples: [
      ["6", "1610612736"],
      ["1", "2147483648"],
    ],
    hidden: ["0", "2", "99887766", "4294967295", "4294967290", "2147483648"],
    solve: (input) => {
      const bits = new Reader(input).int().toString(2).padStart(32, "0");
      return String(parseInt([...bits].reverse().join(""), 2));
    },
  },
  {
    title: "Missing Number",
    difficulty: "EASY",
    statement:
      "A list has n different numbers from the range 0 to n. So exactly one number of the range is missing. Print it.\n\nTry to do it with constant extra memory.",
    input: "One line with the n numbers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000.",
    examples: [
      ["3 0 1 4", "2"],
      ["1 2", "0"],
    ],
    hidden: [
      "0",
      "1",
      "8 5 1 0 7 2 6 4",
      r.shuffle(range(0, 20000).filter((n) => n !== 13131)).join(" "),
      range(0, 19999).join(" "),
    ],
    solve: (input) => {
      const nums = new Set(new Reader(input).ints());
      return String(range(0, nums.size).find((n) => !nums.has(n)));
    },
  },
  {
    title: "Sum of Two Integers",
    difficulty: "MEDIUM",
    statement:
      "Print the sum of two integers without using the operators + and -. Work with the bits of the numbers.\n\nThe judge only sees what you print, so be honest with yourself.",
    input: "One line with the two integers.",
    output: "One integer.",
    constraints: "-1000 <= a, b <= 1000.",
    examples: [
      ["3 9", "12"],
      ["-6 2", "-4"],
    ],
    hidden: ["0 0", "-1 1", "-5 -7", "1000 1000", "-1000 999", "-12 -8"],
    solve: (input) => {
      const [a, b] = new Reader(input).ints();
      return String(a + b);
    },
  },
  {
    title: "Reverse Integer",
    difficulty: "MEDIUM",
    statement:
      "Print a number with its digits in the opposite order. A minus sign stays at the front, and zeroes at the front of the result disappear. If the result does not fit in a signed 32-bit integer (from -2147483648 to 2147483647), print 0.",
    input: "One integer n.",
    output: "One integer.",
    constraints: "-2147483648 <= n <= 2147483647.",
    examples: [
      ["5082", "2805"],
      ["-370", "-73"],
    ],
    hidden: ["0", "7", "1999999999", "-2147483648", "1463847412", "-2147483412", "1000000003"],
    solve: (input) => {
      const n = new Reader(input).int();
      const reversed = Number([...String(Math.abs(n))].reverse().join("")) * Math.sign(n);
      return String(reversed < -(2 ** 31) || reversed > 2 ** 31 - 1 ? 0 : reversed);
    },
  },
];
